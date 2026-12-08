import Animation from "@lib/Animation.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import Timer from "@lib/Timer.js";
import {
	AbilityType,
	InputDevice,
	PlayerStateName,
	ThrowStateName,
} from "@src/enums.js";
import { PLAYER_MOVE_SPEED } from "@src/entities/Player.js";

import {PHYSICS_STEP } from "@src/objects/Arena.js";
import { matter } from "@src/services/physics.js";

const { Body } = matter;
// The ability in each slot: slot 0 on left click, slot 1 on middle click, slot 2 on right click.
const ABILITY_BUTTONS = [Input.MOUSE.LEFT, Input.MOUSE.MIDDLE, Input.MOUSE.RIGHT];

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

	/**
	 * Jumps on Space, and uses an ability when its slot's mouse button is
	 * pressed: left for slot 0, middle for slot 1, right for slot 2.
	 *
	 * @returns {void}
	 */
	handleInput() {
		// The dummy never jumps or uses abilities.
		if (this.isDummy()) {
			return;
		}

		const input = this.game.input;

		if (this.movementLock) {
			// Presses the player can't use don't queue up for when they can.
			this.clearAbilityPresses();
			return;
		}

		if (input.isKeyPressed(Input.KEYS.SPACE) && this.player.isOnGround) {
			this.player.stateMachine.change(PlayerStateName.Jump);
			return;
		}

		for (let slot = 0; slot < ABILITY_BUTTONS.length; slot += 1) {
			const ability = this.player.abilities[slot];
			const mouseButton = ABILITY_BUTTONS[slot];

			if (!ability || !input.isMouseButtonPressed(mouseButton)) {
				continue;
			}

			if (ability.activate({ mouseButton })) {
				this.currentAbilityUsed = slot;
				return;
			}
		}
	}

	/**
	 * Throws away ability button presses this state can't use, so they don't
	 * fire the moment the player regains control.
	 *
	 * @returns {void}
	 */
	clearAbilityPresses() {
		for (const mouseButton of ABILITY_BUTTONS) {
			this.game.input.isMouseButtonPressed(mouseButton);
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
		this.player.changeState(PlayerStateName.Fall


		);
	}

	/**
	 * @returns {boolean} Whether this is the demo's dummy, which ignores all input.
	 */
	isDummy() {
		return this.player.slot.inputDevice === InputDevice.None;
	}

	/**
	 * Which way the player is pushing. A wins if both A and D are held.
	 *
	 * @returns {number} -1 for left (A), 1 for right (D), 0 for neither.
	 */
	getInputDirection() {
		// The dummy stands still; only knockback moves it.
		if (this.isDummy()) {
			return 0;
		}

		if (this.game.input.isKeyHeld(Input.KEYS.A)) {
			return -1;
		}

		if (this.game.input.isKeyHeld(Input.KEYS.D)) {
			return 1;
		}

		return 0;
	}

	
}
