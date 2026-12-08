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
