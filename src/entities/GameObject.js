import { CANVAS_WIDTH, DebugSettings, WATER_LEVEL } from "@src/config/game.js";
import { loadSprites } from "@src/frames.js";
import { matter, world } from "@src/services/physics.js";

const { Body, Composite } = matter;

/**
 * Base class for everything in the arena. It adapts a Matter body for the
 * game: Matter owns where the body is, and the object owns how it looks and
 * what it means. Each points at the other, so a collision between bodies can
 * find the objects involved.
 */
export default class GameObject {
	/** @type {readonly AnchoredFrame[]} */
	frames = [];

	/** @type {GameSprite[]} */
	sprites = [];

	currentFrame = 0;

	renderScale = 1;

	/** What renderPlaceholder() fills the body with until the object has art. */
	placeholderColour = "#8a8a8a";

	isDead = false;

	/** Set once this object is finished with, so its owner can drop it. */
	shouldCleanUp = false;

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The Matter body this object wraps.
	 */
	constructor(game, body) {
		this.game = game;
		this.body = body;
		this.body.entity = this;

		Composite.add(world, body);
	}

	/**
	 * @param {string} imageName Image the frames are cut from.
	 * @param {readonly AnchoredFrame[]} frames Frames this object can show.
	 * @returns {void}
	 */
	loadFrames(imageName, frames) {
		this.frames = frames;
		this.sprites = loadSprites(this.game.images.get(imageName), frames);
	}

	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.renderFrame(context);
	}

	/**
	 * Draws the current frame at the body's position and angle, or the body's
	 * outline until the object has art.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderFrame(context) {
		const frame = this.frames[this.currentFrame];

		if (frame) {
			context.save();
			context.translate(this.body.position.x, this.body.position.y);
			context.rotate(this.body.angle);
			context.scale(this.renderScale, this.renderScale);
			this.sprites[this.currentFrame].render(
				context,
				frame.offset.x,
				frame.offset.y,
			);
			context.restore();
		} else {
			this.renderPlaceholder(context);
		}

		if (DebugSettings.isEnabled) {
			this.renderDebug(context);
		}
	}

	/**
	 * Fills the body's shape, for objects that don't have art yet.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderPlaceholder(context) {
		this.traceBody(context);
		context.fillStyle = this.placeholderColour;
		context.fill();
	}

	/**
	 * Outlines the body from Matter's own vertices, whatever its shape.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderDebug(context) {
		this.traceBody(context);
		context.lineWidth = 2;
		context.strokeStyle = "blue";
		context.stroke();
	}

	/**
	 * Starts a path around the body's vertices.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	traceBody(context) {
		context.beginPath();
		this.body.vertices.forEach(({ x, y }) => {
			context.lineTo(x, y);
		});
		context.closePath();
	}

	/**
	 * @param {Point} force Force to apply at the body's centre.
	 * @returns {void}
	 */
	push(force) {
		Body.applyForce(this.body, this.body.position, force);
	}

	/**
	 * Hears about everything this object starts touching. Most don't care.
	 *
	 * @param {GameObject} _other The object this one touched.
	 * @param {MatterPair} _pair Matter's details of the collision.
	 * @returns {void}
	 */
	onCollide(_other, _pair) {}

	/**
	 * @returns {void}
	 */
	die() {
		this.isDead = true;
		this.removeBody();
	}

	/**
	 * Takes the body out of the world and marks this object for clean-up.
	 *
	 * @returns {void}
	 */
	removeBody() {
		Composite.remove(world, this.body);
		this.shouldCleanUp = true;
	}

	/**
	 * @returns {boolean} Whether the object has sunk into the water or left either side of the arena.
	 */
	didFallOutOfBounds() {
		const { min, max } = this.body.bounds;

		return min.y > WATER_LEVEL || max.x < 0 || min.x > CANVAS_WIDTH;
	}
}
