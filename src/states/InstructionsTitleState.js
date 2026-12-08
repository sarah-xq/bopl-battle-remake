import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { SoundName, StateName } from "@src/enums.js";
import { renderOutlinedText } from "@src/services/text.js";

/** Placeholder lines until the controls are final. */
const LINES = [
	"Be the last blob standing!",
	"Knock your opponents into the water with your abilities.",
	"",
	"Controls and abilities go here.",
];

/**
 * Teaches the controls and the goal, opened from the title screen.
 */
export default class InstructionsTitleState extends State {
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
		renderOutlinedText(context, "How to Play", CANVAS_WIDTH / 2, 120, {
			size: 64,
			lineWidth: 6,
		});

		LINES.forEach((line, index) => {
			renderOutlinedText(context, line, CANVAS_WIDTH / 2, 260 + index * 40, {
				size: 24,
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
