import Animation from "@lib/Animation.js";
import State from "@lib/State.js";
import Timer from "@lib/Timer.js";
import { PlayerStateName } from "@src/enums.js";

/**
 * Base state for one thing a player can be doing. It advances the state's
 * animation and Timer, and cancels the Timer on exit, so subclasses only add
 * what differs. An animation shows on the player by choosing its frame.
 *
 * @template [Props=unknown] Transition data type.
 * @extends {State<Props>}
 */
export default class PlayerState extends State {
	/** @type {Animation<number> | undefined} */
	animation;

	timer = new Timer();

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} player Player that owns this state.
	 */
	constructor(game, player) {
		super(game);
		this.player = player;
	}

	/**
	 * Stops scheduled work, so it can't fire after leaving this state.
	 *
	 * @returns {void}
	 */
	exit() {
		this.timer.cancelAll();
		super.exit();
	}

	/**
	 * Advances this state's animation and scheduled work.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.animation) {
			this.animation.update(dt);
			this.player.currentFrame = this.animation.getCurrentFrame();
		}

		this.timer.update(dt);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.player.renderFrame(context);
	}

	/**
	 * Hands control back to locomotion once an ability is done.
	 *
	 * TODO: pick Idle or Fall from whether the player is grounded, as the
	 * diagram's grounded check does.
	 *
	 * @returns {void}
	 */
	returnToLocomotion() {
		this.player.changeState(PlayerStateName.Idle);
	}
}
