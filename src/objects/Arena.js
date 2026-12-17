import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import Player from "@src/entities/Player.js";
import Platform from "@src/entities/platforms/Platform.js";
import PlatformRock from "@src/entities/platforms/PlatformRock.js";
import {
	EventName,
	InputDevice,
	MapType,
	PlayerStateName,
	SoundName,
} from "@src/enums.js";
import Scenery from "@src/objects/Scenery.js";
import WaterSplash from "@src/objects/WaterSplash.js";
import { applyArenaCamera } from "@src/services/camera.js";
import { createPlatform } from "@src/services/PlatformFactory.js";
import { engine, matter, world } from "@src/services/physics.js";

const { Composite, Engine, Events, Query } = matter;

// Matter steps at this fixed size, in milliseconds, whatever the display's refresh rate.
export const PHYSICS_STEP = 1000 / 60;
// The longest frame the physics catches up on, in seconds, so a stalled tab doesn't fast-forward.
const PHYSICS_MAX_FRAME = 0.1;

const SKY_COLOUR = "#9fd3e6";

// The demo's stand-in opponent: grey, with no abilities.
const DUMMY_COLOUR = "#8a8a8a";

// Shrink + Grow Ray: a player this many size tiers bigger eats on contact.
const EAT_TIER_GAP = 2;
// How close, in pixels, two players' edges must be to count as touching.
// Matter keeps touching bodies just apart, so a little slack is needed.
const EAT_REACH = 4;
// Seconds the whole arena freezes when someone is eaten.
const EAT_HITSTOP = 0.1;

// Squishing: two platforms touching a player count as pressing from opposite
// sides when the directions they push in are at least this far apart: -1 is
// head on, -0.5 is 120 degrees.
const SQUISH_OPPOSITION = -0.5;
// How fast, in pixels per physics step, the two platforms must be closing
// in on the player to squish them.
const SQUISH_CLOSING_SPEED = 0.3;
// How deep, in pixels, the two platforms can sink into the player between
// them before the player is squished even if nothing is moving: the gap is
// too narrow for them to fit.
const SQUISH_DEPTH = 8;

/**
 * Where a platform touches a player, for squishing.
 *
 * @typedef {object} SquishContact
 * @property {Platform} platform The platform touching the player.
 * @property {Point} normal The way it pushes, from the platform into the player.
 * @property {number} depth How far it overlaps the player, in pixels.
 */

/**
 * Everything in play for one round: the map's platforms, the players, and
 * whatever their abilities launch. It owns the physics world for the round
 * and tells objects when they collide.
 */
export default class Arena {
	/** Milliseconds of game time the physics has yet to simulate. */
	physicsBacklog = 0;

	/** @type {Projectile[]} */
	projectiles = [];

	/**
	 * One-off effects playing in the arena, like splashes where things fell
	 * into the water and the dust of a rock being pulled out of the ground.
	 *
	 * @type {ArenaEffect[]}
	 */
	effects = [];

	/** @type {Player[]} */
	players = [];

	/** Seconds left on the freeze after an eat. */
	hitstop = 0;

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapDefinition} map The data to build this arena from.
	 */
	constructor(game, map) {
		this.game = game;
		this.map = map;
		this.background = game.images.get(map.background);
		this.scenery = new Scenery(game, map.type);

		this.platforms = map.platforms.map(
			/** Create a platform from each map entry. */ (definition) =>
				createPlatform(game, definition),
		);
		this.onCollisionStart = this.onCollisionStart.bind(this);
		Events.on(engine, EventName.CollisionStart, this.onCollisionStart);

		this.onBeforeUpdate = this.onBeforeUpdate.bind(this);
		Events.on(engine, EventName.BeforeUpdate, this.onBeforeUpdate);
	}

	/**
	 * Steps the physics, then every object, then drops whatever is finished.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.hitstop > 0) {
			this.hitstop = Math.max(0, this.hitstop - dt);
			return;
		}

		this.stepPhysics(dt);
		this.scenery.update(dt);
		this.checkWater();
		this.effects.forEach(
			/** Advance an arena effect. */ (effect) => {
				effect.update(dt);
			},
		);
		this.effects = this.effects.filter(
			/** Keep effects that are still playing. */ (effect) => !effect.isDone,
		);

		[...this.platforms, ...this.players, ...this.projectiles].forEach(
			/** Update the size of one live arena object. */
			(object) => {
				// Most objects replace update(), so resizes from the Shrink + Grow Ray play here.
				object.updateSize(dt);
				object.update(dt);
			},
		);

		this.checkEating();
		this.checkSquishing();

		this.platforms = this.platforms.filter(
			/** Keep platforms that are still in play. */ (object) =>
				!object.shouldCleanUp,
		);
		this.projectiles = this.projectiles.filter(
			/** Keep projectiles that are still in play. */
			(object) => !object.shouldCleanUp,
		);
	}

	/**
	 * Spawns each joined player at their slot's spawn point. Solo games keep
	 * the practice dummy at the other spawn.
	 *
	 * @param {readonly PlayerSlot[]} slots The players who joined.
	 * @returns {void}
	 */
	spawnPlayers(slots) {
		const players = slots.map(
			/** Spawn one player at the assigned slot's position. */
			(slot) => new Player(this.game, slot, this.map.spawns[slot.index]),
		);

		if (players.length === 1) {
			const index = players[0].slot.index === 0 ? 1 : 0;
			/** @type {PlayerSlot} */
			const dummy = {
				index,
				colour: DUMMY_COLOUR,
				inputDevice: InputDevice.None,
				abilities: [],
			};
			players.push(new Player(this.game, dummy, this.map.spawns[index]));
		}

		this.players = players;

		this.players.forEach(
			/** Attach each spawned player to this arena. */ (player) => {
				player.arena = this;
			},
		);
	}

	/**
	 * Exits each player's current state and empties the physics world for the
	 * next round.
	 *
	 * @returns {void}
	 */
	clearPlayersAndProjectiles() {
		for (const object of [...this.players, ...this.projectiles]) {
			object.removeBody();
		}

		for (const player of this.players) {
			player.stateMachine.currentState?.exit();
		}

		this.players = [];
		this.projectiles = [];
		this.effects = [];
		this.platforms = this.platforms.filter(
			/** Remove thrown rocks and retain the map platforms. */ (platform) => {
				if (platform instanceof PlatformRock) {
					platform.removeBody();
					return false;
				}
				return true;
			},
		);
	}

	/**
	 * Runs Matter in fixed steps, so the simulation plays the same at any frame rate.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 * @see https://brm.io/matter-js/docs/classes/Engine.html#method_update
	 */
	stepPhysics(dt) {
		this.physicsBacklog += Math.min(dt, PHYSICS_MAX_FRAME) * 1000;

		while (this.physicsBacklog >= PHYSICS_STEP) {
			Engine.update(engine, PHYSICS_STEP);
			for (const projectile of this.projectiles) {
				if (!projectile.shouldCleanUp) {
					projectile.afterPhysicsStep();
				}
			}
			this.physicsBacklog -= PHYSICS_STEP;
		}
	}

	/**
	 * Keeps map platforms weightless and pulls clinging players toward the surface.
	 *
	 * @returns {void}
	 */
	onBeforeUpdate() {
		this.platforms.forEach(
			/** Apply the platform's gravity adjustment. */ (platform) => {
				if (!platform.shouldCleanUp) {
					platform.cancelGravity();
				}
			},
		);
		this.players.forEach(
			/** Apply the player's gravity adjustment. */ (player) => {
				player.applyGravity();
			},
		);
	}

	/**
	 * Tells both objects in every new collision about each other. A compound
	 * body's parts point back at it through `parent`.
	 *
	 * @param {MatterCollisionEvent} event The collisions that just started.
	 * @returns {void}
	 * @see https://brm.io/matter-js/docs/classes/Engine.html#events
	 */
	onCollisionStart({ pairs }) {
		pairs.forEach(
			/** Dispatch a new contact to the entities on its bodies. */ (pair) => {
				const a = pair.bodyA.parent.entity;
				const b = pair.bodyB.parent.entity;

				if (a && b) {
					a.onCollide(b, pair);
					b.onCollide(a, pair);
				}
			},
		);
	}

	/**
	 * Anything but a map platform that falls into the water is gone: a player
	 * drowns, with no splat, and a projectile or a thrown boulder is removed.
	 * Either way the water splashes where it went in. Checked straight after the physics step, so
	 * it happens before objects check for leaving the arena themselves.
	 *
	 * @returns {void}
	 */
	checkWater() {
		this.players.forEach(
			/** Handle a player reaching the water. */ (player) => {
				if (!player.isDead && player.isInWater()) {
					this.splash(player);
					player.changeState(PlayerStateName.Death, { drowned: true });
				}
			},
		);

		this.projectiles.forEach(
			/** Handle a projectile reaching the water. */ (projectile) => {
				if (projectile.canSplash() && projectile.isInWater()) {
					this.splash(projectile);
					projectile.removeBody();
				}
			},
		);

		// A boulder still held overhead is static, so only thrown ones sink.
		this.platforms.forEach(
			/** Handle a platform reaching the water. */ (platform) => {
				if (
					platform instanceof PlatformRock &&
					!platform.body.isStatic &&
					!platform.shouldCleanUp &&
					platform.isInWater()
				) {
					this.splash(platform);
					platform.removeBody();
				}
			},
		);
	}

	/**
	 * @param {ArenaEffect} effect A one-off effect to play until it's done.
	 * @returns {void}
	 */
	addEffect(effect) {
		this.effects.push(effect);
	}

	/**
	 * Plays a splash, and its sound, where an object went into the water.
	 *
	 * @param {GameObject} object What fell in.
	 * @returns {void}
	 */
	splash(object) {
		const { min, max } = object.body.bounds;

		this.addEffect(
			new WaterSplash(this.game, object.body.position.x, max.x - min.x),
		);
		this.game.sounds.play(SoundName.WaterSplash);
	}

	/**
	 * Squishes every player caught between two platforms pressing in from
	 * opposite sides: a moving platform shoving them into another, or two
	 * closing in. Standing in a gap between still platforms is safe, unless
	 * it's too narrow for the player to fit at all. A player stuck to a
	 * rolling boulder is squished as soon as it carries them into another
	 * platform. Invulnerable players,
	 * like a rock, can't be squished.
	 *
	 * @returns {void}
	 */
	checkSquishing() {
		/** @type {Map<Player, SquishContact[]>} */
		const contacts = new Map();

		/** @type {MatterPair[]} */
		const pairs = engine.pairs.list;

		pairs.forEach(
			/** Collect a platform contact for squish detection. */ (pair) => {
				if (!pair.isActive || pair.isSensor) {
					return;
				}

				const a = pair.bodyA.parent.entity;
				const b = pair.bodyB.parent.entity;
				const player = a instanceof Player ? a : b instanceof Player ? b : null;
				const platform =
					a instanceof Platform ? a : b instanceof Platform ? b : null;

				if (!player || !platform || player.isDead || player.isInvulnerable) {
					return;
				}

				// Matter points the normal from bodyB towards bodyA. Turn it to
				// point from the platform into the player.
				const { normal, depth } = pair.collision;
				const sign = player === a ? 1 : -1;
				const list = contacts.get(player) ?? [];
				list.push({
					platform,
					normal: { x: normal.x * sign, y: normal.y * sign },
					depth,
				});
				contacts.set(player, list);
			},
		);

		contacts.forEach(
			/** Check the contacts around one player for a squish. */ (
				list,
				player,
			) => {
				if (isSquished(list) || isRolledInto(player, list)) {
					player.changeState(PlayerStateName.Death);
				}
			},
		);
	}

	/**
	 * @param {Projectile} projectile Something an ability just launched.
	 * @returns {void}
	 */
	addProjectile(projectile) {
		this.projectiles.push(projectile);
	}

	/**
	 * @returns {Player[]} The players still in the round.
	 */
	getAlivePlayers() {
		return this.players.filter(
			/** Keep players who are still alive. */ (player) => !player.isDead,
		);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		context.fillStyle = this.map.type === MapType.Ice ? "#04111f" : SKY_COLOUR;
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

		this.scenery.renderBackdrop(context, this.background);

		// Everything from here on is in arena pixels, zoomed out.
		context.save();
		applyArenaCamera(context);

		// Arrows stuck in a wall go behind the platforms, so only the shaft
		// poking out shows.
		const behind = this.projectiles.filter(
			/** Keep projectiles that belong behind platforms. */ (projectile) =>
				projectile.isBehindPlatforms(),
		);
		// Arrows stuck in a grenade go behind it, so they look sunk into it.
		const inFront = this.projectiles
			.filter(
				/** Keep projectiles drawn in front of platforms. */
				(projectile) => !projectile.isBehindPlatforms(),
			)
			.sort(
				/** Put arrows stuck in a projectile before it. */ (a, b) =>
					Number(b.isBehindProjectiles()) - Number(a.isBehindProjectiles()),
			);

		[...behind, ...this.platforms, ...this.players, ...inFront].forEach(
			/** Render one arena object in layer order. */
			(object) => {
				object.render(context);
			},
		);

		// Hit bursts and other projectile effects draw above every beam.
		this.projectiles.forEach(
			/** Draw one projectile's top-layer effects. */ (projectile) => {
				projectile.renderOverlay(context);
			},
		);

		// The water covers whatever sinks into it, with the arena reflected in
		// it; splashes and other effects play on top.
		this.scenery.renderWater(
			context,
			/** Draw the platforms and players into the water reflection. */ () => {
				[...this.platforms, ...this.players].forEach(
					/** Render one object into the reflection. */ (object) => {
						object.render(context);
					},
				);
			},
		);
		this.effects.forEach(
			/** Render one effect above the water. */ (effect) => {
				effect.render(context);
			},
		);

		context.restore();
	}

	/**
	 * Shrink + Grow Ray: any player at least EAT_TIER_GAP size tiers bigger
	 * than a player it's touching eats them. Checked every frame, not only
	 * when they first collide, so growing into someone you're already
	 * touching counts too. Players who are invulnerable can't be eaten.
	 *
	 * @returns {void}
	 */
	checkEating() {
		const alive = this.getAlivePlayers();

		alive.forEach(
			/** Check for smaller players within this player's reach. */ (eater) => {
				alive.forEach(
					/** Test whether this victim can be eaten. */ (victim) => {
						if (
							eater === victim ||
							eater.isDead ||
							victim.isDead ||
							victim.isInvulnerable ||
							eater.sizeTier - victim.sizeTier < EAT_TIER_GAP
						) {
							return;
						}

						// The eater's shape grown by EAT_REACH, against the victim's body.
						const reach = eater.createProbe(EAT_REACH);

						if (Query.collides(reach, [victim.body]).length > 0) {
							this.eat(eater, victim);
						}
					},
				);
			},
		);
	}

	/**
	 * The victim vanishes into the eater, the bite plays, and the arena
	 * freezes for a moment so the eat lands.
	 *
	 * @param {Player} eater The bigger player.
	 * @param {Player} victim The smaller player.
	 * @returns {void}
	 */
	eat(eater, victim) {
		eater.eat(victim);
		this.game.sounds.play(SoundName.Bite);
		this.hitstop = EAT_HITSTOP;
	}

	/**
	 * Empties the physics world for the next round.
	 *
	 * @returns {void}
	 */
	destroy() {
		Events.off(engine, EventName.CollisionStart, this.onCollisionStart);
		Events.off(engine, EventName.BeforeUpdate, this.onBeforeUpdate);
		Composite.clear(world, false);
	}
}

/**
 * Whether two of the platforms touching a player squish them: they press in
 * from opposite sides, and are either closing in or already overlap the
 * player too deeply for them to fit.
 *
 * @param {SquishContact[]} contacts Every platform touching one player.
 * @returns {boolean} Whether the player is squished.
 */
function isSquished(contacts) {
	return contacts.some(
		/** Compare each contact with the remaining contacts. */ (first, index) =>
			contacts.slice(index + 1).some(
				/** Test whether the two contacts press in from opposite sides. */ (
					second,
				) => {
					if (first.platform === second.platform) {
						return false;
					}

					const facing =
						first.normal.x * second.normal.x + first.normal.y * second.normal.y;

					if (facing > SQUISH_OPPOSITION) {
						return false;
					}

					// How fast each platform moves into the player, together.
					const closing =
						getSpeedAlong(first.platform, first.normal) +
						getSpeedAlong(second.platform, second.normal);

					return (
						closing > SQUISH_CLOSING_SPEED ||
						first.depth + second.depth > SQUISH_DEPTH
					);
				},
			),
	);
}

/**
 * Whether a loose boulder the player is stuck to is carrying them into
 * another platform on their far side. The boulder won't let go and keeps
 * rolling, so they're squished the moment they touch it, before the boulder
 * rides up over them.
 *
 * @param {Player} player A player touching at least one platform.
 * @param {SquishContact[]} contacts Every platform touching them.
 * @returns {boolean} Whether the player is squished.
 */
function isRolledInto(player, contacts) {
	const boulder = player.boundPlatform;

	if (!boulder || !player.isStuckToLoosePlatform()) {
		return false;
	}

	const { position } = player.body;
	const dx = position.x - boulder.body.position.x;
	const dy = position.y - boulder.body.position.y;
	const length = Math.hypot(dx, dy);

	if (length === 0) {
		return false;
	}

	// The way the boulder pushes, from its centre out through the player.
	const outward = { x: dx / length, y: dy / length };
	const carry = boulder.getCarryVelocity(position);

	return contacts.some(
		/** Whether the boulder carries the player into this platform. */ ({
			platform,
			normal,
		}) => {
			if (platform === boulder) {
				return false;
			}

			const facing = outward.x * normal.x + outward.y * normal.y;
			// The normal points out of the other platform, so moving into it is negative.
			const intoIt = -(carry.x * normal.x + carry.y * normal.y);

			return facing <= SQUISH_OPPOSITION && intoIt > SQUISH_CLOSING_SPEED;
		},
	);
}

/**
 * @param {Platform} platform A platform touching a player.
 * @param {Point} direction The way it pushes into the player.
 * @returns {number} How fast it moves that way, in pixels per physics step.
 */
function getSpeedAlong(platform, direction) {
	const { velocity } = platform.body;

	return velocity.x * direction.x + velocity.y * direction.y;
}
