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
	 * @param {number} [overhang] How far an outline pokes out each side, in pixels.
	 */
	constructor(letter, canvas, overhang = 0) {
		this.letter = letter;
		this.canvas = canvas;
		/** Width in logical pixels, outline included. */
		this.width = canvas.width / RESOLUTION;
		/** Height in logical pixels. */
		this.height = canvas.height / RESOLUTION;
		/**
		 * How far the outline reaches past the letter on each side, in
		 * logical pixels. It overlaps the next letter rather than pushing it
		 * along, so an outline doesn't change the spacing.
		 */
		this.overhang = overhang;
		/** How far along the next letter starts, in logical pixels. */
		this.advance = this.width - overhang * 2;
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

	document.fonts.forEach(
		/** Check whether the menu font face has finished loading. */ (font) => {
			if (
				font.family.replaceAll('"', "") === FontName.Menu &&
				font.status === "loaded"
			) {
				isLoaded = true;
			}
		},
	);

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
 * @param {string | undefined} outline Colour of an outline round the letter, if any.
 * @param {number} outlineWidth How far the outline reaches past the letter, in pixels.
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
	outline,
	outlineWidth,
) => {
	if (!measureContext) {
		throw new Error("Could not create a 2D context for the menu font.");
	}

	const font = `${size}px "${FontName.Menu}"`;
	measureContext.font = font;

	// Room for the outline on both sides of the letter.
	const border = outline ? outlineWidth : 0;
	const width = Math.ceil(
		(measureContext.measureText(letter).width * squish +
			letterSpacing +
			weight +
			border * 2) *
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
	context.translate(weight / 2 + border, (lineHeight * stretch) / 2);
	context.scale(squish, stretch);
	context.font = font;
	context.lineJoin = "round";
	context.textAlign = "left";
	context.textBaseline = "middle";

	// The outline goes underneath, as a wider stroke, so the letter sits on it.
	if (outline) {
		context.strokeStyle = outline;
		context.lineWidth = weight + outlineWidth * 2;
		context.strokeText(letter, 0, 0);
	}

	context.fillStyle = fill;

	// Thickens the letter. With an outline and no weight, skip it: a line
	// width of 0 is ignored, so it would keep the outline's and cover it.
	if (weight > 0 || !outline) {
		context.strokeStyle = fill;
		context.lineWidth = weight;
		context.strokeText(letter, 0, 0);
	}

	context.fillText(letter, 0, 0);

	return new LetterSprite(letter, canvas, border);
};

/**
 * Turns a label into one sprite per letter. Sprites are cached per label and
 * colour, and again only once the menu font has loaded, so the first frames
 * don't keep the fallback font's shapes.
 *
 * @param {string} text The label to lay out.
 * @param {MenuTextStyle} style Font size, colour, letter spacing, stretch and outline.
 * @returns {LetterSprite[]} One sprite per character, in order.
 */
export const getLetterSprites = (
	text,
	{
		size,
		fill,
		letterSpacing = 0,
		stretch = 1,
		weight = 0,
		squish = 1,
		outline,
		outlineWidth = 0,
	},
) => {
	const key = `${size}|${fill}|${letterSpacing}|${stretch}|${weight}|${squish}|${outline}|${outlineWidth}|${text}`;
	const cached = cache.get(key);

	if (cached) {
		return cached;
	}

	const sprites = [...text].map(
		/** Build a cached sprite for one letter. */ (letter) =>
			createLetterSprite(
				letter,
				size,
				fill,
				letterSpacing,
				stretch,
				weight,
				squish,
				outline,
				outlineWidth,
			),
	);

	if (isMenuFontLoaded()) {
		cache.set(key, sprites);
	}

	return sprites;
};
