import Animation from "@lib/Animation.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { projectileSheets } from "@src/config/sprites.js";
import { matter, world } from "@src/services/physics.js";
import Projectile from "./Projectile.js";

const { Bodies, Body, Composite, Query } = matter;

/** What the ray does to whatever it hits: how many size tiers it moves it. */
export const BeamMode = Object.freeze({
	Grow: 1,
	Shrink: -1,
});

/** The ring where the beam hits: green for grow, pink for shrink. */
export const BEAM_COLOURS = Object.freeze({
	[BeamMode.Grow]: "#6dff4f",
	[BeamMode.Shrink]: "#ff4fd2",
});

// Pixels per second: across the whole arena in about a third of a second.
const BEAM_SPEED = 4000;

// Half the width of what the beam can hit, in pixels.
const BEAM_RADIUS = 5;

// The beam moves this far at a time, in pixels, checking for hits on each
// one, so it can't skip through a thin platform or a shrunk player.
const SUB_STEP = 8;

const SHEET = projectileSheets.rayBeam;
// Seconds per frame of the streak's crackle.
const FRAME_INTERVAL = 0.03;
// How long and how thick the streak is drawn, in pixels. The art is 532 by
// about 24; it's squashed lengthwise so it trails behind the head.
const STREAK_LENGTH = 220;
const STREAK_THICKNESS = 16;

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
		this.loadSheet(SHEET);
		this.crackle = new Animation(
			SHEET.frames.map((_, index) => index),
			FRAME_INTERVAL,
		);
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

		this.crackle.update(dt);
		this.currentFrame = this.crackle.getCurrentFrame();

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
	 * Draws the crackling streak, or the ring where it hit.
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
	 * Draws the streak pointing along the flight, its front end on the head.
	 * It's never longer than the distance flown, so it doesn't poke out
	 * behind the gun.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderStreak(context) {
		const frame = this.frames[this.currentFrame];
		const sprite = this.sprites[this.currentFrame];
		const length = Math.min(this.travelled, STREAK_LENGTH);

		if (!frame || !sprite || length <= 0) {
			return;
		}

		const { x, y } = this.body.position;

		context.save();
		context.translate(x, y);
		context.rotate(Math.atan2(this.direction.y, this.direction.x));
		context.scale(length / frame.width, STREAK_THICKNESS / frame.height);
		sprite.render(context, -frame.width, -frame.height / 2);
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
