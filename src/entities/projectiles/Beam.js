import Particle from "@lib/Particle.js";
import ParticleSystem from "@lib/ParticleSystem.js";
import {
	getRandomNumber,
	getRandomPositiveNumber,
	pickRandomElement,
} from "@lib/Random.js";
import Vector from "@lib/Vector.js";
import { ArenaView, WATER_LEVEL } from "@src/config/game.js";
import { SoundName } from "@src/enums.js";
import { matter, world } from "@src/services/physics.js";
import Projectile from "./Projectile.js";

const { Bodies, Composite, Query } = matter;

/** What the ray does to whatever it hits: how many size tiers it moves it. */
export const BeamMode = Object.freeze({
	Grow: 1,
	Shrink: -1,
});

/**
 * The laser's colours: green for grow, orange for shrink. The core is the
 * bright line down the middle; the particles pick from the rest at random.
 *
 * @type {Record<number, { core: string, glow: string, particles: ParticleColour[] }>}
 */
const LASER_COLOURS = {
	[BeamMode.Grow]: {
		core: "#e6ffd6",
		glow: "#4dff3a",
		particles: [
			{ r: 109, g: 255, b: 79 },
			{ r: 57, g: 220, b: 90 },
			{ r: 180, g: 255, b: 140 },
			{ r: 30, g: 190, b: 60 },
		],
	},
	[BeamMode.Shrink]: {
		core: "#fff0d9",
		glow: "#ff8a1f",
		particles: [
			{ r: 255, g: 140, b: 30 },
			{ r: 255, g: 100, b: 0 },
			{ r: 255, g: 190, b: 90 },
			{ r: 230, g: 80, b: 10 },
		],
	},
};

// Half the width of what the laser can hit, in pixels.
const BEAM_RADIUS = 5;

// The laser is traced this far at a time, in pixels, checking for hits on
// each step, so it can't skip through a thin platform or a shrunk player.
const SUB_STEP = 8;

// How far past the arena's edges the laser reaches when it hits nothing.
const OFF_SCREEN_MARGIN = 50;

// How many times the laser can reflect off the water before it stops.
const MAX_BOUNCES = 1;
// How far past the water surface the reflected ray starts, so it clears it.
const SURFACE_OFFSET = 0.25;

// Seconds the laser stays on screen, fading out.
const LASER_TIME = 0.35;
// The glowing line's thickness when it fires, in pixels. It thins to nothing.
const GLOW_WIDTH = 14;
const CORE_WIDTH = 4;

// One particle every this many pixels of laser.
const PARTICLE_SPACING = 5;
// Pixels per second the particles drift off the line, either way.
const PARTICLE_DRIFT = 70;
const PARTICLE_RADIUS = { min: 1.5, max: 4 };
const PARTICLE_LIFETIME = { min: 0.2, max: 0.5 };

/**
 * The shot fired by the Shrink + Grow Ray: a laser that reaches its target
 * the moment it fires. The first player, platform or projectile on its line
 * moves one size tier up or down. It doesn't push anything: it isn't part of
 * the physics, and finds what it hits with ray casts. Then it lingers as a
 * glowing line that thins out, shedding particles, green for grow and orange
 * for shrink.
 *
 * Owner: Caio Nunes (Shrink + Grow Ray).
 * @see src/states/player/PlayerRayState.js
 */
export default class Beam extends Projectile {
	/** Seconds left before the laser has faded out. */
	timeLeft = LASER_TIME;

	/** The sparks along the laser. */
	effects = new ParticleSystem();

	/** Straight pieces of the laser, from the muzzle to its end. @type {{ start: Point, end: Point }[]} */
	segments = [];

	/** @returns {boolean} Never: the laser is light, and its body just marks where it was fired. */
	canSplash() {
		return false;
	}

	/**
	 * Fires a laser from the gun's muzzle.
	 *
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} owner The player firing it.
	 * @param {Point} position Where it leaves the gun.
	 * @param {Point} direction Which way it goes, as a unit vector.
	 * @param {number} mode A BeamMode.
	 * @returns {Beam} The fired laser.
	 */
	static fire(game, owner, position, direction, mode) {
		// Static, so gravity leaves it alone, and with an empty mask, so it
		// never collides with anything. It only marks where the laser starts.
		const body = Bodies.circle(position.x, position.y, BEAM_RADIUS, {
			isStatic: true,
			isSensor: true,
			collisionFilter: { group: 0, category: 0x0001, mask: 0 },
		});

		return new Beam(game, body, owner, direction, mode);
	}

	/**
	 * Traces the laser to whatever it hits, resizes it straight away and
	 * plays the hit sound.
	 *
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body Where the laser starts.
	 * @param {Player} owner The player who fired it.
	 * @param {Point} direction Which way it goes, as a unit vector.
	 * @param {number} mode A BeamMode.
	 */
	constructor(game, body, owner, direction, mode) {
		super(game, body, owner);
		this.direction = { ...direction };
		this.mode = mode;
		this.colours = LASER_COLOURS[mode];
		this.start = { ...body.position };

		// The body is only needed to trace from; nothing should find it.
		Composite.remove(world, body);

		const { segments, target } = this.trace();
		this.segments = segments;
		this.end = segments[segments.length - 1]?.end ?? { ...this.start };

		if (target) {
			target.changeSizeTier(mode);
			game.sounds.play(SoundName.RayHit);
		}
		this.spawnParticles();
	}

	/**
	 * Walks the laser out from the muzzle a sub-step at a time until it
	 * touches something or leaves the arena. The shot can hit its owner after
	 * reflecting off the water.
	 *
	 * @returns {{ segments: { start: Point, end: Point }[], target: GameObject | undefined }} The laser's path, and what it hit at the end.
	 */
	trace() {
		/** @type {MatterBody[]} */
		const targets = Composite.allBodies(world).filter(
			/** Keep bodies this ray is allowed to resize. */
			(/** @type {MatterBody} */ body) => this.canHit(body),
		);
		let legTargets = targets.filter(
			/** Let the shot leave the shooter even if the muzzle overlaps their body. */
			(body) => body.parent.entity !== this.owner,
		);
		let direction = { ...this.direction };
		let point = { ...this.start };
		let legStart = { ...this.start };
		let bounces = 0;
		/** @type {{ start: Point, end: Point }[]} */
		const segments = [];

		while (!this.isOffScreen(point)) {
			const next = {
				x: point.x + direction.x * SUB_STEP,
				y: point.y + direction.y * SUB_STEP,
			};

			if (direction.y > 0 && next.y >= WATER_LEVEL) {
				const ratio = (WATER_LEVEL - point.y) / (next.y - point.y);
				const waterPoint = {
					x: point.x + (next.x - point.x) * ratio,
					y: WATER_LEVEL,
				};
				const target = this.findFirstHit(legTargets, point, waterPoint);

				if (target) {
					segments.push({ start: legStart, end: point });
					return { segments, target };
				}

				segments.push({ start: legStart, end: waterPoint });

				if (bounces >= MAX_BOUNCES) {
					return { segments, target: undefined };
				}

				bounces += 1;
				legTargets = targets;
				direction = { x: direction.x, y: -direction.y };
				point = {
					x: waterPoint.x + direction.x * SURFACE_OFFSET,
					y: waterPoint.y + direction.y * SURFACE_OFFSET,
				};
				legStart = point;
				continue;
			}

			const target = this.findFirstHit(legTargets, point, next);

			if (target) {
				segments.push({ start: legStart, end: point });
				return { segments, target };
			}

			point = next;
		}

		segments.push({ start: legStart, end: point });

		return { segments, target: undefined };
	}

	/**
	 * @param {MatterBody} body A body in the world.
	 * @returns {boolean} Whether this is a live target the ray can resize.
	 */
	canHit(body) {
		const entity = body.parent.entity;

		return (
			body !== this.body &&
			entity !== undefined &&
			!(entity instanceof Beam) &&
			!entity.isDead
		);
	}

	/**
	 * @param {MatterBody[]} targets Bodies the laser can hit.
	 * @param {Point} start Where this sub-step starts.
	 * @param {Point} end Where this sub-step ends.
	 * @returns {GameObject | undefined} The object nearest the start that the sub-step touches.
	 */
	findFirstHit(targets, start, end) {
		const hits = Query.ray(targets, start, end, BEAM_RADIUS * 2);
		let nearest;
		let nearestDistance = Number.POSITIVE_INFINITY;

		hits.forEach(
			/** Test the ray segment against one candidate body. */ (
				/** @type {{ body: MatterBody }} */ { body },
			) => {
				const { x, y } = body.position;
				const distance = Math.hypot(x - start.x, y - start.y);

				if (distance < nearestDistance) {
					nearestDistance = distance;
					nearest = body.parent.entity;
				}
			},
		);

		return nearest;
	}

	/**
	 * @param {Point} point A point in the arena.
	 * @returns {boolean} Whether it's well past any edge of the arena.
	 */
	isOffScreen({ x, y }) {
		return (
			x < ArenaView.left - OFF_SCREEN_MARGIN ||
			x > ArenaView.right + OFF_SCREEN_MARGIN ||
			y < ArenaView.top - OFF_SCREEN_MARGIN ||
			y > ArenaView.bottom + OFF_SCREEN_MARGIN
		);
	}

	/**
	 * Scatters sparks all along the laser, each drifting off the line and
	 * fading on its own.
	 *
	 * @returns {void}
	 */
	spawnParticles() {
		const palette = this.colours.particles;

		for (const { start, end } of this.segments) {
			const dx = end.x - start.x;
			const dy = end.y - start.y;
			const length = Math.hypot(dx, dy);

			if (length === 0) {
				continue;
			}

			const direction = { x: dx / length, y: dy / length };
			const count = Math.max(1, Math.floor(length / PARTICLE_SPACING));
			// Square to the laser, for the drift.
			const normal = { x: -direction.y, y: direction.x };

			for (let index = 0; index < count; index += 1) {
				const along = getRandomPositiveNumber(0, length);
				const drift = getRandomNumber(0, PARTICLE_DRIFT);
				const colour = pickRandomElement(palette);

				this.effects.add(
					new Particle(
						start.x + direction.x * along,
						start.y + direction.y * along,
						colour,
						{
							velocity: new Vector(normal.x * drift, normal.y * drift),
							radius: getRandomPositiveNumber(
								PARTICLE_RADIUS.min,
								PARTICLE_RADIUS.max,
							),
							lifetime: getRandomPositiveNumber(
								PARTICLE_LIFETIME.min,
								PARTICLE_LIFETIME.max,
							),
						},
					),
				);
			}
		}
	}

	/**
	 * Fades the laser and its sparks, and goes once both are gone.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.timeLeft = Math.max(0, this.timeLeft - dt);
		this.effects.update(dt);

		if (this.timeLeft === 0 && this.effects.particles.length === 0) {
			this.shouldCleanUp = true;
		}
	}

	/**
	 * Draws the glowing line and the sparks, added onto what's behind so they
	 * light it up.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		context.save();
		context.globalCompositeOperation = "lighter";
		this.renderLine(context);
		this.effects.render(context);
		context.restore();
	}

	/**
	 * A wide glow with a bright core, both thinning to nothing as it fades.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderLine(context) {
		const strength = this.timeLeft / LASER_TIME;

		if (strength <= 0) {
			return;
		}

		const { segments, colours } = this;

		if (segments.length === 0) {
			return;
		}

		context.save();
		context.lineCap = "round";
		context.lineJoin = "round";
		context.globalAlpha = strength;
		context.shadowColor = colours.glow;
		context.shadowBlur = 16;

		context.strokeStyle = colours.glow;
		context.lineWidth = GLOW_WIDTH * strength;
		context.beginPath();
		context.moveTo(segments[0].start.x, segments[0].start.y);
		for (const segment of segments) {
			context.lineTo(segment.end.x, segment.end.y);
		}
		context.stroke();

		context.strokeStyle = colours.core;
		context.lineWidth = CORE_WIDTH * strength;
		context.stroke();
		context.restore();
	}
}
