import { DebugSettings } from "@src/config/game.js";
import { platformSprites } from "@src/config/platforms.js";
import { ImageName } from "@src/enums.js";
import { matter, world } from "@src/services/physics.js";
import GameObject from "../GameObject.js";

const { Body, Composite, Constraint } = matter;

const PLAY_ANCHOR_STIFFNESS = 0.025;
const PLAY_ANCHOR_DAMPING = 0.55;

/**
 * Base class for every platform players stand on. Subclasses build the Matter
 * body for their shape. Map platforms are tethered to their starting positions.
 *
 * @see README Types Table: Platform shares mass, centre of gravity, sprite, and theme.
 */
export default class Platform extends GameObject {
	/** Which art set to draw this platform with. */
	theme = "default";

	placeholderColour = "#4f7a3a";

	/**
	 * The paint players have left on this platform, in the platform's own
	 * frame: its centre is the canvas centre, unrotated. Made on the first
	 * splat, so a clean platform costs nothing.
	 *
	 * @type {HTMLCanvasElement | undefined}
	 */
	paintCanvas;

	/** How far the paint canvas reaches either side of its centre, in pixels. */
	paintReach = { x: 0, y: 0 };

	/**
	 * The platform's sizeScale when the paint canvas was made. The canvas
	 * keeps that size, and is drawn scaled by how much the platform has grown
	 * or shrunk since, so the paint stays where it was put on the platform.
	 */
	paintSizeScale = 1;

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The platform's body.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, body, definition) {
		super(game, body);
		this.definition = definition;
		this.sprite = definition.image
			? game.images.get(definition.image)
			: undefined;
	}

	anchorToMap() {
		const { body, definition } = this;
		Body.setStatic(body, false);
		// Keep the platform's map angle while allowing impacts to shift its centre.
		Body.setInertia(body, Infinity);
		this.anchor = Constraint.create({
			bodyA: body,
			pointA: { x: 0, y: 0 },
			pointB: { x: definition.x, y: definition.y },
			length: 0,
			stiffness: 0.004,
			damping: 0.2,
		});
		Composite.add(world, this.anchor);
	}

	/** Firms up the same tether once the platform has swept into place. */
	settleAnchorForPlay() {
		// The position has been snapped to the anchor, so discard the sweep's
		// cached correction before the next physics step.
		Object.assign(this.body.constraintImpulse, { x: 0, y: 0, angle: 0 });
		this.anchor.stiffness = PLAY_ANCHOR_STIFFNESS;
		this.anchor.damping = PLAY_ANCHOR_DAMPING;
	}

	/** Cancels the gravity Matter adds after the beforeUpdate event. */
	cancelGravity() {
		const { body } = this;
		const { x, y, scale } = world.gravity;
		body.force.x -= body.mass * scale * x;
		body.force.y -= body.mass * scale * y;
	}

	removeBody() {
		if (this.anchor) {
			Composite.remove(world, this.anchor);
		}
		super.removeBody();
	}

	/**
	 * Paints a blob of slime onto the platform, centred on a point in the
	 * arena, at a random turn so the blobs don't all look the same.
	 *
	 * @param {Point} point Where the blob's centre lands, in the arena.
	 * @param {number} radius Half the blob image's width, in pixels.
	 * @returns {void}
	 */
	addPaint(point, radius) {
		this.stampPaint(
			ImageName.SlimeTrail,
			point,
			radius * 2,
			radius * 2,
			Math.random() * Math.PI * 2,
		);
	}

	/**
	 * Presses an image onto the platform like paint, centred on a point in the
	 * arena. It sticks where it lands and moves and resizes with the platform. Whatever
	 * part is off the platform is never drawn: renderPaint() clips to the body.
	 *
	 * @param {string} imageName An ImageName.
	 * @param {Point} point Where the image's centre lands, in the arena.
	 * @param {number} width Drawn width, in pixels.
	 * @param {number} height Drawn height, in pixels.
	 * @param {number} angle The image's turn in the arena, in radians.
	 * @param {number} [alpha] How opaque the paint is, from 0 to 1.
	 * @returns {void}
	 */
	stampPaint(imageName, point, width, height, angle, alpha = 1) {
		const image = this.game.images.get(imageName);
		const canvas = this.getPaintCanvas();
		const paint = canvas.getContext("2d");

		if (!image?.image.naturalWidth || !paint) {
			return;
		}

		// Into the platform's frame: undo its position, its rotation, then
		// any resize since the canvas was made.
		const { position, angle: platformAngle } = this.body;
		const scale = this.getPaintScale();
		const dx = (point.x - position.x) / scale;
		const dy = (point.y - position.y) / scale;
		const cos = Math.cos(-platformAngle);
		const sin = Math.sin(-platformAngle);
		const canvasWidth = width / scale;
		const canvasHeight = height / scale;

		paint.save();
		paint.globalAlpha = alpha;
		paint.translate(
			this.paintReach.x + dx * cos - dy * sin,
			this.paintReach.y + dx * sin + dy * cos,
		);
		paint.rotate(angle - platformAngle);
		image.render(
			paint,
			-canvasWidth / 2,
			-canvasHeight / 2,
			canvasWidth,
			canvasHeight,
		);
		paint.restore();
	}

	/**
	 * @returns {HTMLCanvasElement} The paint canvas, the size of the body as if it weren't rotated.
	 */
	getPaintCanvas() {
		if (this.paintCanvas) {
			return this.paintCanvas;
		}

		const { width, height } = this.getBodySize();
		this.paintReach = { x: Math.ceil(width / 2), y: Math.ceil(height / 2) };
		this.paintSizeScale = this.sizeScale;
		this.paintCanvas = document.createElement("canvas");
		this.paintCanvas.width = this.paintReach.x * 2;
		this.paintCanvas.height = this.paintReach.y * 2;

		return this.paintCanvas;
	}

	/**
	 * @returns {number} How much bigger the platform is now than when the paint canvas was made.
	 */
	getPaintScale() {
		return this.sizeScale / this.paintSizeScale;
	}

	/** @param {CanvasRenderingContext2D} context */
	render(context) {
		const { body, sprite: sprite } = this;
		if (!sprite?.image.naturalWidth) {
			super.render(context);
			this.renderPaint(context);
			return;
		}

		const { width, height } = this.getBodySize();
		context.save();
		context.translate(body.position.x, body.position.y);
		context.rotate(body.angle);

		const art = platformSprites[this.definition.image ?? ""];
		if (art) {
			// Fit the art's outline, not the whole image, to the body, so the
			// transparent margin hangs outside it and the edges line up.
			const scaleX = width / art.outline.width;
			const scaleY = height / art.outline.height;
			sprite.render(
				context,
				-(art.outline.x + art.outline.width / 2) * scaleX,
				-(art.outline.y + art.outline.height / 2) * scaleY,
				art.imageWidth * scaleX,
				art.imageHeight * scaleY,
			);
		} else {
			sprite.render(context, -width / 2, -height / 2, width, height);
		}

		context.restore();

		this.renderPaint(context);

		if (DebugSettings.isEnabled) {
			this.renderDebug(context);
		}
	}

	/**
	 * Draws the paint on top of the platform, clipped to the body's outline
	 * so it looks stuck on rather than hanging over the edge, and scaled with
	 * the platform when the Shrink + Grow Ray has resized it.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderPaint(context) {
		if (!this.paintCanvas) {
			return;
		}

		const { position, angle } = this.body;

		context.save();
		this.traceBody(context);
		context.clip();
		context.translate(position.x, position.y);
		context.rotate(angle);
		const scale = this.getPaintScale();
		context.scale(scale, scale);
		context.drawImage(
			this.paintCanvas,
			-this.paintReach.x,
			-this.paintReach.y,
		);
		context.restore();
	}
}
