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

	/**
	 * The share of gravity the player feels in the air while the ability's
	 * button is held: very little, so they hang still to aim.
	 * PlayerThrowState applies it.
	 */
	holdGravityScale = 0.05;

	/** The share of gravity once the button is let go and the throw plays out. */
	releasedGravityScale = 0.3;

	/**
	 * @returns {boolean} Whether the button is still held to aim or charge.
	 */
	isHeld() {
		return !this.userReleased;
	}

	/** Ability slot that started this throw. */
	abilitySlot = 0;

	/**
	 * @param {Pick<ThrowProps, "abilitySlot">} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.isFinished = false;
		this.userReleased = false;
		this.movementLock = true;
		this.abilitySlot = props?.abilitySlot ?? 0;
		this.aim = { x: this.player.facingRight ? 1 : -1, y: 0 };
	}

	/** @param {number} dt Seconds since the previous update. */
	update(dt) {
		super.update(dt);

		if (
			!this.userReleased &&
			this.player.controls.isAbilityReleased(this.abilitySlot)
		) {
			this.animation?.resume();
			this.userReleased = true;
			this.movementLock = false;
		}

		if (this.animation?.isDone()) {
			this.isFinished = true;
		}
	}

	/** Updates aim from the mouse or this player's left stick. */
	updateAim() {
		this.aim = this.player.controls.getAimDirection(
			this.player.body.position,
			this.aim,
		);
	}

	/**
	 * Signals PlayerThrowState that this throw is over.
	 *
	 * @returns {void}
	 */
	finish() {}

	/** Provides the projectile launch hook for throw subclasses. */
	launchProjectile() {}
}
