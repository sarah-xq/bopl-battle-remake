import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { AbilityType, InputDevice, SoundName, StateName } from "@src/enums.js";
import { renderOutlinedText } from "@src/services/text.js";

/**
 * Placeholder line-up until players can join and pick for themselves.
 *
 * @type {readonly PlayerSlot[]}
 */
const DEFAULT_PLAYERS = [
	{
		index: 0,
		colour: "#e84a5f",
		inputDevice: InputDevice.Keyboard,
		abilities: [AbilityType.Grenade, AbilityType.Bow, AbilityType.Rock],
	},
	{
		index: 1,
		colour: "#3a86ff",
		inputDevice: InputDevice.Gamepad,
		gamepadIndex: 0,
		abilities: [AbilityType.Ray, AbilityType.DeathLaser, AbilityType.RockThrow],
	},
];

/**
 * Where players join, choose their colour, and pick their abilities.
 *
 * TODO: let each player join with their own keyboard or gamepad and pick.
 */
export default class AbilitySelectState extends State {
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		const { input, stateMachine } = this.game;

		if (input.isKeyPressed(Input.KEYS.ENTER)) {
			stateMachine.change(StateName.RoundSetup, {
				players: DEFAULT_PLAYERS,
				scores: DEFAULT_PLAYERS.map(() => 0),
				mapIndex: 0,
			});
		} else if (input.isKeyPressed(Input.KEYS.ESCAPE)) {
			this.game.sounds.play(SoundName.RetroConfirm);
			stateMachine.change(StateName.TitleScreen);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		renderOutlinedText(context, "Choose Abilities", CANVAS_WIDTH / 2, 120, {
			size: 64,
			lineWidth: 6,
		});

		DEFAULT_PLAYERS.forEach(({ index, abilities }) => {
			renderOutlinedText(
				context,
				`Player ${index + 1}: ${abilities.join(", ")}`,
				CANVAS_WIDTH / 2,
				280 + index * 50,
				{ size: 24, lineWidth: 3 },
			);
		});

		renderOutlinedText(
			context,
			"Enter to start, Escape to go back",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT - 40,
			{ size: 18, lineWidth: 3 },
		);
	}
}
