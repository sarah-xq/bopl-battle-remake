/**
 * Reads connected gamepads through the browser's Gamepad API, so each player
 * can use their own controller while another plays on the keyboard.
 *
 * TODO: button and stick reads, and "just pressed" tracking like Input's
 * isKeyPressed().
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API
 */
export default class Controller {
	/**
	 * @param {number} index Which connected gamepad to read.
	 * @returns {Gamepad | null} The gamepad, if one is connected there.
	 */
	getGamepad(index) {
		return navigator.getGamepads()[index] ?? null;
	}
}
