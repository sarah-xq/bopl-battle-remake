import { ArenaView, DebugSettings, WATER_LEVEL } from "@src/config/game.js";
import { loadSprites } from "@src/frames.js";
import { matter, world } from "@src/services/physics.js";

const { Body, Composite } = matter;

/** The smallest and largest size tiers the Shrink + Grow Ray can reach. */
export const MIN_SIZE_TIER = -2;
export const MAX_SIZE_TIER = 2;

// How much bigger each tier up is than the one below it. Two tiers down is
// about half size; two tiers up is about double.
const SCALE_PER_TIER = 1.4;

// Seconds a resize takes. It overshoots a little, so it reads as a pop.
const RESIZE_TIME = 0.3;
const RESIZE_OVERSHOOT = 1.2;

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

	facingRight = true;

	/**
	 * How wide the body is in the art, in Unity units. Subclasses with art set
	 * it; 0 draws the art at its own pixel size.
	 */
	artBodyUnits = 0;

	/** Art pixels per Unity unit in the loaded sheet. */
	pixelsPerUnit = 0;

	/** What renderPlaceholder() fills the body with until the object has art. */
	placeholderColour = "#8a8a8a";

	isDead = false;

	/** Set once this object is finished with, so its owner can drop it. */
	shouldCleanUp = false;

	/**
	 * Size tier for the Shrink + Grow Ray: 0 is the size it spawned at, below
	 * is shrunk, above is grown, between MIN_SIZE_TIER and MAX_SIZE_TIER.
	 */
	sizeTier = 0;

	/** How big the body is now, next to the size it spawned at. */
	sizeScale = 1;

	/** The resize in progress: from and to this scale, and how far along. */
	resize = { from: 1, to: 1, elapsed: RESIZE_TIME };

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
	 * Makes a sheet's frames the ones this object shows.
	 *
	 * @param {SpriteSheet} sheet A sheet from config/sprites.js.
	 * @returns {void}
	 */
	loadSheet(sheet) {
		this.frames = sheet.frames;
		this.sprites = loadSprites(this.game.images.get(sheet.image), sheet.frames);
		this.pixelsPerUnit = sheet.pixelsPerUnit;
	}

	/**
	 * How much to scale the art so its body matches the Matter body. The art
	 * body is artBodyUnits * pixelsPerUnit pixels wide, so sheets drawn at
	 * different resolutions come out the same size, and the art follows the
	 * body when Body.scale() resizes it.
	 *
	 * @returns {number} Scale factor for the loaded sheet.
	 */
	get renderScale() {
		if (!this.artBodyUnits || !this.pixelsPerUnit) {
			return 1;
		}

		return this.getBodySize().width / (this.artBodyUnits * this.pixelsPerUnit);
	}

	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {}

	/**
	 * Moves this object up or down size tiers, within the limits. The body
	 * grows or shrinks to match over the next few frames (see updateSize()).
	 *
	 * @param {number} change How many tiers to move: positive grows, negative shrinks.
	 * @returns {boolean} Whether the tier changed; false when it's already at the limit.
	 */
	changeSizeTier(change) {
		const tier = Math.min(
			MAX_SIZE_TIER,
			Math.max(MIN_SIZE_TIER, this.sizeTier + change),
		);

		if (tier === this.sizeTier) {
			return false;
		}

		this.sizeTier = tier;
		this.resize = {
			from: this.sizeScale,
			to: SCALE_PER_TIER ** tier,
			elapsed: 0,
		};

		return true;
	}

	/**
	 * Plays any resize in progress. Arena calls this for every object, since
	 * most subclasses replace update() without calling it.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	updateSize(dt) {
		const { resize } = this;

		if (resize.elapsed >= RESIZE_TIME || this.isDead) {
			return;
		}

		resize.elapsed = Math.min(RESIZE_TIME, resize.elapsed + dt);
		const t = resize.elapsed / RESIZE_TIME;
		const scale = resize.from + (resize.to - resize.from) * easeOutBack(t);

		this.scaleBody(scale / this.sizeScale);
		this.sizeScale = scale;
	}

	/**
	 * Resizes the body around its centre. Matter works the mass and inertia
	 * out again from the new size; a body that couldn't turn before still
	 * can't. Art drawn from the body's size follows on its own.
	 *
	 * @param {number} ratio New size over current size.
	 * @returns {void}
	 */
	scaleBody(ratio) {
		const { body } = this;
		const couldNotTurn = body.inertia === Number.POSITIVE_INFINITY;

		Body.scale(body, ratio, ratio);

		if (couldNotTurn && !body.isStatic) {
			Body.setInertia(body, Number.POSITIVE_INFINITY);
		}

		this.onBodyScaled(ratio);
	}

	/**
	 * For subclasses that keep their own measurements of the body.
	 *
	 * @param {number} _ratio New size over the size before.
	 * @returns {void}
	 */
	onBodyScaled(_ratio) {}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.renderFrame(context);
	}

	/**
	 * Draws the current frame at the body's position, or the body's
	 * outline until the object has art.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} [angle] Sprite rotation in radians.
	 * @param {boolean} [facingRight] Whether to draw the sprite without mirroring.
	 * @returns {void}
	 */
	renderFrame(
		context,
		angle = this.body.angle,
		facingRight = this.facingRight,
	) {
		const frame = this.frames[this.currentFrame];

		if (frame) {
			context.save();
			context.translate(this.body.position.x, this.body.position.y);
			context.rotate(angle);
			const flip = facingRight ? 1 : -1;
			context.scale(this.renderScale * flip, this.renderScale);
			this.sprites[this.currentFrame].render(
				context,
				frame.offset.x,
				frame.offset.y,
				1,
				this.spriteSource(this.sprites[this.currentFrame]),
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
	 * @param {GameSprite} sprite The frame being rendered.
	 * @returns {CanvasImageSource}
	 */
	spriteSource(sprite) {
		return sprite.graphic.image;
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
		this.body.vertices.forEach(
			/** Add each body vertex to the debug outline. */ ({ x, y }) => {
				context.lineTo(x, y);
			},
		);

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
	 * @returns {boolean} Whether the object's centre has gone below the water's surface.
	 */
	isInWater() {
		return this.body.position.y > WATER_LEVEL;
	}

	/**
	 * @returns {boolean} Whether the object has sunk into the water or left either side of the arena.
	 */
	didFallOutOfBounds() {
		const { min, max } = this.body.bounds;

		return (
			min.y > WATER_LEVEL || max.x < ArenaView.left || min.x > ArenaView.right
		);
	}

	/**
	 * The body's width and height as if it weren't rotated. Bounds would grow
	 * as the body turns, so this measures the vertices with the angle undone.
	 *
	 * @returns {{ width: number, height: number }} Size in pixels.
	 */
	getBodySize() {
		const { body } = this;

		if (body.circleRadius) {
			const diameter = body.circleRadius * 2;
			return { width: diameter, height: diameter };
		}

		const cos = Math.cos(-body.angle);
		const sin = Math.sin(-body.angle);
		let minX = Infinity;
		let maxX = -Infinity;
		let minY = Infinity;
		let maxY = -Infinity;

		body.vertices.forEach(
			/** Expand the local bounds to include this rotated vertex. */ ({
				x,
				y,
			}) => {
				const dx = x - body.position.x;
				const dy = y - body.position.y;
				const localX = dx * cos - dy * sin;
				const localY = dx * sin + dy * cos;
				minX = Math.min(minX, localX);
				maxX = Math.max(maxX, localX);
				minY = Math.min(minY, localY);
				maxY = Math.max(maxY, localY);
			},
		);

		return { width: maxX - minX, height: maxY - minY };
	}
}

/**
 * Eases out past the end and settles back, for a springy resize.
 *
 * @param {number} t Progress from 0 to 1.
 * @returns {number} Eased progress, ending at 1.
 * @see https://easings.net/#easeOutBack
 */
function easeOutBack(t) {
	const k = RESIZE_OVERSHOOT;
	return 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;
}
