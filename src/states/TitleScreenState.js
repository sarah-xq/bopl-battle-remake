import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { StateName } from "@src/enums.js";
import { renderOutlinedText } from "@src/services/text.js";

const UP_KEYS = [Input.KEYS.ARROW_UP, Input.KEYS.W];
const DOWN_KEYS = [Input.KEYS.ARROW_DOWN, Input.KEYS.S];

/** The main menu's options, top to bottom, and the state each one opens. */
const OPTIONS = [
	{ label: "Play", stateName: StateName.AbilitySelect },
	{ label: "Instructions", stateName: StateName.Instructions },
];

/**
 * The main menu. The player picks Play or Instructions.
 */
export default class TitleScreenState extends State {
	selected = 0;

	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		const { input, stateMachine } = this.game;

		if (UP_KEYS.some((key) => input.isKeyPressed(key))) {
			this.selected = (this.selected - 1 + OPTIONS.length) % OPTIONS.length;
		} else if (DOWN_KEYS.some((key) => input.isKeyPressed(key))) {
			this.selected = (this.selected + 1) % OPTIONS.length;
		} else if (input.isKeyPressed(Input.KEYS.ENTER)) {
			stateMachine.change(OPTIONS[this.selected].stateName);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		renderOutlinedText(context, "Bopl Battle", CANVAS_WIDTH / 2, 200, {
			size: 96,
			lineWidth: 8,
		});

		OPTIONS.forEach(({ label }, index) => {
			const text = index === this.selected ? `> ${label} <` : label;

			renderOutlinedText(context, text, CANVAS_WIDTH / 2, 400 + index * 70, {
				size: 40,
				lineWidth: 5,
			});
		});

		renderOutlinedText(
			context,
			"Arrows / W S to choose, Enter to select",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT - 40,
			{ size: 18, lineWidth: 3 },
		);
	}
}
