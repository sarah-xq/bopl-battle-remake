import Animation from "@lib/Animation.js";
import { effectSheets } from "@src/config/sprites.js";

const SHEET = effectSheets.machoSmoke;
// Seconds per frame: the 11 frames play in under half a second.
const FRAME_INTERVAL = 0.04;
// The art is a black silhouette, drawn as pale dust.
const DUST_COLOUR = "#e9e3d8";
// How see-through the dust is, and how many of the last frames it fades out over.
const DUST_ALPHA = 0.85;
const FADE_FRAMES = 4;

/**
 * Coloured copies of each frame, built the first time they're drawn.
 *
 * @type {Map<number, HTMLCanvasElement>}
 */
const tintedFrames = new Map();

/**
 * @param {HTMLImageElement} image The smoke sheet.
 * @param {number} index Which frame.
 * @returns {HTMLCanvasElement} The frame in the dust colour.
 */
function getTintedFrame(image, index) {
	const cached = tintedFrames.get(index);

	if (cached) {
		return cached;
	}

	const frame = SHEET.frames[index];
	const canvas = document.createElement("canvas");
	canvas.width = frame.width;
	canvas.height = frame.height;
	const context = /** @type {CanvasRenderingContext2D} */ (
		canvas.getContext("2d")
	);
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
	context.fillStyle = DUST_COLOUR;
	context.fillRect(0, 0, frame.width, frame.height);

	tintedFrames.set(index, canvas);
	return canvas;
}

/**
 * Rock Throw: the dust that bursts up from the ground where the rock is
 * pulled out. The arena plays it once and drops it.
 */
export default class MachoSmoke {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {Point} position Where it touches the ground, in arena pixels.
	 * @param {number} angle How far the ground is turned from flat, in radians.
	 * @param {number} pixelsPerUnit Arena pixels per Bopl unit, so it's sized next to the player.
	 */
	constructor(game, position, angle, pixelsPerUnit) {
		this.image = game.images.get(SHEET.image)?.image;
		this.position = { ...position };
		this.angle = angle;
		this.scale = pixelsPerUnit / SHEET.pixelsPerUnit;
		this.animation = new Animation(
			SHEET.frames.map(
				/** Generate the smoke animation frame indices. */ (_, index) => index,
			),
			FRAME_INTERVAL,
			1,
		);
	}

	/** @returns {boolean} Whether it has finished playing. */
	get isDone() {
		return this.animation.isDone();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.animation.update(dt);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		if (!this.image?.naturalWidth || this.isDone) {
			return;
		}

		const index = this.animation.getCurrentFrame();
		const frame = SHEET.frames[index];
		const framesLeft = SHEET.frames.length - 1 - index;
		const fade = Math.min(1, (framesLeft + 1) / FADE_FRAMES);

		context.save();
		context.globalAlpha *= DUST_ALPHA * fade;
		context.translate(this.position.x, this.position.y);
		context.rotate(this.angle);
		context.scale(this.scale, this.scale);
		context.drawImage(
			getTintedFrame(this.image, index),
			frame.offset.x,
			frame.offset.y,
		);
		context.restore();
	}
}
