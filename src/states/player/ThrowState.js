import Input from "@lib/Input.js";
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
	userReleased = false;

	/** @type {number | undefined} Mouse button that started this throw. */
	mouseButton = Input.MOUSE.LEFT;

	/**
	 * @param {Pick<ThrowProps, "mouseButton">} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.isFinished = false;
		this.movementLock = true;
		this.mouseButton = props?.mouseButton ?? Input.MOUSE.LEFT;
	}

	/** @param {number} dt Seconds since the previous update. */
	update(dt) {
		super.update(dt);

		const input = this.game.input;

		if (
			this.mouseButton !== undefined &&
			input.isMouseButtonReleased(this.mouseButton)
		) {
			console.log("Finished");

			this.animation?.resume();
			this.userReleased = true;
			this.movementLock = false;
		}

		if (this.animation?.isDone()) {
			this.isFinished = true;
		}
	}

	/**
	 * Signals PlayerThrowState that this throw is over.
	 *
	 * @returns {void}
	 */
	finish() {}

	launchProjectile() {}
}
