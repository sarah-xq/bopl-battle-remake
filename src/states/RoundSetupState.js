import Input from "@lib/Input.js";
import State from "@lib/State.js";
import {
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	ROUND_COUNTDOWN,
} from "@src/config/game.js";
import { maps } from "@src/config/maps.js";
import { StateName } from "@src/enums.js";
import Arena from "@src/objects/Arena.js";
import { renderOutlinedText } from "@src/services/text.js";

/**
 * Builds the round's arena from the next map, spawns the players, and counts
 * down over it before handing it to PlayState.
 *
 * @extends {State<MatchProps>}
 */
export default class RoundSetupState extends State {
	/** @type {Arena | undefined} */
	arena;

	/** Seconds until play begins. */
	countdown = ROUND_COUNTDOWN;

	/**
	 * After the last map, rounds wrap around to the first.
	 *
	 * @param {MatchProps} props The match so far.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.arena = new Arena(
			this.game,
			maps[props.mapIndex % maps.length],
			props.players,
		);
		this.countdown = ROUND_COUNTDOWN;
	}

	/**
	 * Clears the world, unless the arena was handed on to PlayState.
	 *
	 * @returns {void}
	 */
	exit() {
		this.arena?.destroy();
		this.arena = undefined;
		super.exit();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		const { arena } = this;

		if (!arena) {
			return;
		}

		if (this.game.input.isKeyPressed(Input.KEYS.ESCAPE)) {
			this.game.stateMachine.change(StateName.TitleScreen);
			return;
		}

		this.countdown -= dt;

		if (this.countdown <= 0) {
			this.arena = undefined;
			this.game.stateMachine.change(StateName.Play, {
				...this.activeProps,
				arena,
			});
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.arena?.render(context);
		renderOutlinedText(
			context,
			`${Math.ceil(this.countdown)}`,
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT / 2,
			{ size: 120, lineWidth: 10 },
		);
	}
}
