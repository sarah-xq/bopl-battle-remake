import StateMachine from "@lib/StateMachine.js";
import { ThrowStateName } from "@src/enums.js";
import PlayerBowState from "./PlayerBowState.js";
import PlayerGrenadeState from "./PlayerGrenadeState.js";
import PlayerRayState from "./PlayerRayState.js";
import { BeamMode } from "@src/entities/projectiles/Beam.js";
import PlayerState from "./PlayerState.js";
import ThrowState from "./ThrowState.js";
import { matter } from "@src/services/physics.js";

const { Body } = matter;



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
		this.throwStates.change(props.throwStateName, props);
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
		this.throwStates.update(dt);

		const power = this.throwStates.currentState;

		if (power instanceof ThrowState && power.isFinished) {
			this.returnToLocomotion();
		}

		

		if (
			!this.player.isOnGround &&
			!(power instanceof ThrowState && !power.usesAirLift)
		) {
			Body.applyForce(this.player.body, this.player.body.position, {
			x: 0,
			y: -0.0005,
		});

		}
		

		
	}

	

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.throwStates.render(context);
	}
}
