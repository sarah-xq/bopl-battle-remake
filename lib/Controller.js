/** Button indices for the browser's standard gamepad mapping. */
export const GamepadButton = {
	A: 0,
	B: 1,
	X: 2,
	Y: 3,
	Back: 8,
	Start: 9,
	DpadUp: 12,
	DpadDown: 13,
	DpadLeft: 14,
	DpadRight: 15,
};

/** Reads each standard gamepad once per frame, keyed by its browser index. */
export default class Controller {
	/** @type {Map<number, { axes: readonly number[], held: boolean[], pressed: Set<number> }>} */
	pads = new Map();

	update() {
		const previous = this.pads;
		this.pads = new Map();

		for (const pad of this.readGamepads()) {
			if (!pad?.connected || pad.mapping !== "standard") {
				continue;
			}

			const held = pad.buttons.map((button) => button.pressed);
			const lastHeld = previous.get(pad.index)?.held;
			const pressed = new Set(
				held.flatMap((down, button) =>
					down && !lastHeld?.[button] ? [button] : [],
				),
			);
			this.pads.set(pad.index, { axes: pad.axes, held, pressed });
		}
	}

	/** @returns {(Gamepad | null)[]} */
	readGamepads() {
		try {
			return navigator.getGamepads?.() ?? [];
		} catch (error) {
			// Some embedded pages disable gamepads via Permissions Policy.
			if (error instanceof DOMException && error.name === "SecurityError") {
				return [];
			}
			throw error;
		}
	}

	get indices() {
		return this.pads.keys();
	}

	/** @param {number} index */
	isConnected(index) {
		return this.pads.has(index);
	}

	/**
	 * @param {number} index
	 * @param {number} button
	 */
	isButtonHeld(index, button) {
		return this.pads.get(index)?.held[button] ?? false;
	}

	/**
	 * Consumes a new press so holding a button never repeats a menu action.
	 * @param {number} index
	 * @param {number} button
	 */
	isButtonPressed(index, button) {
		return this.pads.get(index)?.pressed.delete(button) ?? false;
	}

	/** @param {number} button */
	isAnyButtonPressed(button) {
		for (const index of this.indices) {
			if (this.isButtonPressed(index, button)) {
				return true;
			}
		}
		return false;
	}

	/**
	 * @param {number} index
	 * @param {0 | 2} firstAxis 0 for the left stick, 2 for the right stick.
	 */
	getStick(index, firstAxis) {
		const axes = this.pads.get(index)?.axes;
		return { x: axes?.[firstAxis] ?? 0, y: axes?.[firstAxis + 1] ?? 0 };
	}
}
