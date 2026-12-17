import Animation from "@lib/Animation.js";
import StateMachine from "@lib/StateMachine.js";
import { abilityDefinitions } from "@src/config/abilities.js";

import {
	ABILITY_ICON_FRAMES,
	SELECT_COMPONENT_FRAMES,
} from "@src/config/abilityIcons.js";
import { PLAYER_BODY_UNITS, playerSheets } from "@src/config/sprites.js";
import { ImageName, PlayerStateName, SoundName } from "@src/enums.js";
import { loadSprites } from "@src/frames.js";
import Ability from "@src/objects/Ability.js";
import PlayerControls from "@src/services/PlayerControls.js";
import { engine, matter } from "@src/services/physics.js";
import { recolourPlayerImage } from "@src/services/playerColour.js";
import PlayerDeathLaserState from "@src/states/player/PlayerDeathLaserState.js";
import PlayerDeathState from "@src/states/player/PlayerDeathState.js";
import PlayerEatState from "@src/states/player/PlayerEatState.js";
import PlayerFallState from "@src/states/player/PlayerFallState.js";
import PlayerIdleState from "@src/states/player/PlayerIdleState.js";
import PlayerJumpState from "@src/states/player/PlayerJumpState.js";
import PlayerRockState from "@src/states/player/PlayerRockState.js";
import PlayerRockThrowState from "@src/states/player/PlayerRockThrowState.js";
import PlayerSpawnState from "@src/states/player/PlayerSpawnState.js";
import PlayerState from "@src/states/player/PlayerState.js";
import PlayerThrowState from "@src/states/player/PlayerThrowState.js";
import PlayerWalkState from "@src/states/player/PlayerWalkState.js";
import GameObject from "./GameObject.js";
import Platform from "./platforms/Platform.js";

const { Bodies, Body, Query } = matter;

// How close, in pixels, the player's edge must be to a platform to count as
// standing on it when no new collision says so.
const CONTACT_TOLERANCE = 2;

// The physics body. Smaller than the art, so the art sinks a little into
// whatever the player stands on instead of floating on top of it.
export const PLAYER_RADIUS = 12;
// How big the art is drawn, as the radius of the body it was sized for.
// Platforms and other art are sized in Bopl units of 20 / 1.03 pixels (see
// SCREEN_PIXELS_PER_UNIT), which would make this 20; the player is drawn a
// little smaller than that, so they don't look too big for the arena.
export const PLAYER_ART_RADIUS = 17;
// The body is a squashed circle: as tall as a circle of PLAYER_RADIUS, which
// keeps the player sitting snugly on the ground, but this many times as wide,
// to match the blob's shape. circleRadius stays the half-height.
export const PLAYER_WIDTH_RATIO = 1.2;
export const PLAYER_MOVE_SPEED = 200;

// The states an eat can interrupt with the bite animation.
const LOCOMOTION_STATES = [
	PlayerStateName.Idle,
	PlayerStateName.Walk,
	PlayerStateName.Jump,
	PlayerStateName.Fall,
	PlayerStateName.Eat,
];

// Seconds per frame of the flourishes drawn over standing and walking: the
// squash on landing, and turning round.
const LAND_FRAME_INTERVAL = 0.05;
const TURN_FRAME_INTERVAL = 0.04;

/**
 * The frames each flourish sheet draws with, made once and shared: players
 * only differ in colour, which spriteSource() adds when drawing.
 *
 * @type {Map<SpriteSheet, GameSprite[]>}
 */
const flourishSprites = new Map();

// The ability icons floating above a player's head, the way Bopl shows them:
// each icon sits on the circular badge from charSelect_Components.png.
const ICON_SIZE = 20;
const BADGE_SIZE = 30;
const BADGE_FILL = "#20a0e0";
const BADGE_RING = "#006080";
// The shadow over an ability on cooldown: a dark wedge that clears
// clockwise from the top as the cooldown runs out, inside the badge's ring.
const COOLDOWN_SHADOW = "rgba(0, 0, 0, 0.55)";
const COOLDOWN_SHADOW_RADIUS = BADGE_SIZE / 2 - 2;
// Seconds for the ability icons to fade out when an ability is held, and back
// in once it's let go.
const ICON_FADE_TIME = 0.15;

/**
 * Where the three badges float, as offsets from the player's centre in pixels:
 * the middle one highest, the outer two lower and further out, as in Bopl.
 */
const BADGE_OFFSETS = [
	{ x: -37, y: -35 },
	{ x: 0, y: -67 },
	{ x: 37, y: -35 },
];

/** Tinted copies of the badge circles, so each colour is built once. */
const tintedBadges = new Map();

/**
 * Fills one of charSelect_Components' silhouettes with a colour.
 *
 * @param {CanvasImageSource} image The loaded sheet.
 * @param {SpriteFrameDefinition} frame The silhouette's frame.
 * @param {string} colour Fill colour.
 * @returns {HTMLCanvasElement} The tinted frame.
 */
function tintedBadge(image, frame, colour) {
	const key = `${colour}:${frame.x},${frame.y}`;
	const cached = tintedBadges.get(key);

	if (cached) {
		return cached;
	}

	const canvas = document.createElement("canvas");
	canvas.width = frame.width;
	canvas.height = frame.height;
	const context = canvas.getContext("2d");

	if (context) {
		context.drawImage(
			image,
			frame.x,
			frame.y,
			frame.width,
			frame.height,
			0,
			0,
			frame.width,
			frame.height,
		);
		context.globalCompositeOperation = "source-in";
		context.fillStyle = colour;
		context.fillRect(0, 0, frame.width, frame.height);
	}

	tintedBadges.set(key, canvas);

	return canvas;
}

/**
 * One blob in the arena. Its state machine decides what it's doing, and it
 * carries the abilities its player picked in AbilitySelectState.
 */
export default class Player extends GameObject {
	isOnGround = false;

	/** Set while a state makes this player immune to damage. */
	isInvulnerable = false;

	/**
	 * The arena this player is in, so its abilities can add projectiles.
	 * Set by Arena.spawnPlayers().
	 *
	 * @type {Arena | undefined}
	 */
	arena;

	/** @type {Platform | null} */
	boundPlatform = null;

	/**
	 * Which way gravity pulls this player, as a unit vector, while it clings to
	 * a platform. Null leaves it to the world's gravity.
	 *
	 * @type {Point | null}
	 */
	gravityDirection = null;

	/**
	 * How strongly the world's gravity pulls this player while it isn't
	 * clinging to a platform: 1 is normal, lower floats. Abilities set it
	 * while they play, like the Shrink + Grow Ray while it's a gun.
	 */
	gravityScale = 1;

	/**
	 * Seconds left of an ability's brake: PlayerThrowState slows the player
	 * down while it's above 0, so a throw from a jump hangs in the air
	 * instead of carrying on up. A recoil sets it to 0, so the kick isn't
	 * braked away.
	 */
	verticalBrakeTime = 0;

	/** How visible the ability icons are, from 0 to 1: they fade out while an ability is held. */
	abilityIconAlpha = 1;

	/** @type {Point | null} Unit vector straight out of the surface the player stands on. */
	surfaceNormal = null;

	/** @type {Point | null} The point the surface normal is measured from. */
	surfaceAnchor = null;

	/** @type {Point | null} Where the walking trail last left a blob. Null starts a new trail. */
	lastTrailPoint = null;

	artBodyUnits = PLAYER_BODY_UNITS;

	/** @param {GameSprite} sprite The current player animation frame. */
	spriteSource(sprite) {
		return recolourPlayerImage(sprite.graphic.image, this.slot.colour);
	}

	/**
	 * Draws the art at PLAYER_ART_RADIUS while the body is PLAYER_RADIUS. It's
	 * still based on the body's size, so the art follows the Shrink + Grow Ray.
	 *
	 * @returns {number} Scale factor for the loaded sheet.
	 */
	get renderScale() {
		return super.renderScale * (PLAYER_ART_RADIUS / PLAYER_RADIUS);
	}

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {PlayerSlot} slot Who is playing, and what they picked.
	 * @param {Point} spawn Where the player starts the round.
	 */
	constructor(game, slot, spawn) {
		super(
			game,
			Bodies.circle(spawn.x, spawn.y, PLAYER_RADIUS, {
				friction: 0.5,
				restitution: 0,
				// Blobs slide and squish rather than roll.
				inertia: Number.POSITIVE_INFINITY,
			}),
		);

		this.setWidthRatio(PLAYER_WIDTH_RATIO);

		this.slot = slot;
		this.controls = new PlayerControls(game, slot);
		this.placeholderColour = slot.colour;
		this.abilities = slot.abilities.map(
			/** Create a runtime ability for each selected power. */
			(type) => new Ability(this, type, abilityDefinitions[type]),
		);
		this.stateMachine = this.createStateMachine();
		this.changeState(PlayerStateName.Spawn);
	}

	/**
	 * @returns {StateMachine} Every state from the Player Entity State Diagram.
	 */
	createStateMachine() {
		const { game } = this;
		const stateMachine = new StateMachine();

		stateMachine.add(PlayerStateName.Idle, new PlayerIdleState(game, this));
		stateMachine.add(PlayerStateName.Walk, new PlayerWalkState(game, this));
		stateMachine.add(PlayerStateName.Jump, new PlayerJumpState(game, this));
		stateMachine.add(PlayerStateName.Fall, new PlayerFallState(game, this));
		stateMachine.add(PlayerStateName.Death, new PlayerDeathState(game, this));
		stateMachine.add(PlayerStateName.Eat, new PlayerEatState(game, this));
		stateMachine.add(PlayerStateName.Throw, new PlayerThrowState(game, this));
		stateMachine.add(
			PlayerStateName.DeathLaser,
			new PlayerDeathLaserState(game, this),
		);
		stateMachine.add(PlayerStateName.Rock, new PlayerRockState(game, this));
		stateMachine.add(
			PlayerStateName.RockThrow,
			new PlayerRockThrowState(game, this),
		);
		stateMachine.add(PlayerStateName.Spawn, new PlayerSpawnState(game, this));

		return stateMachine;
	}

	/**
	 * @param {string} stateName A PlayerStateName.
	 * @param {unknown} [props] Transition data for the state.
	 * @returns {void}
	 */
	changeState(stateName, props) {
		this.stateMachine.change(stateName, props);
	}

	/**
	 * Eats a player at least two size tiers smaller (Arena checks that). The
	 * victim vanishes into this player, which plays the bite and swallow
	 * unless it's busy with an ability; then the ability carries on and the
	 * swallow is only heard.
	 *
	 * @param {Player} victim The smaller player.
	 * @returns {void}
	 */
	eat(victim) {
		victim.changeState(PlayerStateName.Death, { eaten: true });

		const state = this.stateMachine.currentState;
		const isMoving = LOCOMOTION_STATES.some(
			/** Find whether the current state is a locomotion state. */
			(name) => this.stateMachine.states.get(name) === state,
		);

		if (isMoving) {
			this.changeState(PlayerStateName.Eat, { victim });
		} else {
			this.game.sounds.play(SoundName.Swallow);
		}
	}

	/**
	 * Ticks ability cooldowns, runs the current state, and eliminates the
	 * player once they fall into the water. Every cooldown pauses, and the
	 * icons fade out, while an ability's button is held.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.controls.update();

		const isHolding = this.isHoldingAbility();

		if (!isHolding) {
			this.abilities.forEach(
				/** Advance one ability's cooldown. */ (ability) => {
					ability.update(dt);
				},
			);
		}

		const fade = dt / ICON_FADE_TIME;
		this.abilityIconAlpha = isHolding
			? Math.max(0, this.abilityIconAlpha - fade)
			: Math.min(1, this.abilityIconAlpha + fade);
		this.stateMachine.update(dt);
		this.updateFlourish(dt);

		if (!this.isDead && this.didFallOutOfBounds()) {
			this.changeState(PlayerStateName.Death);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.stateMachine.render(context);
		this.renderAbilityIcons(context);
	}

	/**
	 * Draws the player's three abilities in a small arc above their head, as
	 * Bopl does, each shadowed while it's on cooldown. A rock has no hands to
	 * use them with, so they go away while transformed.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderAbilityIcons(context) {
		const icons = this.game.images.get(ImageName.AbilityIcons);
		const components = this.game.images.get(ImageName.SelectComponents);

		if (
			!icons?.image.naturalWidth ||
			!components?.image.naturalWidth ||
			this.isDead
		) {
			return;
		}

		if (
			this.stateMachine.currentState instanceof PlayerRockState ||
			this.abilityIconAlpha <= 0
		) {
			return;
		}

		const fill = tintedBadge(
			components.image,
			SELECT_COMPONENT_FRAMES.circleFill,
			BADGE_FILL,
		);
		const ring = tintedBadge(
			components.image,
			SELECT_COMPONENT_FRAMES.circleRing,
			BADGE_RING,
		);
		const centre = this.body.position;

		context.save();
		context.globalAlpha *= this.abilityIconAlpha;

		this.abilities.forEach(
			/** Draw the indicator for one ability slot. */ (ability, index) => {
				const frame = ABILITY_ICON_FRAMES[ability.type];

				if (!frame) {
					return;
				}

				const scale = Math.min(
					ICON_SIZE / frame.width,
					ICON_SIZE / frame.height,
				);
				const width = frame.width * scale;
				const height = frame.height * scale;
				const offset = BADGE_OFFSETS[index] ?? { x: 0, y: 0 };
				const x = centre.x + offset.x;
				const y = centre.y + offset.y;

				context.drawImage(
					fill,
					x - BADGE_SIZE / 2,
					y - BADGE_SIZE / 2,
					BADGE_SIZE,
					BADGE_SIZE,
				);
				context.drawImage(
					ring,
					x - BADGE_SIZE / 2,
					y - BADGE_SIZE / 2,
					BADGE_SIZE,
					BADGE_SIZE,
				);
				context.drawImage(
					icons.image,
					frame.x,
					frame.y,
					frame.width,
					frame.height,
					x - width / 2,
					y - height / 2,
					width,
					height,
				);

				renderCooldownShadow(context, x, y, ability.getCooldownProgress());
			},
		);

		context.restore();
	}

	/**
	 * @returns {boolean} Whether the player is holding an ability's button down.
	 */
	isHoldingAbility() {
		const state = this.stateMachine.currentState;

		return state instanceof PlayerState && state.isHoldingAbility();
	}

	/**
	 * Swaps the world's gravity for a pull toward the platform the player
	 * clings to, or, off a platform, weakens it by gravityScale. Arena calls
	 * this before every physics step, before Matter adds the world's
	 * gravity, so the world's share is taken off here.
	 *
	 * @returns {void}
	 */
	applyGravity() {
		const { gravity } = engine;
		const strength = Math.hypot(gravity.x, gravity.y);
		const scale = this.body.mass * gravity.scale;

		if (!this.gravityDirection) {
			// Matter adds the full pull, so take off the share not wanted.
			const removed = scale * (1 - this.gravityScale);
			this.body.force.x -= removed * gravity.x;
			this.body.force.y -= removed * gravity.y;
			return;
		}

		this.body.force.x +=
			scale * (this.gravityDirection.x * strength - gravity.x);
		this.body.force.y +=
			scale * (this.gravityDirection.y * strength - gravity.y);
	}

	/** @param {CanvasRenderingContext2D} context */
	renderDebug(context) {
		super.renderDebug(context);

		const isGrounded =
			this.stateMachine.currentState instanceof PlayerWalkState ||
			this.stateMachine.currentState instanceof PlayerIdleState;

		// The surface normal: from the anchor inside the platform out through the player.
		if (this.surfaceAnchor && isGrounded) {
			const p1 = this.surfaceAnchor;
			const p2 = this.body.position;

			context.strokeStyle = "red";
			context.lineWidth = 2;

			context.beginPath();
			context.moveTo(p1.x, p1.y);
			context.lineTo(p2.x, p2.y);
			context.stroke();
		}
	}

	/**
	 * @param {GameObject} other
	 * @param {MatterPair} pair
	 */
	onCollide(other, pair) {
		if (other instanceof Platform) {
			this.land(other);
		}

		const state = this.stateMachine.currentState;
		if (state instanceof PlayerState) {
			state.onCollide(other, pair);
		}
	}

	/**
	 * How many times wider than tall the body is. 1 is a circle.
	 *
	 * @type {number}
	 */
	widthRatio = 1;

	/** @returns {number} Pixels from the body's centre to its side, the widest it reaches. */
	get halfWidth() {
		return (this.body.circleRadius ?? 0) * this.widthRatio;
	}

	/**
	 * Stretches or squashes the body sideways, in its own frame, keeping its
	 * height, its turn and its mass. circleRadius is kept as the half-height:
	 * Matter clears it on an uneven resize, but the game measures the player
	 * by it, and it still scales with the Shrink + Grow Ray's even resizes.
	 *
	 * @param {number} ratio How many times wider than tall to make it.
	 * @returns {void}
	 */
	setWidthRatio(ratio) {
		const { body } = this;
		const { angle, mass, circleRadius } = body;
		const couldNotTurn = body.inertia === Number.POSITIVE_INFINITY;

		// Body.scale stretches along the arena's axes, so stretch it upright.
		Body.setAngle(body, 0);
		Body.scale(body, ratio / this.widthRatio, 1);
		Body.setAngle(body, angle);
		body.circleRadius = circleRadius;
		Body.setMass(body, mass);

		if (couldNotTurn) {
			Body.setInertia(body, Number.POSITIVE_INFINITY);
		}

		this.widthRatio = ratio;
	}

	/**
	 * How far the body's edge is from its centre in a given direction: from
	 * the half-height straight up or down, to halfWidth to the sides.
	 *
	 * @param {Point} direction Any direction in the arena; it needn't be a unit vector.
	 * @returns {number} Pixels.
	 */
	getEdgeDistance(direction) {
		const height = this.body.circleRadius ?? 0;
		const width = this.halfWidth;
		// Into the body's own frame.
		const cos = Math.cos(-this.body.angle);
		const sin = Math.sin(-this.body.angle);
		const x = direction.x * cos - direction.y * sin;
		const y = direction.x * sin + direction.y * cos;
		const length = Math.hypot(x, y);

		if (length === 0) {
			return height;
		}

		return (
			(width * height) / Math.hypot((height * x) / length, (width * y) / length)
		);
	}

	/**
	 * A body the player's shape, grown by a margin all round and turned the
	 * same way, for checking what's within reach. It isn't in the world.
	 *
	 * @param {number} margin Pixels to add round the edge.
	 * @returns {MatterBody} The probe.
	 */
	createProbe(margin) {
		const { position, angle, circleRadius } = this.body;
		const height = (circleRadius ?? 0) + margin;
		const probe = Bodies.circle(position.x, position.y, height);

		Body.scale(probe, (this.halfWidth + margin) / height, 1);
		Body.setAngle(probe, angle);

		return probe;
	}

	/**
	 * A short animation drawn in place of standing or walking: the squash on
	 * landing, or turning round. Only the picture changes; the player moves
	 * exactly as they would without it, and jumping or using an ability cuts
	 * it off.
	 *
	 * @type {{ sheet: SpriteSheet, animation: Animation<number>, facingRight: boolean | null } | null}
	 */
	flourish = null;

	/** Set by land(), for updateFlourish() to squash once the player's standing. */
	hasJustLanded = false;

	/** Which way the player faced, and whether they were on foot, last update. */
	lastFacingRight = true;
	wasOnFoot = false;

	/**
	 * Starts a flourish from the first frame, replacing any already playing.
	 *
	 * @param {SpriteSheet} sheet The frames to play, once.
	 * @param {number} interval Seconds per frame.
	 * @param {boolean | null} [facingRight] Which way to draw it, or null to follow the player.
	 * @returns {void}
	 */
	playFlourish(sheet, interval, facingRight = null) {
		this.flourish = {
			sheet,
			animation: new Animation(
				sheet.frames.map((_, index) => index),
				interval,
				1,
			),
			facingRight,
		};
	}

	/**
	 * Starts the landing squash and the turn when they're due, plays the
	 * flourish on, and drops it once it's done or the player's no longer
	 * standing or walking.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	updateFlourish(dt) {
		const state = this.stateMachine.currentState;
		const isOnFoot =
			state instanceof PlayerIdleState || state instanceof PlayerWalkState;

		if (this.hasJustLanded) {
			this.hasJustLanded = false;
			if (isOnFoot) {
				this.playFlourish(playerSheets.land, LAND_FRAME_INTERVAL);
			}
		}

		// Turning round on the ground. The art turns from facing the old way
		// to facing out of the screen, so it's drawn the old way round.
		if (
			isOnFoot &&
			this.wasOnFoot &&
			this.facingRight !== this.lastFacingRight
		) {
			this.playFlourish(
				playerSheets.turn,
				TURN_FRAME_INTERVAL,
				this.lastFacingRight,
			);
		}

		this.lastFacingRight = this.facingRight;
		this.wasOnFoot = isOnFoot;

		if (!this.flourish) {
			return;
		}

		this.flourish.animation.update(dt);
		if (!isOnFoot || this.flourish.animation.isDone()) {
			this.flourish = null;
		}
	}

	/**
	 * Draws the flourish while one is playing, otherwise the state's frame.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} [angle] Sprite rotation in radians.
	 * @param {boolean} [facingRight] Whether to draw the sprite without mirroring.
	 * @returns {void}
	 */
	renderFrame(context, angle, facingRight) {
		const { flourish } = this;

		if (!flourish) {
			super.renderFrame(context, angle, facingRight);
			return;
		}

		const { sheet } = flourish;
		let flourishFrames = flourishSprites.get(sheet);
		if (!flourishFrames) {
			flourishFrames = loadSprites(
				this.game.images.get(sheet.image),
				sheet.frames,
			);
			flourishSprites.set(sheet, flourishFrames);
		}

		// Swap the flourish's frames in just for drawing, so the state's own
		// animation carries on underneath and picks up where it is after.
		const { frames, sprites, pixelsPerUnit, currentFrame } = this;
		this.frames = sheet.frames;
		this.sprites = flourishFrames;
		this.pixelsPerUnit = sheet.pixelsPerUnit;
		this.currentFrame = flourish.animation.getCurrentFrame();

		super.renderFrame(context, angle, flourish.facingRight ?? facingRight);

		this.frames = frames;
		this.sprites = sprites;
		this.pixelsPerUnit = pixelsPerUnit;
		this.currentFrame = currentFrame;
	}

	/**
	 * Puts the player on a platform. Plays the landing sound only if the
	 * player was in the air: touching another platform while grounded isn't
	 * a landing.
	 *
	 * @param {Platform} platform The platform the player is now on.
	 * @returns {void}
	 */
	land(platform) {
		// A player stuck to a loose boulder stays stuck while they touch it,
		// even when it carries them into another platform: that's what
		// squishes them.
		if (this.isStuckToLoosePlatform() && platform !== this.boundPlatform) {
			return;
		}

		if (!this.isOnGround) {
			this.game.sounds.play(SoundName.Land);
			this.hasJustLanded = true;
		}
		this.isOnGround = true;
		this.boundPlatform = platform;
	}

	/**
	 * @returns {boolean} Whether the player is on, and still touching, a loose platform like a thrown boulder.
	 */
	isStuckToLoosePlatform() {
		const platform = this.boundPlatform;

		return Boolean(
			this.isOnGround && platform?.isLoose && this.touchesPlatform(platform),
		);
	}

	/**
	 * Which platform the player is touching right now, if any. Matter only
	 * reports a collision when it starts, so a player already resting on a
	 * platform when it began falling would otherwise never land. A loose
	 * boulder wins over the map, so a player wedged between the two sticks to
	 * the boulder.
	 *
	 * @returns {Platform | null} A platform within CONTACT_TOLERANCE of the player's edge.
	 */
	findTouchingPlatform() {
		// A little bigger than the body, so resting exactly on the surface
		// counts as touching it.
		const probe = this.createProbe(CONTACT_TOLERANCE);
		const touching =
			this.arena?.platforms.filter(
				/** Keep platforms that can support the player. */ (platform) =>
					this.touchesPlatform(platform, probe),
			) ?? [];

		return (
			touching.find(
				/** Prefer a loose boulder over the map. */ (platform) =>
					platform.isLoose,
			) ??
			touching[0] ??
			null
		);
	}

	/**
	 * Finds the platform at the player's feet for Rock Throw.
	 * @returns {Platform | null}
	 */
	findRockThrowSource() {
		const platforms = this.arena?.platforms ?? [];
		const { boundPlatform, body } = this;
		const radius = body.circleRadius ?? 0;
		if (
			this.isOnGround &&
			boundPlatform &&
			platforms.includes(boundPlatform) &&
			this.touchesPlatform(boundPlatform)
		) {
			return boundPlatform;
		}

		const probe = Bodies.circle(
			body.position.x,
			body.position.y + radius,
			CONTACT_TOLERANCE,
		);
		return (
			platforms.find(
				/** Find a platform intersecting the player's probe. */ (platform) =>
					this.touchesPlatform(platform, probe),
			) ?? null
		);
	}

	/**
	 * Checks one platform without depending on the order of arena contacts.
	 * @param {Platform} platform
	 * @param {MatterBody} [probe]
	 * @returns {boolean}
	 */
	touchesPlatform(platform, probe = this.createProbe(CONTACT_TOLERANCE)) {
		return (
			!platform.shouldCleanUp &&
			platform.body.collisionFilter.mask !== 0 &&
			Query.collides(probe, [platform.body]).length > 0
		);
	}
}

/**
 * Shades an ability's badge for the part of its cooldown still to go: a
 * dark wedge from the top, clockwise, that shrinks back to the top as the
 * cooldown runs out, like a clock wiping it clean.
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {number} x The badge's centre.
 * @param {number} y The badge's centre.
 * @param {number} progress How much of the cooldown is left, from 0 to 1.
 * @returns {void}
 */
function renderCooldownShadow(context, x, y, progress) {
	if (progress <= 0) {
		return;
	}

	const top = -Math.PI / 2;
	// The cleared part grows clockwise from the top; the rest stays dark.
	const start = top + (1 - progress) * Math.PI * 2;

	context.save();
	context.fillStyle = COOLDOWN_SHADOW;
	context.beginPath();
	context.moveTo(x, y);
	context.arc(x, y, COOLDOWN_SHADOW_RADIUS, start, top + Math.PI * 2);
	context.closePath();
	context.fill();
	context.restore();
}
