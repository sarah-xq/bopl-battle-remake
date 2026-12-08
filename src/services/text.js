import { UI_FONT } from "@src/config/game.js";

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
