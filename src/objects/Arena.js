import Particle from "@lib/Particle.js";
import ParticleSystem from "@lib/ParticleSystem.js";
import { getRandomNumber } from "@lib/Random.js";
import Sprite from "@lib/Sprite.js";
import Vector from "@lib/Vector.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, WATER_LEVEL } from "@src/config/game.js";
import Player from "@src/entities/Player.js";
import { EventName, ImageName, InputDevice, SoundName } from "@src/enums.js";
import { createPlatform } from "@src/services/PlatformFactory.js";
import { engine, matter, world } from "@src/services/physics.js";

const { Composite, Engine, Events } = matter;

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

// The burst of goo where an eaten player was.
const BURST_COUNT = 28;
const BURST_SPEED = { min: 120, max: 380 };
const BURST_RADIUS = { min: 2, max: 6 };
const BURST_LIFETIME = { min: 0.35, max: 0.7 };
// Pixels per second, every second: the goo arcs down.
const BURST_GRAVITY = new Vector(0, 900);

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

	/** @type {Player[]} */
	players = [];

	/** Seconds left on the freeze after an eat. */
	hitstop = 0;

	/** Short-lived effects drawn over everything, like the eat burst. */
	effects = new ParticleSystem();

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapDefinition} map The data to build this arena from.
	 */
	constructor(game, map) {
		this.game = game;
		this.map = map;
		this.background = game.images.get(map.background);

		this.platforms = map.platforms.map((definition) =>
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
		this.effects.update(dt);

		if (this.hitstop > 0) {
			this.hitstop = Math.max(0, this.hitstop - dt);
			return;
		}

		this.stepPhysics(dt);

		[...this.platforms, ...this.players, ...this.projectiles].forEach(
			(object) => {
				// Most objects replace update(), so resizes from the Shrink + Grow Ray play here.
				object.updateSize(dt);
				object.update(dt);
			},
		);

		this.checkEating();

		this.platforms = this.platforms.filter((object) => !object.shouldCleanUp);
		this.projectiles = this.projectiles.filter(
			(object) => !object.shouldCleanUp,
		);
	}

	/**
	 * Spawns the first joined player, plus a dummy at the next spawn point for
	 * them to fight, until multiplayer input is wired up.
	 *
	 * @param {readonly PlayerSlot[]} slots The players who joined.
	 * @returns {void}
	 */
	spawnPlayers(slots) {
		const players = slots
			.slice(0, 1)
			.map((slot) => new Player(this.game, slot, this.map.spawns[0]));

		/** @type {PlayerSlot} */
		const dummySlot = {
			index: players.length,
			colour: DUMMY_COLOUR,
			inputDevice: InputDevice.None,
			abilities: [],
		};
		players.push(
			new Player(this.game, dummySlot, this.map.spawns[players.length]),
		);

		this.players = players;

		this.players.forEach((player) => {
			player.arena = this;
		});
	}

	clearPlayersAndProjectiles() {
		for (const object of [...this.players, ...this.projectiles]) {
			object.removeBody();
		}

		this.players = [];
		this.projectiles = [];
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
		this.platforms.forEach((platform) => {
			if (!platform.shouldCleanUp) {
				platform.cancelGravity();
			}
		});
		this.players.forEach((player) => {
			player.applyGravity();
		});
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
		pairs.forEach((pair) => {
			const a = pair.bodyA.parent.entity;
			const b = pair.bodyB.parent.entity;

			if (a && b) {
				a.onCollide(b, pair);
				b.onCollide(a, pair);
			}
		});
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
		return this.players.filter((player) => !player.isDead);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		context.fillStyle = SKY_COLOUR;
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

		const scale = Math.max(
			CANVAS_WIDTH / this.background.width,
			CANVAS_HEIGHT / this.background.height,
		);
		const width = this.background.width * scale;
		const height = this.background.height * scale;
		this.background.render(
			context,
			(CANVAS_WIDTH - width) / 2,
			(CANVAS_HEIGHT - height) / 2,
			width,
			height,
		);

		[...this.platforms, ...this.players, ...this.projectiles].forEach(
			(object) => {
				object.render(context);
			},
		);

		this.effects.render(context);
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

		alive.forEach((eater) => {
			alive.forEach((victim) => {
				if (
					eater === victim ||
					eater.isDead ||
					victim.isDead ||
					victim.isInvulnerable ||
					eater.sizeTier - victim.sizeTier < EAT_TIER_GAP
				) {
					return;
				}

				const reach =
					(eater.body.circleRadius ?? 0) +
					(victim.body.circleRadius ?? 0) +
					EAT_REACH;
				const distance = Math.hypot(
					victim.body.position.x - eater.body.position.x,
					victim.body.position.y - eater.body.position.y,
				);

				if (distance <= reach) {
					this.eat(eater, victim);
				}
			});
		});
	}

	/**
	 * Eliminates the victim, bursts them into goo, plays the bite, and
	 * freezes the arena for a moment so the eat lands.
	 *
	 * @param {Player} eater The bigger player.
	 * @param {Player} victim The smaller player.
	 * @returns {void}
	 */
	eat(eater, victim) {
		// Read before the victim's body leaves the world.
		const { x, y } = victim.body.position;

		eater.eat(victim);
		this.burst(x, y, victim.slot.colour);
		this.game.sounds.play(SoundName.Bite);
		this.hitstop = EAT_HITSTOP;
	}

	/**
	 * Sprays goo of the given colour out in every direction.
	 *
	 * @param {number} x Where the burst is, in pixels.
	 * @param {number} y Where the burst is, in pixels.
	 * @param {string} hexColour A colour like "#e84a5f".
	 * @returns {void}
	 */
	burst(x, y, hexColour) {
		const colour = {
			r: Number.parseInt(hexColour.slice(1, 3), 16),
			g: Number.parseInt(hexColour.slice(3, 5), 16),
			b: Number.parseInt(hexColour.slice(5, 7), 16),
		};

		for (let index = 0; index < BURST_COUNT; index += 1) {
			const angle = getRandomNumber(0, Math.PI * 2);
			const speed = getRandomNumber(BURST_SPEED.min, BURST_SPEED.max);

			this.effects.add(
				new Particle(x, y, colour, {
					velocity: new Vector(
						Math.cos(angle) * speed,
						Math.sin(angle) * speed,
					),
					force: BURST_GRAVITY,
					radius: getRandomNumber(BURST_RADIUS.min, BURST_RADIUS.max),
					lifetime: getRandomNumber(
						BURST_LIFETIME.min,
						BURST_LIFETIME.max,
					),
				}),
			);
		}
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
