import State from "@lib/State.js";
import { CursorName, StateName } from "@src/enums.js";
import { cursorColour, renderCursor, setCursor } from "@src/services/cursor.js";

// Seconds the arena keeps running after the round is decided, before the
// score screen: long enough for the death splat to finish.
const POST_GAME_DELAY = 2;

/**
 * The round is decided, but the arena keeps running for a moment so death
 * animations and projectiles play out instead of freezing. Then it moves on
 * to the score screen. The winners were fixed when the round ended, so
 * nothing that happens here changes them.
 *
 * @extends {State<RoundEndProps>}
 */
export default class PostGameState extends State {
	/** Seconds left before the score screen. */
	timeLeft = POST_GAME_DELAY;

	/**
	 * @param {RoundEndProps} props The round that just ended, with its winners.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		setCursor(this.game, CursorName.None);
		this.timeLeft = POST_GAME_DELAY;
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		const props = this.activeProps;

		props.arena.update(dt);

		this.timeLeft -= dt;
		if (this.timeLeft <= 0) {
			this.game.stateMachine.change(StateName.RoundEnd, props);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.props?.arena.render(context);
		renderCursor(this.game, context, cursorColour(this.props?.players));
	}
}
