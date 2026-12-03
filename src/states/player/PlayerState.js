import Animation from "@lib/Animation.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import Timer from "@lib/Timer.js";
import { PlayerStateName } from "@src/enums.js";
import { PLAYER_MOVE_SPEED } from "@src/entities/Player.js";

import {PHYSICS_STEP } from "@src/objects/Arena.js";
import { matter } from "@src/services/physics.js";

const { Body } = matter;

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
	inputDirection = 0;

	
	

	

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

		this.inputDirection = this.getInputDirection();

		this.handleHorizontalMovement(dt);
		this.handleInput();

		this.timer.update(dt);
	}

	/**
             * @returns {void}
             */
            handleInput() {
                const input = this.game.input;

                if (input.isKeyPressed(Input.KEYS.SPACE) && this.player.isOnGround) {
                    this.player.stateMachine.change(PlayerStateName.Jump);
                    return;
                }

            
            }

	/**
	 * Accelerates toward walk or run speed while A or D is held, brakes harder
	 * when reversing, and slows to a stop when neither is held.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	handleHorizontalMovement(dt) {
		const input = this.game.input;
		const velocity = PLAYER_MOVE_SPEED;

		const direction = this.getInputDirection();

		if (direction !== 0) {
			this.player.facingRight = direction > 0;

			Body.setVelocity(this.player.body, {
			x: direction * PLAYER_MOVE_SPEED * (PHYSICS_STEP / 1000),
			y: this.player.body.velocity.y,
			});

			

		}

		if (direction === 0)  {
			
	
		}
			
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
	 * @returns {void}
	 */
	returnToLocomotion() {
		this.player.changeState(PlayerStateName.Idle);
	}

	/**
	 * Which way the player is pushing. A wins if both A and D are held.
	 *
	 * @returns {number} -1 for left (A), 1 for right (D), 0 for neither.
	 */
	getInputDirection() {
		if (this.game.input.isKeyHeld(Input.KEYS.A)) {
			return -1;
		}

		if (this.game.input.isKeyHeld(Input.KEYS.D)) {
			return 1;
		}

		return 0;
	}

	
}
