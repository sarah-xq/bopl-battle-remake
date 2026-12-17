import { abilitySheets, PLAYER_BODY_UNITS } from "@src/config/sprites.js";
import {
	PLAYER_ART_RADIUS,
	PLAYER_RADIUS,
	PLAYER_WIDTH_RATIO,
} from "@src/entities/Player.js";
import { PlayerStateName, SoundName } from "@src/enums.js";
import { engine, matter } from "@src/services/physics.js";
import PlayerState from "./PlayerState.js";

const { Body } = matter;

const SHEET = abilitySheets.rock;

/** Seconds the player stays a rock, however much it bounces. */
export const ROCK_DURATION = 3;

/**
 * How much of an impact the rock bounces back with. Matter takes the larger
 * restitution of the two bodies, so this is what it bounces with everywhere.
 */
export const ROCK_RESTITUTION = 0.8;

/** Radius the rock is drawn and collides at, in pixels: the blob's size, as in Bopl. */
const ROCK_RADIUS = 36;

/** How heavy the rock is next to the blob. Light enough to fly off whatever it hits. */
const ROCK_WEIGHT = 0.25;

/**
 * How fast the rock starts spinning, next to rolling: 1 turns it as if it
 * rolled without slipping at the speed the player was moving, so more spins
 * it faster than that.
 */
const SPIN_PER_ROLL = 1.5;

/** Below this speed, in pixels per step, a touching rock counts as resting on the platform. */
const REST_SPEED = 0.8;

/**
 * Transformed into a bouncing rock, immune to everything but falling out of bounds.
 *
 * Owner: Sarah Soucy (Invulnerable Rock).
 */
export default class PlayerRockState extends PlayerState {
	/** Seconds left as a rock. */
	remaining = ROCK_DURATION;

	/** The blob's art size, put back when the rock ends. */
	playerArtBodyUnits = PLAYER_BODY_UNITS;

	/** The blob's body radius, put back when the rock ends. */
	playerRadius = PLAYER_RADIUS;

	/** The blob's body settings, put back when the rock ends. */
	bodySettings = { density: 0, restitution: 0, friction: 0, frictionAir: 0 };

	/**
	 * Players the rock touched during the last physics step, killed once it ends.
	 *
	 * @type {Set<Player>}
	 */
	crushed = new Set();

	/**
	 * Turns the player into the rock: springy, light, spinning, and immune.
	 *
	 * @param {unknown} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		const { player } = this;
		const { body } = player;

		this.remaining = ROCK_DURATION;
		this.crushed.clear();
		const spin = this.getStartingSpin();
		// The rock is a round ball, not the blob's squashed circle.
		player.setWidthRatio(1);
		this.playerArtBodyUnits = player.artBodyUnits;
		this.playerRadius = body.circleRadius ?? PLAYER_RADIUS;
		this.bodySettings = {
			density: body.density,
			restitution: body.restitution,
			friction: body.friction,
			frictionAir: body.frictionAir,
		};

		// Grow the body to the ball, so the rock rests on platforms and hits
		// players with its edge instead of sinking into them.
		Body.scale(
			body,
			ROCK_RADIUS / (body.circleRadius ?? PLAYER_RADIUS),
			ROCK_RADIUS / (body.circleRadius ?? PLAYER_RADIUS),
		);
		player.loadSheet(SHEET);
		// Draw the ball exactly as wide as its body, so art and collider agree.
		player.artBodyUnits =
			(SHEET.frames[0].width / SHEET.pixelsPerUnit) *
			(PLAYER_ART_RADIUS / PLAYER_RADIUS);
		player.currentFrame = 0;
		player.isInvulnerable = true;
		player.isOnGround = false;
		player.boundPlatform = null;
		player.gravityDirection = null;

		// Springy off platforms, and too light to be stopped by what it hits.
		Body.setDensity(body, body.density * ROCK_WEIGHT);
		body.restitution = ROCK_RESTITUTION;
		body.friction = 0.05;
		body.frictionAir = 0.004;
		// A ball rolls, so let impacts spin it instead of holding the blob's angle.
		Body.setInertia(body, (body.mass * ROCK_RADIUS ** 2) / 2);
		// Keeps rolling the way the player was going.
		Body.setAngularVelocity(body, spin);
		this.game.sounds.play(SoundName.RockTransform);
	}

	/**
	 * How fast the rock spins as it forms, from the way the player was moving:
	 * as a ball rolling along the surface they were on, or along the floor in
	 * the air. Moving right across a floor spins it clockwise.
	 *
	 * @returns {number} Angular velocity in radians per step.
	 */
	getStartingSpin() {
		const { player } = this;
		const { velocity } = player.body;
		const surfaceNormal = player.isOnGround ? player.surfaceNormal : null;
		// Up, away from the surface rolled along.
		const up = surfaceNormal ?? { x: 0, y: -1 };
		// Moving with a platform isn't rolling along it.
		const platform = surfaceNormal ? player.boundPlatform : null;
		const platformVelocity = platform?.body.velocity ?? { x: 0, y: 0 };
		const relative = {
			x: velocity.x - platformVelocity.x,
			y: velocity.y - platformVelocity.y,
		};
		// The speed along the surface, rightward from up.
		const along = up.x * relative.y - up.y * relative.x;

		return (along / ROCK_RADIUS) * SPIN_PER_ROLL;
	}

	/**
	 * Puts the blob back: its weight, its grip, and its upright pose.
	 *
	 * @returns {void}
	 */
	exit() {
		const { player } = this;
		const { body } = player;

		player.isInvulnerable = false;
		player.artBodyUnits = this.playerArtBodyUnits;
		const scale = this.playerRadius / (body.circleRadius ?? ROCK_RADIUS);
		Body.scale(body, scale, scale);
		Body.setDensity(body, this.bodySettings.density);
		body.restitution = this.bodySettings.restitution;
		body.friction = this.bodySettings.friction;
		body.frictionAir = this.bodySettings.frictionAir;
		Body.setInertia(body, Number.POSITIVE_INFINITY);
		Body.setAngle(body, 0);
		Body.setAngularVelocity(body, 0);
		player.setWidthRatio(PLAYER_WIDTH_RATIO);
		super.exit();
	}

	/**
	 * Runs the rock's own countdown and nothing else: it doesn't walk, steer or
	 * use abilities, so it keeps whatever momentum it was hit into.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		// A rock can't use abilities, so a click made while one doesn't wait
		// around to throw a grenade the moment the transformation ends.
		this.player.controls.clearAbilityPresses();
		this.crushTouchedPlayers();
		this.remaining -= dt;

		if (this.remaining > 0) {
			return;
		}

		if (this.isRestingOnPlatform()) {
			this.player.changeState(PlayerStateName.Idle);
			return;
		}

		// Bounced off a platform on the way: nothing is holding it up, so leave
		// the stale ground contact behind before falling.
		this.player.isOnGround = false;
		this.player.boundPlatform = null;
		this.player.changeState(PlayerStateName.Fall);
	}

	/**
	 * Marks a player the rock ran into, to be eliminated once the physics step
	 * is over. Another invulnerable rock can't be crushed, and neither can the
	 * rock itself.
	 *
	 * @param {GameObject} other The object the rock touched.
	 * @returns {void}
	 */
	onCollide(other) {
		const { player } = this;
		const target = /** @type {Player} */ (other);

		if (
			target === player ||
			target.isInvulnerable ||
			target.isDead ||
			!player.arena?.players.includes(target)
		) {
			return;
		}

		this.crushed.add(target);
	}

	/**
	 * Eliminates every player the rock touched. Matter reports collisions in the
	 * middle of a step, and dying takes the player's body out of the world, so
	 * the kill waits until the step is over, as the grenade's blast does.
	 *
	 * @returns {void}
	 */
	crushTouchedPlayers() {
		for (const other of this.crushed) {
			if (!other.isDead) {
				other.changeState(PlayerStateName.Death);
			}
		}

		this.crushed.clear();
	}

	/**
	 * A resting body keeps its collision pair but its vertices stop overlapping
	 * the platform's, so this asks Matter for the live contacts instead of
	 * testing the shapes.
	 *
	 * @returns {boolean} Whether the rock is touching a platform and slow enough to be sitting on it.
	 */
	isRestingOnPlatform() {
		const { player } = this;
		const platforms = new Set(
			(player.arena?.platforms ?? []).map(
				/** Collect the bodies used for rock contact tests. */ (platform) =>
					platform.body,
			),
		);
		/** @type {MatterPair[]} */
		const pairs = engine.pairs.list;
		const touching = pairs.some(
			/** Check whether this collision supports the rock from below. */ (
				pair,
			) => {
				if (!pair.isActive) {
					return false;
				}

				// Collision pairs point at the parts of a compound body.
				const a = pair.bodyA.parent ?? pair.bodyA;
				const b = pair.bodyB.parent ?? pair.bodyB;

				return (
					(a === player.body && platforms.has(b)) ||
					(b === player.body && platforms.has(a))
				);
			},
		);
		const { velocity } = player.body;

		return touching && Math.hypot(velocity.x, velocity.y) < REST_SPEED;
	}
}
