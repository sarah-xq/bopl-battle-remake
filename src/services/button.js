import { renderMenuText } from "./text.js";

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

/** The menu's default blue, and the orange it turns while hovered. */
const BUTTON_PALETTES = {
	blue: { fill: "#1898e8", border: "#105890", text: "#155f94" },
	orange: { fill: "#ff9b22", border: "#c97400", text: "#fff8ee" },
};

/**
 * Draws one title screen button: a rounded pill with the label centred in it.
 * The whole button, label included, switches to the orange palette on hover.
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {MenuButtonStyle} button The button's label, area and text style.
 * @param {boolean} isHovered Whether the mouse or keyboard is on this button.
 * @param {number} [offsetX=0] Horizontal offset while the button animates.
 * @param {number} [offsetY=0] Vertical offset while the button animates.
 * @param {"blue" | "orange"} [variant="blue"] Resting palette; blue turns orange on hover.
 * @returns {void}
 */
export const renderMenuButton = (
	context,
	button,
	isHovered,
	offsetX = 0,
	offsetY = 0,
	variant = "blue",
) => {
	const {
		label,
		area,
		fontSize,
		letterSpacing,
		lineWidth,
		stretch,
		weight,
		squish,
	} = button;
	const x = area.x + offsetX;
	const y = area.y + offsetY;
	const palette =
		variant === "orange" || isHovered
			? BUTTON_PALETTES.orange
			: BUTTON_PALETTES.blue;
	const radius = area.height / 2;

	context.save();
	context.beginPath();
	context.roundRect(x, y, area.width, area.height, radius);
	context.fillStyle = palette.fill;
	context.fill();
	context.lineWidth = lineWidth;
	context.lineJoin = "round";
	context.strokeStyle = palette.border;
	context.stroke();
	context.restore();

	renderMenuText(context, label, x + area.width / 2, y + area.height / 2 + 1, {
		fill: palette.text,
		size: fontSize,
		letterSpacing,
		stretch,
		weight,
		squish,
	});
};
