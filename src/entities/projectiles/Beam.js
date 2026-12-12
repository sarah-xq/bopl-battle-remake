import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { matter, world } from "@src/services/physics.js";
import Projectile from "./Projectile.js";

const { Bodies, Body, Composite, Query } = matter;

/** What the ray does to whatever it hits: how many size tiers it moves it. */
export const BeamMode = Object.freeze({
	Grow: 1,
	Shrink: -1,
});

/** Grow is green and shrink is pink, on the beam and on the aim guide. */
export const BEAM_COLOURS = Object.freeze({
	[BeamMode.Grow]: "#6dff4f",
	[BeamMode.Shrink]: "#ff4fd2",
});

// Pixels per second. Fast, but a shot can still be seen and dodged.
const BEAM_SPEED = 900;

// Half the beam's width, in pixels.
const BEAM_RADIUS = 5;

// The beam moves this far at a time, in pixels, checking for hits on each
// one, so it can't skip through a thin platform or a shrunk player.
const SUB_STEP = BEAM_RADIUS;

// How long the glowing streak behind the head is, in pixels.
const TRAIL_LENGTH = 80;

// How far past the arena's edges the beam goes before it's gone, in pixels.
const OFF_SCREEN_MARGIN = 50;

// The ring where the beam hits: how long it lasts and how wide it gets.
const HIT_TIME = 0.3;
const HIT_RADIUS = 34;

/**
 * The shot fired by the Shrink + Grow Ray. It flies straight, ignoring
 * gravity, and the first player, platform or projectile it touches moves one
 * size tier up or down. It doesn't push anything: it isn't part of the
 * physics, and finds what it hits with ray casts.
 *
 * Owner: Caio Nunes (Shrink + Grow Ray).
 * @see src/states/player/PlayerRayState.js
 */
export default class Beam extends Projectile {
	/** Pixels flown so far, so the trail doesn't start behind the gun. */
	travelled = 0;

	/**
	 * Seconds left on the hit ring, once the beam has hit something.
	 *
	 * @type {number | null}
	 */
	hitTimer = null;

	/** Whether the hit changed anything. A target at its size limit just fizzles. */
	didResize = false;

	/**
	 * Builds a beam at the gun's muzzle.
	 *
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} owner The player firing it.
	 * @param {Point} position Where it leaves the gun.
	 * @param {Point} direction Which way it flies, as a unit vector.
	 * @param {number} mode A BeamMode.
	 * @returns {Beam} The fired beam.
	 */
	static fire(game, owner, position, direction, mode) {
		// Static, so gravity leaves it alone, and with an empty mask, so it
		// never collides with anything: it's moved and tested by hand.
		const body = Bodies.circle(position.x, position.y, BEAM_RADIUS, {
			isStatic: true,
			isSensor: true,
			collisionFilter: { group: 0, category: 0x0001, mask: 0 },
		});

		return new Beam(game, body, owner, direction, mode);
	}

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The beam's head.
	 * @param {Player} owner The player who fired it.
	 * @param {Point} direction Which way it flies, as a unit vector.
	 * @param {number} mode A BeamMode.
	 */
	constructor(game, body, owner, direction, mode) {
		super(game, body, owner);
		this.direction = { ...direction };
		this.mode = mode;
		this.colour = BEAM_COLOURS[mode];
	}

	/**
	 * Flies on, a sub-step at a time, until it hits something or leaves the
	 * arena. After a hit, plays the ring until it's done.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.hitTimer !== null) {
			this.hitTimer -= dt;
			if (this.hitTimer <= 0) {
				this.shouldCleanUp = true;
			}
			return;
		}

		const targets = Composite.allBodies(world).filter((body) =>
			this.canHit(body),
		);
		let remaining = BEAM_SPEED * dt;

		while (remaining > 0) {
			const step = Math.min(SUB_STEP, remaining);
			const start = { ...this.body.position };
			const end = {
				x: start.x + this.direction.x * step,
				y: start.y + this.direction.y * step,
			};
			const target = this.findFirstHit(targets, start, end);

			if (target) {
				this.hit(target);
				return;
			}

			Body.setPosition(this.body, end);
			this.travelled += step;
			remaining -= step;
		}

		if (this.isOffScreen()) {
			this.removeBody();
		}
	}

	/**
	 * @param {MatterBody} body A body in the world.
	 * @returns {boolean} Whether the beam can hit it: not the beam itself, its owner, another beam, or anything already gone.
	 */
	canHit(body) {
		const entity = body.parent.entity;

		return (
			body !== this.body &&
			entity !== undefined &&
			entity !== this.owner &&
			!(entity instanceof Beam) &&
			!entity.isDead
		);
	}

	/**
	 * @param {MatterBody[]} targets Bodies the beam can hit.
	 * @param {Point} start Where this sub-step starts.
	 * @param {Point} end Where this sub-step ends.
	 * @returns {GameObject | undefined} The object nearest the start that the sub-step touches.
	 */
	findFirstHit(targets, start, end) {
		const hits = Query.ray(targets, start, end, BEAM_RADIUS * 2);
		let nearest;
		let nearestDistance = Number.POSITIVE_INFINITY;

		hits.forEach((/** @type {{ body: MatterBody }} */ { body }) => {
			const { x, y } = body.position;
			const distance = Math.hypot(x - start.x, y - start.y);

			if (distance < nearestDistance) {
				nearestDistance = distance;
				nearest = body.parent.entity;
			}
		});

		return nearest;
	}

	/**
	 * Resizes the target and stops here, leaving the hit ring behind.
	 *
	 * @param {GameObject} target What the beam hit.
	 * @returns {void}
	 */
	hit(target) {
		this.didResize = target.changeSizeTier(this.mode);
		this.hitTimer = HIT_TIME;
		Composite.remove(world, this.body);
	}

	/**
	 * @returns {boolean} Whether the head is well past any edge of the arena.
	 */
	isOffScreen() {
		const { x, y } = this.body.position;

		return (
			x < -OFF_SCREEN_MARGIN ||
			x > CANVAS_WIDTH + OFF_SCREEN_MARGIN ||
			y < -OFF_SCREEN_MARGIN ||
			y > CANVAS_HEIGHT + OFF_SCREEN_MARGIN
		);
	}

	/**
	 * Draws the glowing streak, or the ring where it hit.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		if (this.hitTimer === null) {
			this.renderStreak(context);
		} else {
			this.renderHit(context);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderStreak(context) {
		const head = this.body.position;
		const length = Math.min(this.travelled, TRAIL_LENGTH);
		const tail = {
			x: head.x - this.direction.x * length,
			y: head.y - this.direction.y * length,
		};

		context.save();
		context.lineCap = "round";
		context.shadowColor = this.colour;
		context.shadowBlur = 12;

		if (length > 0) {
			const gradient = context.createLinearGradient(
				tail.x,
				tail.y,
				head.x,
				head.y,
			);
			gradient.addColorStop(0, "rgba(255, 255, 255, 0)");
			gradient.addColorStop(1, this.colour);

			context.strokeStyle = gradient;
			context.lineWidth = BEAM_RADIUS * 2;
			context.beginPath();
			context.moveTo(tail.x, tail.y);
			context.lineTo(head.x, head.y);
			context.stroke();
		}

		context.fillStyle = "#ffffff";
		context.beginPath();
		context.arc(head.x, head.y, BEAM_RADIUS * 0.8, 0, Math.PI * 2);
		context.fill();
		context.restore();
	}

	/**
	 * An expanding ring that fades out. Smaller and grey if nothing changed.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderHit(context) {
		const progress = 1 - Math.max(0, this.hitTimer ?? 0) / HIT_TIME;
		const maxRadius = this.didResize ? HIT_RADIUS : HIT_RADIUS / 2;
		const { x, y } = this.body.position;

		context.save();
		context.globalAlpha = 1 - progress;
		context.strokeStyle = this.didResize ? this.colour : "#bbbbbb";
		context.shadowColor = context.strokeStyle;
		context.shadowBlur = 10;
		context.lineWidth = 4 * (1 - progress) + 1;
		context.beginPath();
		context.arc(x, y, maxRadius * progress, 0, Math.PI * 2);
		context.stroke();
		context.restore();
	}
}
