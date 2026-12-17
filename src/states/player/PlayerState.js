import Animation from "@lib/Animation.js";
import State from "@lib/State.js";
import Timer from "@lib/Timer.js";
import { PLAYER_MOVE_SPEED } from "@src/entities/Player.js";
import { PlayerStateName } from "@src/enums.js";
import { PHYSICS_STEP } from "@src/objects/Arena.js";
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
	movementLock = false;
	/** @type {number | null} */
	currentAbilityUsed = null;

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
	 * Whether the player is holding an ability's button down to aim or
	 * charge it. While they are, their cooldowns pause and their ability
	 * icons fade out.
	 *
	 * @returns {boolean} Whether an ability is being held.
	 */
	isHoldingAbility() {
		return false;
	}

	/**
	 * Hears about everything this state's player starts touching, so a state
	 * can react to what it runs into.
	 *
	 * @param {GameObject} _other The object this player touched.
	 * @param {MatterPair} _pair Matter's details of the collision.
	 * @returns {void}
	 */
	onCollide(_other, _pair) {}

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

		const activeState = this.player.stateMachine.currentState;
		this.handleHorizontalMovement(dt);
		if (this.player.stateMachine.currentState !== activeState) {
			return;
		}
		this.handleInput();
		this.timer.update(dt);
	}

	/** Handles jump and ability presses from this player's assigned device. */
	handleInput() {
		const { controls, abilities, isOnGround, stateMachine } = this.player;

		if (this.movementLock) {
			// Presses the player can't use don't queue up for when they can.
			controls.clearAbilityPresses();
			return;
		}

		if (controls.isJumpPressed() && isOnGround) {
			stateMachine.change(PlayerStateName.Jump);
			return;
		}

		for (const [slot, ability] of abilities.entries()) {
			if (
				controls.isAbilityPressed(slot) &&
				ability.activate({ abilitySlot: slot })
			) {
				this.currentAbilityUsed = slot;
				return;
			}
		}
	}

	/**
	 * Accelerates toward walk or run speed while there is movement input, brakes harder
	 * when reversing, and slows to a stop when neither is held.
	 *
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	handleHorizontalMovement(_dt) {
		if (this.movementLock) {
			return;
		}

		const direction = this.getInputDirection();

		if (direction !== 0) {
			this.player.facingRight = direction > 0;

			Body.setVelocity(this.player.body, {
				x: direction * PLAYER_MOVE_SPEED * (PHYSICS_STEP / 1000),
				y: this.player.body.velocity.y,
			});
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
		this.player.changeState(PlayerStateName.Fall);
	}

	/** @returns {number} Movement along the surface or through the air, from -1 to 1. */
	getInputDirection() {
		return this.player.controls.getMoveDirection();
	}
}
