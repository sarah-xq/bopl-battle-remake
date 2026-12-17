import { UI_FONT } from "@src/config/game.js";
import { getLetterSprites } from "@src/services/letterSprites.js";

/**
 * Writes white text in the game's font, with a black outline to keep it
 * readable over any background.
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {string} text What to write.
 * @param {number} x Where the text is anchored, set by `align`.
 * @param {number} y Where the text is anchored, set by `baseline`.
 * @param {OutlinedTextStyle} style How big it is and how it lines up.
 * @returns {void}
 */
export const renderOutlinedText = (
	context,
	text,
	x,
	y,
	{ size, lineWidth, align = "center", baseline = "middle" },
) => {
	context.save();
	context.font = `${size}px ${UI_FONT}`;
	context.textAlign = align;
	context.textBaseline = baseline;
	context.lineWidth = lineWidth;
	context.lineJoin = "round";
	context.strokeStyle = "black";
	context.fillStyle = "white";
	context.strokeText(text, x, y);
	context.fillText(text, x, y);
	context.restore();
};

/**
 * Writes a menu label in the title screen's font. Each letter is placed on its
 * own so the spacing between them matches the reference menu, which plain
 * canvas letter spacing doesn't handle consistently across browsers.
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {string} text What to write, in capitals for the menu.
 * @param {number} x Centre of the whole label.
 * @param {number} y Middle of the whole label.
 * @param {MenuTextStyle} style How big it is, its colour, spacing, stretch and outline.
 * @returns {number} The label's width, so a button can size itself around it.
 */
export const renderMenuText = (context, text, x, y, style) => {
	const sprites = getLetterSprites(text, style);
	const letterSpacing = style.letterSpacing ?? 0;
	const width =
		sprites.reduce(
			/** Sum the letter advances to measure the text. */ (total, sprite) =>
				total + sprite.advance,
			0,
		) - letterSpacing;
	let letterX = x - width / 2;

	sprites.forEach(
		/** Draw one letter and advance the cursor. */ (sprite) => {
			// An outline pokes out to the left of where the letter starts.
			sprite.render(
				context,
				letterX - sprite.overhang,
				y - sprite.height / 2 + 1,
			);
			letterX += sprite.advance;
		},
	);

	return width;
};
