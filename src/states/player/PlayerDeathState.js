import PlayerState from "./PlayerState.js";

/**
 * Hit or out of bounds. Plays the death effect, and the eliminated player
 * feeds the RoundEnd check.
 */
export default class PlayerDeathState extends PlayerState {
	/**
	 * @param {unknown} props Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		// TODO: splat, sound, and particles before the body goes.
		this.player.die();
	}

	/**
	 * The body is gone, so there's nothing left to draw.
	 *
	 * @param {CanvasRenderingContext2D} _context Rendering context.
	 * @returns {void}
	 */
	render(_context) {}
}
