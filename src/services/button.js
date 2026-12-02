/**
 * @param {Point} point Position on screen.
 * @param {ButtonArea} area Where the button is.
 * @returns {boolean} Whether the point is on the button.
 */
export const isOverButton = ({ x, y }, area) =>
	x >= area.x &&
	x <= area.x + area.width &&
	y >= area.y &&
	y <= area.y + area.height;

/**
 * Draws a sprite scaled to fit the button's width.
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {GameSprite} sprite The button's art.
 * @param {ButtonArea} area Where the button is.
 * @returns {void}
 */
export const renderIconButton = (context, sprite, { x, y, width }) => {
	sprite.render(context, x, y, width / sprite.width);
};
