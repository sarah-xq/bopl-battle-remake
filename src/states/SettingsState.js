import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { SoundName, StateName } from "@src/enums.js";
import { renderOutlinedText } from "@src/services/text.js";

/** Placeholder lines until the settings screen is built. */
const LINES = ["Sound and controls options go here."];

/**
 * Opened from the title screen's Settings button.
 */
export default class SettingsState extends State {
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		if (this.game.input.isKeyPressed(Input.KEYS.ESCAPE)) {
			this.game.sounds.play(SoundName.RetroConfirm);
			this.game.stateMachine.change(StateName.TitleScreen);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		renderOutlinedText(context, "Settings", CANVAS_WIDTH / 2, 160, {
			size: 72,
			lineWidth: 7,
		});

		LINES.forEach((line, index) => {
			renderOutlinedText(context, line, CANVAS_WIDTH / 2, 300 + index * 40, {
				size: 26,
				lineWidth: 3,
			});
		});

		renderOutlinedText(
			context,
			"Press Escape to go back",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT - 40,
			{ size: 18, lineWidth: 3 },
		);
	}
}
