import PlayerState from "./PlayerState.js";

/**
 * Abstract base for the throw powers, which run inside PlayerThrowState. A
 * throw power calls finish() once its projectile is away, and
 * PlayerThrowState hands control back to locomotion.
 *
 * @see README Types Table: ThrowState shares owner/aim refs, projectile spawn, cooldown, and a finished signal.
 */
export default class ThrowState extends PlayerState {
	/** Which way the player is aiming, as a unit vector. */
	aim = { x: 1, y: 0 };

	isFinished = false;

	/**
	 * @param {unknown} props Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.isFinished = false;
	}

	/**
	 * Signals PlayerThrowState that this throw is over.
	 *
	 * @returns {void}
	 */
	finish() {
		this.isFinished = true;
	}
}
