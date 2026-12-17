import { GamepadButton } from "@lib/Controller.js";
import Input from "@lib/Input.js";
import { InputDevice } from "@src/enums.js";
import { screenToArena } from "@src/services/camera.js";

const STICK_DEAD_ZONE = 0.2;
const MOUSE_ABILITIES = [
	Input.MOUSE.LEFT,
	Input.MOUSE.MIDDLE,
	Input.MOUSE.RIGHT,
];
const GAMEPAD_ABILITIES = [GamepadButton.X, GamepadButton.Y, GamepadButton.B];

/** Routes movement, aim and abilities to the input device assigned in the lobby. */
export default class PlayerControls {
	/** @type {Point | undefined} */
	stickAim;

	/**
	 * @param {GameServices} game
	 * @param {PlayerSlot} slot
	 */
	constructor(game, slot) {
		this.game = game;
		this.gamepadIndex = slot.gamepadIndex;
		this.usesKeyboard = slot.inputDevice === InputDevice.Keyboard;
	}

	/** Updates the stored aim from the controller's right stick. */
	update() {
		if (this.gamepadIndex === undefined) {
			return;
		}

		const { x, y } = this.game.controller.getStick(this.gamepadIndex, 0);
		const length = Math.hypot(x, y);
		// Keep the last aim when the stick returns to centre.
		if (length > STICK_DEAD_ZONE) {
			this.stickAim = { x: x / length, y: y / length };
		}
	}

	/** Returns a signed horizontal movement input. */
	getMoveDirection() {
		if (this.gamepadIndex !== undefined) {
			const { x } = this.game.controller.getStick(this.gamepadIndex, 0);
			const amount = Math.max(0, Math.abs(x) - STICK_DEAD_ZONE);
			return Math.sign(x) * (amount / (1 - STICK_DEAD_ZONE));
		}

		if (this.usesKeyboard) {
			if (this.game.input.isKeyHeld(Input.KEYS.A)) return -1;
			if (this.game.input.isKeyHeld(Input.KEYS.D)) return 1;
		}

		return 0;
	}

	/** Checks and consumes the jump press for this input device. */
	isJumpPressed() {
		if (this.gamepadIndex !== undefined) {
			return this.game.controller.isButtonPressed(
				this.gamepadIndex,
				GamepadButton.A,
			);
		}
		return this.usesKeyboard && this.game.input.isKeyPressed(Input.KEYS.SPACE);
	}

	/** @param {number} slot */
	isAbilityPressed(slot) {
		if (this.gamepadIndex !== undefined) {
			return this.game.controller.isButtonPressed(
				this.gamepadIndex,
				GAMEPAD_ABILITIES[slot],
			);
		}
		return (
			this.usesKeyboard &&
			this.game.input.isMouseButtonPressed(MOUSE_ABILITIES[slot])
		);
	}

	/** @param {number} slot */
	isAbilityHeld(slot) {
		if (this.gamepadIndex !== undefined) {
			return this.game.controller.isButtonHeld(
				this.gamepadIndex,
				GAMEPAD_ABILITIES[slot],
			);
		}
		return (
			this.usesKeyboard &&
			this.game.input.isMouseButtonHeld(MOUSE_ABILITIES[slot])
		);
	}

	/** @param {number} slot */
	isAbilityReleased(slot) {
		return (
			(this.usesKeyboard &&
				this.game.input.isMouseButtonReleased(MOUSE_ABILITIES[slot])) ||
			!this.isAbilityHeld(slot)
		);
	}

	/** Discards this player's ability presses while an animation locks their controls. */
	clearAbilityPresses() {
		for (let slot = 0; slot < MOUSE_ABILITIES.length; slot += 1) {
			this.isAbilityPressed(slot);
		}
	}

	/**
	 * @param {Point} origin The centre to aim from when using a mouse.
	 * @param {Point} fallback The direction to keep when there is no aim input.
	 */
	getAimDirection(origin, fallback) {
		if (this.usesKeyboard) {
			// The mouse is on the screen; the player is in the zoomed-out arena.
			const cursor = screenToArena(this.game.input.getMousePosition());
			const x = cursor.x - origin.x;
			const y = cursor.y - origin.y;
			const length = Math.hypot(x, y);
			return length > 0 ? { x: x / length, y: y / length } : fallback;
		}

		return this.stickAim ?? fallback;
	}
}
