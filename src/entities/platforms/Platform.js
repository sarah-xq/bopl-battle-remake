import { DebugSettings } from "@src/config/game.js";
import { platformSprites } from "@src/config/platforms.js";
import { ImageName } from "@src/enums.js";
import { matter, world } from "@src/services/physics.js";
import { recolourPlayerImage } from "@src/services/playerColour.js";
import GameObject from "../GameObject.js";

const { Body, Composite, Constraint } = matter;

const PLAY_ANCHOR_STIFFNESS = 0.025;
const PLAY_ANCHOR_DAMPING = 0.55;
const TRACK_COLOUR = "#000000";
const TRACK_ALPHA = 0.65;

/**
 * Base class for every platform players stand on. Subclasses build the Matter
 * body for their shape. Map platforms are tethered to their starting positions.
 *
 * @see README Types Table: Platform shares mass, centre of gravity, sprite, and theme.
 */
export default class Platform extends GameObject {
	scale = 1;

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

	/**
	 * Black beam tracks, kept on their own layer so overlapping strokes do not
	 * build up darker spots when drawn transparently over the paint.
	 *
	 * @type {HTMLCanvasElement | undefined}
	 */
	trackCanvas;

	/** How far the paint canvas reaches either side of its centre, in pixels. */
	paintReach = { x: 0, y: 0 };

	/** Where the platform's tether holds it, in arena pixels. */
	restPosition = { x: 0, y: 0 };

	/**
	 * Last paint-canvas point each track maker left, so its next point joins
	 * onto the same track.
	 *
	 * @type {WeakMap<object, Point>}
	 */
	trackPoints = new WeakMap();

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The platform's body.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, body, definition) {
		super(game, body);
		this.definition = definition;
		this.restPosition = { x: definition.x, y: definition.y };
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
	 * Resizes the body around its centre while preserving rotation locks.
	 * @param {number} scale Size relative to the original platform.
	 */
	resizeTo(scale) {
		const ratio = scale / this.scale;
		const rotationLocked = this.body.inertia === Infinity;
		Body.scale(this.body, ratio, ratio);
		if (rotationLocked) {
			Body.setInertia(this.body, Infinity);
		}
		this.scale = scale;
	}

	/**
	 * Keeps scale in step when the Shrink + Grow Ray resizes the body, so the
	 * paint, the corners and Rock Throw all see the platform's real size.
	 *
	 * @param {number} ratio New size over the size before.
	 * @returns {void}
	 */
	onBodyScaled(ratio) {
		this.scale *= ratio;
	}

	/**
	 * Paints a blob of slime onto the platform, centred on a point in the
	 * arena, at a random turn so the blobs don't all look the same.
	 *
	 * @param {Point} point Where the blob's centre lands, in the arena.
	 * @param {number} radius Half the blob image's width, in pixels.
	 * @param {string} colour Player's paint colour.
	 * @returns {void}
	 */
	addPaint(point, radius, colour) {
		this.stampPaint(
			ImageName.SlimeTrail,
			point,
			radius * 2,
			radius * 2,
			Math.random() * Math.PI * 2,
			1,
			colour,
		);
	}

	/**
	 * Presses an image onto the platform like paint, centred on a point in the
	 * arena. It sticks where it lands and moves with the platform. Whatever
	 * part is off the platform is never drawn: renderPaint() clips to the body.
	 *
	 * @param {string} imageName An ImageName.
	 * @param {Point} point Where the image's centre lands, in the arena.
	 * @param {number} width Drawn width, in pixels.
	 * @param {number} height Drawn height, in pixels.
	 * @param {number} angle The image's turn in the arena, in radians.
	 * @param {number} [alpha] How opaque the paint is, from 0 to 1.
	 * @param {string} [colour] Player's paint colour.
	 * @returns {void}
	 */
	stampPaint(imageName, point, width, height, angle, alpha = 1, colour) {
		const image = this.game.images.get(imageName);
		const canvas = this.getPaintCanvas();
		const paint = canvas.getContext("2d");

		if (!image?.image.naturalWidth || !paint) {
			return;
		}

		const canvasPoint = this.toPaintPoint(point);

		paint.save();
		paint.globalAlpha = alpha;
		paint.translate(canvasPoint.x, canvasPoint.y);
		paint.scale(1 / this.scale, 1 / this.scale);
		paint.rotate(angle - this.body.angle);
		const source = colour
			? recolourPlayerImage(image.image, colour)
			: image.image;
		paint.drawImage(source, -width / 2, -height / 2, width, height);
		paint.restore();
	}

	/**
	 * Leaves a straight, even black track from where this source last touched
	 * the platform to its new contact point. The line has one constant width,
	 * so it does not swell or thin out like the walking slime trail.
	 *
	 * @param {object} source The beam that owns the track.
	 * @param {Point} point The new contact point, in the arena.
	 * @param {number} thickness Track width in pixels.
	 * @returns {void}
	 */
	paintTrack(source, point, thickness) {
		const canvas = this.getTrackCanvas();
		const paint = canvas.getContext("2d");

		if (!paint) {
			return;
		}

		const local = this.toPaintPoint(point);
		const canvasThickness = thickness / this.scale;
		const last = this.trackPoints.get(source);

		if (last && Math.hypot(local.x - last.x, local.y - last.y) < 0.01) {
			return;
		}

		paint.save();
		paint.strokeStyle = TRACK_COLOUR;
		paint.fillStyle = TRACK_COLOUR;
		paint.lineWidth = canvasThickness;
		paint.lineCap = "round";
		paint.lineJoin = "round";

		if (last) {
			paint.beginPath();
			paint.moveTo(last.x, last.y);
			paint.lineTo(local.x, local.y);
			paint.stroke();
		} else {
			paint.beginPath();
			paint.arc(local.x, local.y, canvasThickness / 2, 0, Math.PI * 2);
			paint.fill();
		}

		paint.restore();
		this.trackPoints.set(source, local);
	}

	/**
	 * Stops a track at the current point, so a later contact starts a new mark
	 * instead of drawing a line back to the old one.
	 *
	 * @param {object} source The beam that owns the track.
	 * @returns {void}
	 */
	endTrack(source) {
		this.trackPoints.delete(source);
	}

	/**
	 * Converts an arena point into paint-canvas coordinates: undo the platform's
	 * position, then its rotation, divide by its scale, then move to the canvas
	 * centre.
	 *
	 * @param {Point} point A point in the arena.
	 * @returns {Point} The same point on the paint canvas.
	 */
	toPaintPoint(point) {
		const { position, angle } = this.body;
		const dx = point.x - position.x;
		const dy = point.y - position.y;
		const cos = Math.cos(-angle);
		const sin = Math.sin(-angle);

		return {
			x: this.paintReach.x + (dx * cos - dy * sin) / this.scale,
			y: this.paintReach.y + (dx * sin + dy * cos) / this.scale,
		};
	}

	/**
	 * @returns {HTMLCanvasElement} The paint canvas, the size of the body as if it weren't rotated.
	 */
	getPaintCanvas() {
		if (this.paintCanvas) {
			return this.paintCanvas;
		}

		const { width, height } = this.getBodySize();
		this.paintReach = {
			x: Math.ceil(width / (2 * this.scale)),
			y: Math.ceil(height / (2 * this.scale)),
		};
		this.paintCanvas = document.createElement("canvas");
		this.paintCanvas.width = this.paintReach.x * 2;
		this.paintCanvas.height = this.paintReach.y * 2;

		return this.paintCanvas;
	}

	/**
	 * @returns {HTMLCanvasElement} The track canvas, matching the paint canvas.
	 */
	getTrackCanvas() {
		if (this.trackCanvas) {
			return this.trackCanvas;
		}

		this.getPaintCanvas();
		this.trackCanvas = document.createElement("canvas");
		this.trackCanvas.width = this.paintReach.x * 2;
		this.trackCanvas.height = this.paintReach.y * 2;

		return this.trackCanvas;
	}

	/** @param {CanvasRenderingContext2D} context */
	render(context) {
		const { body, sprite } = this;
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
	 * so it looks stuck on rather than hanging over the edge.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderPaint(context) {
		if (!this.paintCanvas && !this.trackCanvas) {
			return;
		}

		const { position, angle } = this.body;

		context.save();
		this.traceBody(context);
		context.clip();
		context.translate(position.x, position.y);
		context.rotate(angle);
		context.scale(this.scale, this.scale);
		if (this.paintCanvas) {
			context.drawImage(
				this.paintCanvas,
				-this.paintReach.x,
				-this.paintReach.y,
			);
		}
		if (this.trackCanvas) {
			context.globalAlpha = TRACK_ALPHA;
			context.drawImage(
				this.trackCanvas,
				-this.paintReach.x,
				-this.paintReach.y,
			);
		}
		context.restore();
	}
}
