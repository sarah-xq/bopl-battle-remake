import { FontName } from "@src/enums.js";

/** Extra pixels per logical pixel, so letters stay crisp when the canvas scales. */
const RESOLUTION = 2;

/** How tall one letter's canvas is, in multiples of the font size. */
const LETTER_HEIGHT = 1.6;

const measureCanvas = document.createElement("canvas");
const measureContext = measureCanvas.getContext("2d");

/** @type {Map<string, LetterSprite[]>} */
const cache = new Map();

/**
 * One letter of menu text, drawn ahead of time on its own canvas. The canvas
 * has room for the letter's full height and for the spacing that follows it,
 * so labels can be laid out by placing sprites side by side.
 */
export class LetterSprite {
	/**
	 * @param {string} letter The character this sprite draws.
	 * @param {HTMLCanvasElement} canvas The pre-rendered glyph.
	 */
	constructor(letter, canvas) {
		this.letter = letter;
		this.canvas = canvas;
		/** Width in logical pixels. */
		this.width = canvas.width / RESOLUTION;
		/** Height in logical pixels. */
		this.height = canvas.height / RESOLUTION;
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} x Left edge on the canvas.
	 * @param {number} y Top edge on the canvas.
	 * @returns {void}
	 */
	render(context, x, y) {
		context.drawImage(this.canvas, x, y, this.width, this.height);
	}
}

/**
 * Whether the menu font has finished loading. Before it has, sprites are made
 * with the fallback font, so they must not be cached yet.
 *
 * @returns {boolean} Whether the font service has added the loaded menu font.
 */
const isMenuFontLoaded = () => {
	let isLoaded = false;

	document.fonts.forEach((font) => {
		if (
			font.family.replaceAll('"', "") === FontName.Menu &&
			font.status === "loaded"
		) {
			isLoaded = true;
		}
	});

	return isLoaded;
};

/**
 * Draws one letter on a canvas of its own, including the letter spacing that
 * follows it.
 *
 * @param {string} letter The character to draw.
 * @param {number} size Font size in pixels.
 * @param {string} fill The label's colour.
 * @param {number} letterSpacing Space after the letter, in pixels.
 * @param {number} stretch How much taller than normal the letter is drawn.
 * @param {number} weight How thick the letter's outline is, in pixels.
 * @param {number} squish How much narrower than normal the letter is drawn.
 * @returns {LetterSprite} The pre-rendered letter.
 */
const createLetterSprite = (
	letter,
	size,
	fill,
	letterSpacing,
	stretch,
	weight,
	squish,
) => {
	if (!measureContext) {
		throw new Error("Could not create a 2D context for the menu font.");
	}

	const font = `${size}px "${FontName.Menu}"`;
	measureContext.font = font;

	const width = Math.ceil(
		(measureContext.measureText(letter).width * squish +
			letterSpacing +
			weight) *
			RESOLUTION,
	);
	const lineHeight = size * LETTER_HEIGHT;
	const height = Math.ceil(lineHeight * stretch * RESOLUTION);
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;

	const context = canvas.getContext("2d");

	if (!context) {
		throw new Error("Could not create a 2D context for a menu letter.");
	}

	context.scale(RESOLUTION, RESOLUTION);
	context.translate(weight / 2, (lineHeight * stretch) / 2);
	context.scale(squish, stretch);
	context.font = font;
	context.fillStyle = fill;
	context.strokeStyle = fill;
	context.lineWidth = weight;
	context.lineJoin = "round";
	context.textAlign = "left";
	context.textBaseline = "middle";
	context.strokeText(letter, 0, 0);
	context.fillText(letter, 0, 0);

	return new LetterSprite(letter, canvas);
};

/**
 * Turns a label into one sprite per letter. Sprites are cached per label and
 * colour, and again only once the menu font has loaded, so the first frames
 * don't keep the fallback font's shapes.
 *
 * @param {string} text The label to lay out.
 * @param {MenuTextStyle} style Font size, colour, letter spacing and stretch.
 * @returns {LetterSprite[]} One sprite per character, in order.
 */
export const getLetterSprites = (
	text,
	{ size, fill, letterSpacing = 0, stretch = 1, weight = 0, squish = 1 },
) => {
	const key = `${size}|${fill}|${letterSpacing}|${stretch}|${weight}|${squish}|${text}`;
	const cached = cache.get(key);

	if (cached) {
		return cached;
	}

	const sprites = [...text].map((letter) =>
		createLetterSprite(
			letter,
			size,
			fill,
			letterSpacing,
			stretch,
			weight,
			squish,
		),
	);

	if (isMenuFontLoaded()) {
		cache.set(key, sprites);
	}

	return sprites;
};
