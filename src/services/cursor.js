import { ImageName } from "@src/enums.js";

/**
 * Sets the mouse cursor over the canvas. States call this every frame with
 * whatever fits the moment, and the browser ignores a value it already has.
 *
 * @param {GameServices} game Browser and game services.
 * @param {string} cursor A CursorName.
 * @returns {void}
 */
export const setCursor = (game, cursor) => {
	game.canvas.element.style.cursor = cursor;
};

/**
 * Draws the Bopl pointer at the mouse position. The screen must first set the
 * browser cursor to CursorName.None, so only this drawn pointer shows.
 *
 * @param {GameServices} game Browser and game services.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @returns {void}
 */
export const renderCursor = (game, context) => {
	const { x, y } = game.input.getMousePosition();
	const graphic = game.images.get(ImageName.Cursor);

	if (!graphic) {
		return;
	}

	context.drawImage(graphic.image, x - 2, y - 2, 28, 28);
};
