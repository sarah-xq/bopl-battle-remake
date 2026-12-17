import Animation from "@lib/Animation.js";
import { WATER_LEVEL } from "@src/config/game.js";
import { effectSheets } from "@src/config/sprites.js";

const SHEET = effectSheets.splash;
// Seconds per frame: the 23 frames play in about 0.8 seconds.
const FRAME_INTERVAL = 0.035;
// How wide the splash is next to what fell in, and its limits in pixels, so
// an arrow still makes a splash you can see and a big player doesn't fill
// the screen.
const SIZE_PER_WIDTH = 3.5;
const MIN_WIDTH = 50;
const MAX_WIDTH = 200;
// The art is plain white, which vanishes against the clouds, so it's drawn
// as light water with a darker outline.
const FILL_COLOUR = "#a9e6fc";
const OUTLINE_COLOUR = "#2f93dc";
// Outline thickness, in pixels of the coloured frame.
const OUTLINE_WIDTH = 2;
// The coloured frames are built at the largest size a splash is drawn, so
// they stay sharp without keeping full-size copies of the sheet.
const BAKE_SCALE = MAX_WIDTH / SHEET.frames[0].width;

/**
 * Coloured copies of each frame, built the first time they're drawn.
 *
 * @type {Map<number, HTMLCanvasElement>}
 */
const bakedFrames = new Map();

/**
 * @param {HTMLImageElement} image The splash sheet.
 * @param {number} index Which frame.
 * @returns {HTMLCanvasElement} The frame in water colours, with an outline, at BAKE_SCALE.
 */
function getBakedFrame(image, index) {
	const cached = bakedFrames.get(index);

	if (cached) {
		return cached;
	}

	const frame = SHEET.frames[index];
	const pad = OUTLINE_WIDTH;
	const width = Math.ceil(frame.width * BAKE_SCALE);
	const height = Math.ceil(frame.height * BAKE_SCALE);
	/** @param {string} colour Fill colour. */
	const silhouette = (colour) => {
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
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
			width,
			height,
		);
		context.globalCompositeOperation = "source-in";
		context.fillStyle = colour;
		context.fillRect(0, 0, width, height);
		return canvas;
	};

	const canvas = document.createElement("canvas");
	canvas.width = width + pad * 2;
	canvas.height = height + pad * 2;
	const context = /** @type {CanvasRenderingContext2D} */ (
		canvas.getContext("2d")
	);
	// The outline: the shape in the darker colour, nudged out all round.
	const outline = silhouette(OUTLINE_COLOUR);
	for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
		context.drawImage(
			outline,
			pad + Math.cos(angle) * OUTLINE_WIDTH,
			pad + Math.sin(angle) * OUTLINE_WIDTH,
		);
	}
	context.drawImage(silhouette(FILL_COLOUR), pad, pad);

	bakedFrames.set(index, canvas);
	return canvas;
}

/**
 * A column of water that shoots up where something fell into the water, then
 * falls back into ripples. The arena plays it once and drops it.
 */
export default class WaterSplash {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {number} x Where along the water it fell in.
	 * @param {number} width How wide the thing that fell in is, in pixels.
	 */
	constructor(game, x, width) {
		this.image = game.images.get(SHEET.image)?.image;
		this.x = x;
		this.scale =
			Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width * SIZE_PER_WIDTH)) /
			SHEET.frames[0].width;
		this.animation = new Animation(
			SHEET.frames.map(
				/** Generate the splash animation frame indices. */ (_, index) => index,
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
	 * Draws the current frame standing on the water's surface.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		if (!this.image?.naturalWidth || this.isDone) {
			return;
		}

		const index = this.animation.getCurrentFrame();
		const frame = SHEET.frames[index];
		const baked = getBakedFrame(this.image, index);
		// The baked frame's scale next to this splash's.
		const ratio = this.scale / BAKE_SCALE;
		const pad = OUTLINE_WIDTH * ratio;

		context.drawImage(
			baked,
			this.x + frame.offset.x * this.scale - pad,
			WATER_LEVEL + frame.offset.y * this.scale - pad,
			baked.width * ratio,
			baked.height * ratio,
		);
	}
}
