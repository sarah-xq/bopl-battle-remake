import StateMachine from "@lib/StateMachine.js";
import { ThrowStateName } from "@src/enums.js";
import PlayerBowState from "./PlayerBowState.js";
import PlayerGrenadeState from "./PlayerGrenadeState.js";
import PlayerRayState from "./PlayerRayState.js";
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
		this.throwStates.add(ThrowStateName.Ray, new PlayerRayState(game, player));
		this.throwStates.add(ThrowStateName.Bow, new PlayerBowState(game, player));
	}

	/**
	 * @param {ThrowProps} props Which throw power to run.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.throwStates.change(props.throwStateName, props);
		
	


	}

	/**
	 * Leaves the throw power too, so it can clean up if interrupted.
	 *
	 * @returns {void}
	 */
	exit() {
		this.throwStates.currentState?.exit();
		this.throwStates.currentState = undefined;
		super.exit();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		
		this.throwStates.update(dt);

		const power = this.throwStates.currentState;

		if (power instanceof ThrowState && power.isFinished) {
			this.returnToLocomotion();
		}

		

		if (!this.player.isOnGround) {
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
