import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { StateName } from "@src/enums.js";
import { renderOutlinedText } from "@src/services/text.js";

/**
 * Shows who won the round and the match leaderboard over the arena, then
 * moves on to the next round or back to the main menu.
 *
 * @extends {State<RoundEndProps>}
 */
export default class RoundEndState extends State {
	/** @type {Arena | undefined} */
	arena;
	/**
	 * Round wins including this round.
	 *
	 * @type {readonly number[]}
	 */
	scores = [];

	/**
	 * @param {RoundEndProps} props The round that just ended.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.arena = props.arena;
		this.scores = props.scores.map((score, index) =>
			props.winners.includes(index) ? score + 1 : score,
		);
	}

	/**
	 * The round is over, so clear the world.
	 *
	 * @returns {void}
	 */
	exit() {
		this.arena?.destroy();
		this.arena = undefined;
		super.exit();
	}

	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		const { input, stateMachine } = this.game;
		const { players, mapIndex } = this.activeProps;

		if (input.isKeyPressed(Input.KEYS.ENTER)) {
			const outgoingArena = this.arena;
			this.arena = undefined;

			stateMachine.change(StateName.RoundSetup, {
				players,
				scores: this.scores,
				mapIndex: mapIndex + 1,
				outgoingArena,
			});
		} else if (input.isKeyPressed(Input.KEYS.ESCAPE)) {
			stateMachine.change(StateName.TitleScreen);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		if (!this.props) {
			return;
		}

		const { arena, players, winners } = this.props;
		const title =
			winners.length === 0 ? "Draw!" : `Player ${winners[0] + 1} wins!`;

		arena.render(context);
		renderOutlinedText(context, title, CANVAS_WIDTH / 2, 160, {
			size: 80,
			lineWidth: 8,
		});

		players.forEach(({ index }) => {
			renderOutlinedText(
				context,
				`Player ${index + 1}: ${this.scores[index]}`,
				CANVAS_WIDTH / 2,
				280 + index * 50,
				{ size: 32, lineWidth: 4 },
			);
		});

		renderOutlinedText(
			context,
			"Enter for the next round, Escape for the main menu",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT - 40,
			{ size: 18, lineWidth: 3 },
		);
	}
}
