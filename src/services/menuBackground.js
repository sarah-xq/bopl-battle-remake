import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";

// The polka dots behind the menus: a checkerboard of two shades and sizes that
// scrolls towards the bottom left, and repeats every two cells.
const DOT_SPACING = 116;
const DOT_TILE = DOT_SPACING * 2;
const DOT_SPEED = 16;
const DOT_RADIUS_LIGHT = 47;
const DOT_RADIUS_DARK = 41;

/** The sky's colours from top to bottom. */
const SKY_COLOURS = ["#0b96f7", "#10a0fb", "#19abff"];

/** Two white washes over the sky, which make the light and dark dots. */
const DOT_COLOURS = ["rgba(255, 255, 255, 0.32)", "rgba(255, 255, 255, 0.16)"];

/**
 * Draws the blue sky, drifting dots and edge clouds shared by the menu screens.
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {Graphic} clouds Cloud overlay drawn over the edges.
 * @param {number} elapsed Seconds the background has been drifting.
 * @returns {void}
 */
export const renderMenuBackground = (context, clouds, elapsed) => {
	const sky = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
	sky.addColorStop(0, SKY_COLOURS[0]);
	sky.addColorStop(0.55, SKY_COLOURS[1]);
	sky.addColorStop(1, SKY_COLOURS[2]);
	context.fillStyle = sky;
	context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

	const offset = (elapsed * DOT_SPEED) % DOT_TILE;

	context.save();

	for (let row = -2; row * DOT_SPACING < CANVAS_HEIGHT + DOT_TILE; row += 1) {
		for (
			let column = -2;
			column * DOT_SPACING < CANVAS_WIDTH + DOT_TILE;
			column += 1
		) {
			const isLight = (row + column) % 2 === 0;

			context.fillStyle = isLight ? DOT_COLOURS[0] : DOT_COLOURS[1];
			context.beginPath();
			context.arc(
				column * DOT_SPACING - offset,
				row * DOT_SPACING + offset,
				isLight ? DOT_RADIUS_LIGHT : DOT_RADIUS_DARK,
				0,
				Math.PI * 2,
			);
			context.fill();
		}
	}

	context.restore();

	clouds.render(context, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
};
