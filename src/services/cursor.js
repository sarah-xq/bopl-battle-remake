import { ImageName, InputDevice } from "@src/enums.js";
import { recolourPlayerImage } from "@src/services/playerColour.js";

/** The yellow pointer used when no keyboard-and-mouse player colour is set. */
export const DEFAULT_CURSOR_COLOUR = "#f2ec3a";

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
 * Picks the pointer colour: the keyboard-and-mouse player's colour, or the
 * default yellow when no keyboard-and-mouse player is in the match.
 *
 * @param {readonly PlayerSlot[]} [players] Players in the match.
 * @returns {string} The pointer's hex colour.
 */
export const cursorColour = (players = []) =>
	players.find(({ inputDevice }) => inputDevice === InputDevice.Keyboard)
		?.colour ?? DEFAULT_CURSOR_COLOUR;

/**
 * Draws the Bopl pointer at the mouse position, tinted to match the
 * keyboard-and-mouse player. The screen must first set the browser cursor to
 * CursorName.None, so only this drawn pointer shows.
 *
 * @param {GameServices} game Browser and game services.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {string} [colour] Fill colour; defaults to the yellow pointer.
 * @returns {void}
 */
export const renderCursor = (game, context, colour = DEFAULT_CURSOR_COLOUR) => {
	const { x, y } = game.input.getMousePosition();
	const graphic = game.images.get(ImageName.Cursor);

	if (!graphic) {
		return;
	}

	const { image } = graphic;

	// Draw the original pointer first so it stays visible if the browser
	// blocks reading the image for tinting.
	context.drawImage(image, x - 2, y - 2, 28, 28);

	try {
		const tinted = recolourPlayerImage(image, colour);

		if (tinted !== image) {
			context.drawImage(tinted, x - 2, y - 2, 28, 28);
		}
	} catch {
		// Keep the original pointer when tinting fails.
	}
};
