import StateMachine from "@lib/StateMachine.js";
import { BeamMode } from "@src/entities/projectiles/Beam.js";
import { ThrowStateName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import PlayerBowState from "./PlayerBowState.js";
import PlayerGrenadeState from "./PlayerGrenadeState.js";
import PlayerRayState from "./PlayerRayState.js";
import PlayerState from "./PlayerState.js";
import ThrowState from "./ThrowState.js";

const { Body } = matter;

// Entering a throw in the air brakes the player over this many seconds,
// before the throw's low gravity lets them drift down. Without it, a throw
// from a jump carries on rising.
const BRAKE_TIME = 0.2;
// The share of the player's speed left once the brake is done. Up and down
// comes almost to a stop; sideways keeps a little, so a player who jumped
// while moving drifts on the way they were going as they float down.
const BRAKE_KEEP_X = 0.3;
const BRAKE_KEEP_Y = 0.01;

/**
 * Runs whichever throw power the activated ability asked for, then returns
 * to locomotion once that power has finished.
 *
 * @extends {PlayerState<ThrowProps>}
 */
export default class PlayerThrowState extends PlayerState {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} player Player that owns this state.
	 */
	constructor(game, player) {
		super(game, player);

		this.throwStates = new StateMachine();
		this.throwStates.add(
			ThrowStateName.Grenade,
			new PlayerGrenadeState(game, player),
		);
		this.throwStates.add(
			ThrowStateName.GrowRay,
			new PlayerRayState(game, player, BeamMode.Grow),
		);
		this.throwStates.add(
			ThrowStateName.ShrinkRay,
			new PlayerRayState(game, player, BeamMode.Shrink),
		);
		this.throwStates.add(ThrowStateName.Bow, new PlayerBowState(game, player));
	}

	/**
	 * @param {ThrowProps} props Which throw power to run.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.stickToSurface(true);
		this.player.verticalBrakeTime = this.player.isOnGround ? 0 : BRAKE_TIME;
		this.throwStates.change(props.throwStateName, props);
		this.applyThrowGravity();
	}

	/**
	 * @returns {boolean} Whether the throw's button is still held.
	 */
	isHoldingAbility() {
		const power = this.throwStates.currentState;

		return power instanceof ThrowState && power.isHeld();
	}

	/**
	 * Floats the player while the button is held, then a little less once
	 * it's let go. A share of gravity works the same at every size, unlike a
	 * fixed upward push, which would lift a shrunk player.
	 *
	 * @returns {void}
	 */
	applyThrowGravity() {
		const power = this.throwStates.currentState;

		if (power instanceof ThrowState) {
			this.player.gravityScale = power.userReleased
				? power.releasedGravityScale
				: power.holdGravityScale;
		}
	}

	/**
	 * While the brake lasts, eases the player's speed down smoothly: up and
	 * down to almost nothing, sideways to BRAKE_KEEP_X of what it was.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	brake(dt) {
		const { player } = this;
		// Only the part of this frame that's still inside the brake.
		const step = Math.min(dt, player.verticalBrakeTime);

		if (step <= 0) {
			return;
		}

		player.verticalBrakeTime -= step;

		if (player.isOnGround) {
			return;
		}

		// Spread evenly over the brake: after all of BRAKE_TIME, the speed
		// has been multiplied by exactly BRAKE_KEEP_X and BRAKE_KEEP_Y.
		const share = step / BRAKE_TIME;
		const { velocity } = player.body;
		Body.setVelocity(player.body, {
			x: velocity.x * BRAKE_KEEP_X ** share,
			y: velocity.y * BRAKE_KEEP_Y ** share,
		});
	}

	/**
	 * Keeps a player who started the throw on a platform pulled toward its
	 * surface, so they stay on a wall or ceiling instead of falling off.
	 * Leaving the grounded state cleared that pull, so it's put back here.
	 * Once the player is no longer touching the platform, world gravity
	 * takes over again.
	 *
	 * @param {boolean} [stopSliding] Also match the platform's speed, so the walk doesn't carry on.
	 * @returns {void}
	 */
	stickToSurface(stopSliding = false) {
		const { player } = this;
		const { boundPlatform, surfaceNormal } = player;

		if (
			!player.isOnGround ||
			!boundPlatform ||
			!surfaceNormal ||
			player.findTouchingPlatform() !== boundPlatform
		) {
			player.gravityDirection = null;
			return;
		}

		player.gravityDirection = { x: -surfaceNormal.x, y: -surfaceNormal.y };

		if (stopSliding) {
			Body.setVelocity(player.body, boundPlatform.body.velocity);
		}
	}

	/**
	 * Leaves the throw power too, so it can clean up if interrupted.
	 *
	 * @returns {void}
	 */
	exit() {
		this.throwStates.currentState?.exit();
		this.throwStates.currentState = undefined;
		this.player.verticalBrakeTime = 0;
		this.player.gravityScale = 1;
		// Locomotion sets its own pull again once it knows where the player is.
		this.player.gravityDirection = null;
		super.exit();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.stickToSurface();
		this.brake(dt);
		this.throwStates.update(dt);

		const power = this.throwStates.currentState;

		if (power instanceof ThrowState && power.isFinished) {
			this.returnToLocomotion();
		}

		this.applyThrowGravity();
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.throwStates.render(context);
	}
}
