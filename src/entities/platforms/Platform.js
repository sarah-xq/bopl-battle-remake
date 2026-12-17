import { DebugSettings } from "@src/config/game.js";
import { platformSprites } from "@src/config/platforms.js";
import { GRASS_FRAMES } from "@src/config/sprites.js";
import { ImageName } from "@src/enums.js";
import { matter, world } from "@src/services/physics.js";
import { recolourPlayerImage } from "@src/services/playerColour.js";
import GameObject from "../GameObject.js";

const { Body, Composite, Constraint } = matter;

// The gel layer walking colours in: a smooth band hugging the whole edge,
// its inner side a gentle curve, as in Bopl. Its thickness swells and thins
// slowly along the edge, between GEL_MIN_DEPTH and GEL_MAX_DEPTH pixels,
// following two waves whose lengths, in pixels of edge, don't divide evenly,
// so it doesn't visibly repeat. Sizes are at the platform's original size;
// the layer grows and shrinks with the platform.
const GEL_MIN_DEPTH = 8;
const GEL_MAX_DEPTH = 15;
const GEL_WAVES = [
	{ length: 260, weight: 0.65 },
	{ length: 110, weight: 0.35 },
];
// Pixels of edge between the points that trace the band's inner side.
const GEL_SAMPLE = 3;

// Every platform's outline, the same whatever its art: the art's own black
// line is cut off, since each image's is a different thickness once scaled.
const OUTLINE_WIDTH = 1.25;
const OUTLINE_COLOUR = "#16161c";

// Seconds resizeTo() takes to reach the new size: quick, but smooth rather
// than a jump.
const RESIZE_TWEEN_TIME = 0.2;

const PLAY_ANCHOR_STIFFNESS = 0.025;
const PLAY_ANCHOR_DAMPING = 0.55;
const TRACK_COLOUR = "#000000";
const TRACK_ALPHA = 0.65;

// Grass tufts on grass platforms: how wide each tuft is, how fast it sways,
// how deep its base sits behind the platform edge, and the green that matches
// the grass platform art (#90f008).
const GRASS_TUFT_WIDTH = 90;
const GRASS_TUFT_FPS = 8;
const GRASS_TUFT_DEPTH = 10;
const GRASS_TUFT_COLOUR = { r: 144, g: 240, b: 8 };
// AnimatedGrass.png's main fill is pure green with a green channel of 240.
const GRASS_SOURCE_BRIGHTNESS = 240;
// Radians from the top of a round platform to its tuft: upper right, as in
// the reference grass circle.
const GRASS_CIRCLE_ANGLE = -Math.PI / 4;

/** Tinted copies of AnimatedGrass.png frames, keyed by the loaded image. */
/** @type {WeakMap<HTMLImageElement, HTMLCanvasElement[]>} */
const tintedGrassFrames = new WeakMap();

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

	/** Seconds since the platform appeared, for its swaying grass. */
	grassTime = 0;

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
	 * The gel layer: where walking slime can show, laid out once along the
	 * edge in the paint canvas's frame. Walking only colours it in, so going
	 * over the same spot twice adds nothing. Made on the first step.
	 *
	 * @type {HTMLCanvasElement | undefined}
	 */
	gelCanvas;

	/**
	 * Scratch space the size of the paint canvas, for cutting a step's
	 * colour out of the gel layer before it goes onto the paint.
	 *
	 * @type {HTMLCanvasElement | undefined}
	 */
	revealCanvas;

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
		this.theme = platformSprites[definition.image ?? ""]?.theme ?? "default";
	}

	/**
	 * Advances the swaying grass on grass platforms.
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.theme === "grass") {
			this.grassTime += dt;
		}
	}

	/** Tethers the body to its map position while allowing impacts to move it. */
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

	/**
	 * Whether the platform moves freely, like a thrown boulder, rather than
	 * being tethered to the map. Players stuck to it ride along with it.
	 *
	 * @returns {boolean}
	 */
	get isLoose() {
		return !this.anchor;
	}

	/**
	 * How fast something stuck to this platform at a point is carried, spin
	 * included: a point on a rolling boulder sweeps round with it. A
	 * tethered map platform can be pushed under a player without dragging
	 * them along, so it carries nothing.
	 *
	 * @param {Point} point A point on or just outside the platform, in the arena.
	 * @returns {Point} Velocity in pixels per physics step.
	 */
	getCarryVelocity(point) {
		if (!this.isLoose) {
			return { x: 0, y: 0 };
		}

		const { position, velocity, angularVelocity } = this.body;

		return {
			x: velocity.x - angularVelocity * (point.y - position.y),
			y: velocity.y + angularVelocity * (point.x - position.x),
		};
	}

	/** Cancels the gravity Matter adds after the beforeUpdate event. */
	cancelGravity() {
		const { body } = this;
		const { x, y, scale } = world.gravity;
		body.force.x -= body.mass * scale * x;
		body.force.y -= body.mass * scale * y;
	}

	/** Removes the platform and its anchor from the physics world. */
	removeBody() {
		if (this.anchor) {
			Composite.remove(world, this.anchor);
		}
		super.removeBody();
	}

	/**
	 * A resize from resizeTo() playing out: the whole change as a ratio, how
	 * much of it is done, and how long it's been going.
	 *
	 * @type {{ ratio: number, applied: number, elapsed: number } | null}
	 */
	scaleTween = null;

	/**
	 * Grows or shrinks the platform to a new size over RESIZE_TWEEN_TIME,
	 * around its centre, keeping rotation locks.
	 *
	 * @param {number} scale Size relative to the original platform.
	 * @returns {void}
	 */
	resizeTo(scale) {
		// Pick up from wherever a resize already under way has got to.
		this.scaleTween = { ratio: scale / this.scale, applied: 1, elapsed: 0 };
	}

	/**
	 * Plays the Shrink + Grow Ray's resize, then any resize from resizeTo().
	 * The tween works in ratios, so the two can run at once.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	updateSize(dt) {
		super.updateSize(dt);

		const tween = this.scaleTween;
		if (!tween) {
			return;
		}

		tween.elapsed = Math.min(RESIZE_TWEEN_TIME, tween.elapsed + dt);
		const t = tween.elapsed / RESIZE_TWEEN_TIME;
		// Eases out: fast at first, settling into the new size.
		const eased = 1 - (1 - t) ** 3;
		const target = 1 + (tween.ratio - 1) * eased;
		const step = target / tween.applied;

		const rotationLocked = this.body.inertia === Infinity;
		Body.scale(this.body, step, step);
		if (rotationLocked) {
			Body.setInertia(this.body, Infinity);
		}
		this.scale *= step;
		tween.applied = target;

		if (t >= 1) {
			this.scaleTween = null;
		}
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
	 * Colours in the gel layer around a point on the edge, in the walking
	 * player's colour. The layer's shape is set, so this only ever shows
	 * what's already there: walking the same stretch again changes nothing,
	 * and another player walking over it repaints it in their colour.
	 *
	 * @param {Point} point Where the player touches the edge, in the arena.
	 * @param {number} radius How far either side of the point to colour, in pixels.
	 * @param {string} colour Player's six-digit hex colour.
	 * @returns {void}
	 */
	revealGel(point, radius, colour) {
		const paintCanvas = this.getPaintCanvas();
		const gelCanvas = this.getGelCanvas();
		const paint = paintCanvas.getContext("2d");
		this.revealCanvas ??= makeCanvasLike(paintCanvas);
		const reveal = this.revealCanvas.getContext("2d");

		if (!gelCanvas || !paint || !reveal) {
			return;
		}

		const centre = this.toPaintCanvas(point);
		const reach = radius / this.scale;
		// Only the square round the step is touched.
		const left = Math.max(0, Math.floor(centre.x - reach));
		const top = Math.max(0, Math.floor(centre.y - reach));
		const width =
			Math.min(paintCanvas.width, Math.ceil(centre.x + reach)) - left;
		const height =
			Math.min(paintCanvas.height, Math.ceil(centre.y + reach)) - top;

		if (width <= 0 || height <= 0) {
			return;
		}

		// The step's circle in the player's colour, cut down to the gel.
		reveal.clearRect(left, top, width, height);
		reveal.globalCompositeOperation = "source-over";
		reveal.fillStyle = colour;
		reveal.beginPath();
		reveal.arc(centre.x, centre.y, reach, 0, Math.PI * 2);
		reveal.fill();
		reveal.globalCompositeOperation = "destination-in";
		reveal.drawImage(
			gelCanvas,
			left,
			top,
			width,
			height,
			left,
			top,
			width,
			height,
		);
		reveal.globalCompositeOperation = "source-over";

		paint.drawImage(
			this.revealCanvas,
			left,
			top,
			width,
			height,
			left,
			top,
			width,
			height,
		);
	}

	/**
	 * Lays the gel layer out the first time it's needed: everything between
	 * the edge and a line traced a little way inside it. Platforms are
	 * convex, so "inside" is always towards the centre.
	 *
	 * @returns {HTMLCanvasElement | undefined} The layer.
	 */
	getGelCanvas() {
		if (this.gelCanvas) {
			return this.gelCanvas;
		}

		const paintCanvas = this.getPaintCanvas();
		const canvas = makeCanvasLike(paintCanvas);
		const gel = canvas.getContext("2d");

		if (!gel) {
			return undefined;
		}

		const outline = this.body.vertices.map(
			/** Convert one body vertex to local coordinates. */ (vertex) =>
				this.toPaintCanvas(vertex),
		);
		const centre = this.paintReach;
		// Each platform's waves start somewhere different.
		const phases = GEL_WAVES.map(
			/** Choose a random starting phase for this gel wave. */ () =>
				Math.random() * Math.PI * 2,
		);
		/** @type {Point[]} */
		const inner = [];
		// How far round the edge this side starts, for the waves.
		let travelled = 0;

		outline.forEach(
			/** Sample the gel depth along one perimeter edge. */ (start, index) => {
				const end = outline[(index + 1) % outline.length];
				const dx = end.x - start.x;
				const dy = end.y - start.y;
				const length = Math.hypot(dx, dy);

				if (length === 0) {
					return;
				}

				// Square to this side, turned to face the centre.
				let normal = { x: -dy / length, y: dx / length };
				const midX = (start.x + end.x) / 2;
				const midY = (start.y + end.y) / 2;
				if (normal.x * (centre.x - midX) + normal.y * (centre.y - midY) < 0) {
					normal = { x: -normal.x, y: -normal.y };
				}

				for (let along = 0; along < length; along += GEL_SAMPLE) {
					const t = along / length;
					const depth = getGelDepth(travelled + along, phases);
					inner.push({
						x: start.x + dx * t + normal.x * depth,
						y: start.y + dy * t + normal.y * depth,
					});
				}

				travelled += length;
			},
		);

		// The whole canvas, less the inside of the traced line, is the band.
		// The part past the edge never shows: renderPaint() clips to the body.
		gel.beginPath();
		gel.rect(0, 0, canvas.width, canvas.height);
		inner.forEach(
			/** Add the local vertex to the drawn path. */ ({ x, y }, index) => {
				if (index === 0) {
					gel.moveTo(x, y);
				} else {
					gel.lineTo(x, y);
				}
			},
		);
		gel.closePath();
		gel.fillStyle = "#ffffff";
		gel.fill("evenodd");

		this.gelCanvas = canvas;
		return canvas;
	}

	/**
	 * @param {Point} point A point in the arena.
	 * @returns {Point} Where it is on the paint canvas: from the platform's centre, its turn and any resize undone.
	 */
	toPaintCanvas(point) {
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

		// Grass grows behind the platform, so the platform hides its base.
		if (this.theme === "grass") {
			this.renderGrassTufts(context);
		}

		const { width, height } = this.getBodySize();
		context.save();
		context.translate(body.position.x, body.position.y);
		context.rotate(body.angle);

		const art = platformSprites[this.definition.image ?? ""];
		if (art) {
			// Fit the inside of the art's black line to the body, and cut off
			// everything past the body's edge: the line goes, and the body's
			// smooth shape is the edge instead of the image's pixels.
			const { outline, lineWidth } = art;
			const scaleX = width / (outline.width - lineWidth * 2);
			const scaleY = height / (outline.height - lineWidth * 2);
			this.traceShape(context, width, height);
			context.clip();
			context.globalAlpha = art.alpha ?? 1;
			sprite.render(
				context,
				-(outline.x + outline.width / 2) * scaleX,
				-(outline.y + outline.height / 2) * scaleY,
				art.imageWidth * scaleX,
				art.imageHeight * scaleY,
			);
		} else {
			sprite.render(context, -width / 2, -height / 2, width, height);
		}

		context.restore();

		this.renderPaint(context);

		if (art) {
			this.renderOutline(context, width, height);
		}

		if (DebugSettings.isEnabled) {
			this.renderDebug(context);
		}
	}

	/**
	 * Traces the platform's shape in its own frame: centred on (0, 0) and
	 * unrotated. Subclasses trace their real curves; this is the plain box.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} width Unrotated width, in pixels.
	 * @param {number} height Unrotated height, in pixels.
	 * @returns {void}
	 */
	traceShape(context, width, height) {
		context.beginPath();
		context.rect(-width / 2, -height / 2, width, height);
	}

	/**
	 * @returns {number} Corner radius in arena pixels; 0 on platforms without rounded corners.
	 */
	getCornerRadius() {
		return 0;
	}

	/**
	 * Draws one swaying grass tuft behind the platform's upward face: centered
	 * on the top edge of a rounded platform, or on the upper-right curve of a
	 * round one. The tuft sits in arena space so it keeps growing upward when
	 * the platform is turned.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderGrassTufts(context) {
		const image = this.game.images.get(ImageName.AnimatedGrass)?.image;

		if (!image?.naturalWidth) {
			return;
		}

		const width = GRASS_TUFT_WIDTH * this.scale;
		const { position, angle } = this.body;

		if (this.body.circleRadius) {
			const theta = GRASS_CIRCLE_ANGLE;
			const distance = Math.max(
				this.body.circleRadius - GRASS_TUFT_DEPTH * this.scale,
				0,
			);
			this.drawGrassTuft(
				context,
				image,
				position.x + Math.cos(theta) * distance,
				position.y + Math.sin(theta) * distance,
				theta + Math.PI / 2,
				width,
			);
			return;
		}

		const { width: bodyWidth, height: bodyHeight } = this.getBodySize();
		const corner = Math.min(
			this.getCornerRadius(),
			bodyWidth / 2,
			bodyHeight / 2,
		);
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		/** @type {{ ax: number, ay: number, bx: number, by: number, nx: number, ny: number }[]} */
		const sides = [
			{
				ax: -bodyWidth / 2 + corner,
				ay: -bodyHeight / 2,
				bx: bodyWidth / 2 - corner,
				by: -bodyHeight / 2,
				nx: 0,
				ny: -1,
			},
			{
				ax: bodyWidth / 2,
				ay: -bodyHeight / 2 + corner,
				bx: bodyWidth / 2,
				by: bodyHeight / 2 - corner,
				nx: 1,
				ny: 0,
			},
			{
				ax: -bodyWidth / 2 + corner,
				ay: bodyHeight / 2,
				bx: bodyWidth / 2 - corner,
				by: bodyHeight / 2,
				nx: 0,
				ny: 1,
			},
			{
				ax: -bodyWidth / 2,
				ay: -bodyHeight / 2 + corner,
				bx: -bodyWidth / 2,
				by: bodyHeight / 2 - corner,
				nx: -1,
				ny: 0,
			},
		];
		/** @type {{ ax: number, ay: number, bx: number, by: number, nx: number, ny: number } | undefined} */
		let topSide;
		let topMost = Infinity;

		for (const side of sides) {
			const worldNormalY = side.nx * sin + side.ny * cos;

			if (worldNormalY < topMost) {
				topMost = worldNormalY;
				topSide = side;
			}
		}

		if (!topSide) {
			return;
		}

		const ax = position.x + topSide.ax * cos - topSide.ay * sin;
		const ay = position.y + topSide.ax * sin + topSide.ay * cos;
		const bx = position.x + topSide.bx * cos - topSide.by * sin;
		const by = position.y + topSide.bx * sin + topSide.by * cos;
		const nx = topSide.nx * cos - topSide.ny * sin;
		const ny = topSide.nx * sin + topSide.ny * cos;
		const rotation = Math.atan2(nx, -ny);
		const depth = GRASS_TUFT_DEPTH * this.scale;

		this.drawGrassTuft(
			context,
			image,
			(ax + bx) / 2 - nx * depth,
			(ay + by) / 2 - ny * depth,
			rotation,
			width,
		);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {HTMLImageElement} image The AnimatedGrass.png image.
	 * @param {number} x Bottom centre of the tuft, in arena pixels.
	 * @param {number} y Bottom centre of the tuft, in arena pixels.
	 * @param {number} rotation Direction the tuft grows in, in radians.
	 * @param {number} width Drawn width of the tuft, in pixels.
	 * @returns {void}
	 */
	drawGrassTuft(context, image, x, y, rotation, width) {
		const phase =
			Math.abs(this.restPosition.x * 0.013 + this.restPosition.y * 0.017) % 1;
		const frameIndex =
			Math.floor((this.grassTime + phase) * GRASS_TUFT_FPS) %
			GRASS_FRAMES.length;
		const frame = GRASS_FRAMES[frameIndex];
		const height = (width * frame.height) / frame.width;
		const tintedFrame = getTintedGrassFrame(image, frameIndex);

		context.save();
		context.translate(x, y);
		context.rotate(rotation);
		if (tintedFrame) {
			context.drawImage(tintedFrame, -width / 2, -height, width, height);
		} else {
			context.drawImage(
				image,
				frame.x,
				frame.y,
				frame.width,
				frame.height,
				-width / 2,
				-height,
				width,
				height,
			);
		}
		context.restore();
	}

	/**
	 * Draws the line round the platform's edge, over the art and the paint.
	 * It's clipped to the shape, so it sits just inside the edge, where the
	 * art's own line was.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} width Unrotated width, in pixels.
	 * @param {number} height Unrotated height, in pixels.
	 * @returns {void}
	 */
	renderOutline(context, width, height) {
		const { position, angle } = this.body;

		context.save();
		context.translate(position.x, position.y);
		context.rotate(angle);
		this.traceShape(context, width, height);
		context.clip();
		// Half the stroke falls outside the clip.
		context.lineWidth = OUTLINE_WIDTH * 2;
		context.strokeStyle = OUTLINE_COLOUR;
		context.stroke();
		context.restore();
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

		const { width, height } = this.getBodySize();

		context.save();
		context.translate(position.x, position.y);
		context.rotate(angle);
		this.traceShape(context, width, height);
		context.clip();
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

/**
 * Returns a grass tuft frame with its main green recoloured to match the
 * platform, keeping the dark outline and shading. Built and cached on the
 * first use.
 *
 * @param {HTMLImageElement} image The AnimatedGrass.png image.
 * @param {number} index Which frame in GRASS_FRAMES to tint.
 * @returns {HTMLCanvasElement | undefined} The tinted frame, or undefined if no 2D context is available.
 */
function getTintedGrassFrame(image, index) {
	let frames = tintedGrassFrames.get(image);

	if (!frames) {
		frames = [];
		tintedGrassFrames.set(image, frames);
	}

	const cached = frames[index];

	if (cached) {
		return cached;
	}

	const frame = GRASS_FRAMES[index];
	const canvas = document.createElement("canvas");
	canvas.width = Math.ceil(frame.width);
	canvas.height = Math.ceil(frame.height);
	const context = canvas.getContext("2d");

	if (!context) {
		return undefined;
	}

	context.drawImage(
		image,
		frame.x,
		frame.y,
		frame.width,
		frame.height,
		0,
		0,
		canvas.width,
		canvas.height,
	);

	try {
		const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
		const { data } = pixels;

		for (let offset = 0; offset < data.length; offset += 4) {
			if (data[offset + 3] === 0) {
				continue;
			}

			const brightness = Math.min(
				1,
				Math.max(data[offset], data[offset + 1], data[offset + 2]) /
					GRASS_SOURCE_BRIGHTNESS,
			);
			data[offset] = Math.round(GRASS_TUFT_COLOUR.r * brightness);
			data[offset + 1] = Math.round(GRASS_TUFT_COLOUR.g * brightness);
			data[offset + 2] = Math.round(GRASS_TUFT_COLOUR.b * brightness);
		}

		context.putImageData(pixels, 0, 0);
	} catch {
		return undefined;
	}

	frames[index] = canvas;

	return canvas;
}

/**
 * How thick the gel band is at a point on the edge: the waves added up.
 *
 * @param {number} distance Pixels round the edge from where the layer starts.
 * @param {number[]} phases Where each wave starts, in radians.
 * @returns {number} Pixels from the edge to the band's inner side.
 */
function getGelDepth(distance, phases) {
	// From -1 to 1.
	const wave = GEL_WAVES.reduce(
		/** Add this gel wave's weighted contribution to the surface. */
		(total, { length, weight }, index) =>
			total +
			weight * Math.sin((distance / length) * Math.PI * 2 + phases[index]),
		0,
	);

	return GEL_MIN_DEPTH + ((GEL_MAX_DEPTH - GEL_MIN_DEPTH) * (wave + 1)) / 2;
}

/**
 * @param {HTMLCanvasElement} canvas A canvas to match.
 * @returns {HTMLCanvasElement} A blank canvas the same size.
 */
function makeCanvasLike(canvas) {
	const copy = document.createElement("canvas");
	copy.width = canvas.width;
	copy.height = canvas.height;
	return copy;
}
