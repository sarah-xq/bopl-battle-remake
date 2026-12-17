import { GamepadButton } from "@lib/Controller.js";
import { Easing } from "@lib/Easing.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import {
	ABILITY_ICON_FRAMES,
	ABILITY_LABELS,
	ABILITY_ORDER,
	BOPL_IDLE_FRAMES,
	DEFAULT_ABILITY_SETS,
	INPUT_ICON_FRAMES,
	READY_BOPL_FRAME,
	SELECT_COMPONENT_FRAMES,
} from "@src/config/abilityIcons.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, MAX_PLAYERS } from "@src/config/game.js";
import {
	CursorName,
	ImageName,
	InputDevice,
	SoundName,
	StateName,
} from "@src/enums.js";
import { isOverButton } from "@src/services/button.js";
import { renderCursor, setCursor } from "@src/services/cursor.js";
import { renderMenuBackground } from "@src/services/menuBackground.js";
import {
	PLAYER_COLOURS,
	recolourPlayerImage,
} from "@src/services/playerColour.js";
import { renderMenuText } from "@src/services/text.js";

const CARD_WIDTH = 238;
const CARD_HEIGHT = 544;
const CARD_Y = 110;
const CARD_BOTTOM = CARD_Y + CARD_HEIGHT;
const CARD_RADIUS = 30;
const COLUMN_GAP = 26;
const COLUMN_TOTAL = MAX_PLAYERS * CARD_WIDTH + (MAX_PLAYERS - 1) * COLUMN_GAP;
const COLUMN_START = (CANVAS_WIDTH - COLUMN_TOTAL) / 2;

const JOIN_SIZE = 186;
const JOIN_Y = CARD_BOTTOM - JOIN_SIZE;
const JOIN_RADIUS = 34;

const INPUT_HEADER_Y = 78;
const INPUT_HEADER_RADIUS = 56;
const INPUT_KEYBOARD_WIDTH = 128;
const INPUT_MOUSE_HEIGHT = 48;
const INPUT_ICON_GAP = 8;

const HEADER_Y = CARD_Y + 28;
const TEAM_TOP = CARD_Y + 44;
const TEAM_WIDTH = 126;
const AVATAR_GROUND_TOP = CARD_BOTTOM - 88;
const COLOUR_CENTRE_Y = AVATAR_GROUND_TOP - 30;

const SLOT_RADIUS = 42;
const SLOT_ICON_SIZE = 104;
const SLOT_CENTRES = [CARD_Y + 158, CARD_Y + 252, CARD_Y + 346];
const ARROW_HIT_WIDTH = 40;
const ARROW_HIT_HEIGHT = 64;
const ARROW_CENTRE = 40;
const SLOT_HIT_SIZE = 92;

const CHECK_RADIUS = 34;
const CHECK_HIT_SIZE = 76;

const START_AREA = {
	x: CANVAS_WIDTH / 2 - 110,
	y: 40,
	width: 220,
	height: 64,
};

const INTRO_STAGGER = 0.06;
const INTRO_DURATION = 0.38;
const INTRO_TOTAL = INTRO_STAGGER * (MAX_PLAYERS - 1) + INTRO_DURATION;
const INTRO_DISTANCE = 55;

const JOIN_DURATION = 0.4;
const READY_DURATION = 0.4;
const HOVER_DURATION = 0.15;
const START_DURATION = 0.25;
const START_VISIBLE = START_DURATION * 0.5;

const OUTRO_STAGGER = 0.04;
const OUTRO_DURATION = 0.38;
const OUTRO_TOTAL = OUTRO_STAGGER * (MAX_PLAYERS - 1) + OUTRO_DURATION;

const ABILITY_POP_DURATION = 0.14;

const BLUE = { fill: "#1898e8", border: "#105890", text: "#155f94" };
const TAN = { fill: "#e1b36a", border: "#a97a39", text: "#5d3a0d" };
const ORANGE = { fill: "#ff9b22", border: "#c97400", text: "#fff8ee" };
const CARD_FILL = "#1e97df";
const CARD_BORDER = "#0f527d";
const CARD_TEXT = "#0d4a73";
const WELL_BORDER = "#0f527d";
const START_FILL = "#1c82bd";
const HINT_PLATE = "rgba(9, 63, 102, 0.55)";

/** Tinted copies of the black component sprites, keyed by frame and colour. */
/** @type {Map<string, HTMLCanvasElement>} */
const tintedSprites = new Map();

/**
 * Draws a black component sprite in a solid colour while keeping its alpha.
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {HTMLImageElement} image Source sheet.
 * @param {SpriteFrameDefinition} frame Frame within the sheet.
 * @param {string} colour Fill colour.
 * @param {number} x Destination left edge.
 * @param {number} y Destination top edge.
 * @param {number} width Destination width.
 * @param {number} height Destination height.
 * @returns {void}
 */
const drawTinted = (context, image, frame, colour, x, y, width, height) => {
	if (!image.complete || image.naturalWidth === 0) {
		return;
	}

	const key = `${image.src}|${frame.x},${frame.y},${frame.width},${frame.height}|${colour}`;
	let sprite = tintedSprites.get(key);

	if (!sprite) {
		const canvas = document.createElement("canvas");
		canvas.width = Math.ceil(frame.width);
		canvas.height = Math.ceil(frame.height);
		const tintContext = canvas.getContext("2d");

		if (!tintContext) {
			return;
		}

		tintContext.drawImage(
			image,
			frame.x,
			frame.y,
			frame.width,
			frame.height,
			0,
			0,
			frame.width,
			frame.height,
		);
		tintContext.globalCompositeOperation = "source-in";
		tintContext.fillStyle = colour;
		tintContext.fillRect(0, 0, frame.width, frame.height);
		sprite = canvas;
		tintedSprites.set(key, sprite);
	}

	context.drawImage(sprite, x, y, width, height);
};

/**
 * @param {number} index Slot from 0 to MAX_PLAYERS - 1.
 * @returns {number} Left edge of the card's column.
 */
const columnX = (index) => COLUMN_START + index * (CARD_WIDTH + COLUMN_GAP);

/**
 * @param {number} index Slot from 0 to MAX_PLAYERS - 1.
 * @returns {number} Centre of the column.
 */
const columnCentre = (index) => columnX(index) + CARD_WIDTH / 2;

/**
 * The join button's clickable area before its player joins.
 *
 * @param {number} index Slot.
 * @returns {ButtonArea} Area of the join button.
 */
const joinArea = (index) => ({
	x: columnCentre(index) - JOIN_SIZE / 2,
	y: JOIN_Y,
	width: JOIN_SIZE,
	height: JOIN_SIZE,
});

/**
 * @param {number} slot Slot.
 * @param {number} centreY Row centre.
 * @param {-1 | 1} direction Left or right arrow.
 * @returns {ButtonArea} The arrow's click area.
 */
const arrowArea = (slot, centreY, direction) => ({
	x:
		columnCentre(slot) +
		direction * (CARD_WIDTH / 2 - ARROW_CENTRE) -
		ARROW_HIT_WIDTH / 2,
	y: centreY - ARROW_HIT_HEIGHT / 2,
	width: ARROW_HIT_WIDTH,
	height: ARROW_HIT_HEIGHT,
});

/**
 * One ability row's left arrow, right arrow or icon area.
 *
 * @param {number} slot Slot.
 * @param {number} row Ability row from 0 to 2.
 * @param {-1 | 0 | 1} part -1 left arrow, 1 right arrow, 0 icon.
 * @returns {ButtonArea} Area of that control.
 */
const abilityArea = (slot, row, part) => {
	const centreY = SLOT_CENTRES[row];

	if (part === 0) {
		return {
			x: columnCentre(slot) - SLOT_HIT_SIZE / 2,
			y: centreY - SLOT_HIT_SIZE / 2,
			width: SLOT_HIT_SIZE,
			height: SLOT_HIT_SIZE,
		};
	}

	return arrowArea(slot, centreY, part);
};

/**
 * A card's full width at one ability row's height, so the row's arrows stay
 * visible wherever the pointer is inside the card at that level.
 *
 * @param {number} slot Slot.
 * @param {number} row Ability row from 0 to 2.
 * @returns {ButtonArea} Area of the whole row.
 */
const abilityRowArea = (slot, row) => ({
	x: columnX(slot),
	y: SLOT_CENTRES[row] - SLOT_HIT_SIZE / 2,
	width: CARD_WIDTH,
	height: SLOT_HIT_SIZE,
});

/**
 * The circular check button at the bottom of a joined card.
 *
 * @param {number} index Slot.
 * @returns {ButtonArea} Area of the check button.
 */
const readyArea = (index) => ({
	x: columnCentre(index) - CHECK_HIT_SIZE / 2,
	y: CARD_BOTTOM - CHECK_HIT_SIZE / 2,
	width: CHECK_HIT_SIZE,
	height: CHECK_HIT_SIZE,
});

/**
 * A ready player's compact card sits in the same slot as their join button.
 *
 * @param {number} index Slot.
 * @returns {ButtonArea} Area of the ready card.
 */
const readyCardArea = (index) => joinArea(index);

/**
 * @param {string} colour Hex colour.
 * @returns {[number, number, number]} Its red, green and blue channels.
 */
const hexToRgb = (colour) => [
	Number.parseInt(colour.slice(1, 3), 16),
	Number.parseInt(colour.slice(3, 5), 16),
	Number.parseInt(colour.slice(5, 7), 16),
];

/**
 * @param {string} from Hex colour at 0.
 * @param {string} to Hex colour at 1.
 * @param {number} amount Blend amount from 0 to 1.
 * @returns {string} The blended CSS colour.
 */
const mixColour = (from, to, amount) => {
	const a = hexToRgb(from);
	const b = hexToRgb(to);
	const clamped = Math.min(1, Math.max(0, amount));

	return `rgb(${Math.round(a[0] + (b[0] - a[0]) * clamped)}, ${Math.round(
		a[1] + (b[1] - a[1]) * clamped,
	)}, ${Math.round(a[2] + (b[2] - a[2]) * clamped)})`;
};

/**
 * One player's in-progress join card.
 *
 * @typedef {object} AbilitySelectSlot
 * @property {number} index
 * @property {boolean} joined
 * @property {number | null} gamepadIndex Null for keyboard and mouse.
 * @property {number} selectedRow Ability row focused by the controller, or the colour row.
 * @property {boolean} ready
 * @property {number} colourIndex
 * @property {AbilityTypeName[]} abilities
 * @property {number} joinElapsed
 * @property {number} readyElapsed
 * @property {number} hoverAmount
 */

/**
 * A control under the mouse.
 *
 * @typedef {{ type: "join"; slot: number }
 *   | { type: "ready"; slot: number }
 *   | { type: "unready"; slot: number }
 *   | { type: "colour"; slot: number; direction: -1 | 1 }
 *   | { type: "ability"; slot: number; row: number; direction: -1 | 0 | 1 }
 *   | { type: "start" }} SelectControl
 */

/**
 * @param {SelectControl} control Control to identify.
 * @returns {string} Stable key, used to tell when the pointer moves controls.
 */
const controlKey = (control) => {
	if (control.type === "ability") {
		return `ability:${control.slot}:${control.row}:${control.direction}`;
	}
	if (control.type === "colour") {
		return `colour:${control.slot}:${control.direction}`;
	}

	if ("slot" in control) {
		return `${control.type}:${control.slot}`;
	}

	return control.type;
};

/**
 * The lobby for up to four local players. A player's card grows out of their
 * join box, the header previews what is hovered, and readied players collapse
 * into compact faces while START waits at the top.
 */
export default class AbilitySelectState extends State {
	/** Seconds the background has been drifting. */
	elapsed = 0;

	/** Seconds since the join buttons started appearing. */
	introElapsed = 0;

	/** Seconds since a start or back action began. */
	outroElapsed = 0;

	/** Seconds since START began appearing. */
	startElapsed = 0;

	/** Runs once every control has slid off the bottom. */
	/** @type {(() => void) | undefined} */
	pendingAction;

	/** @type {AbilitySelectSlot[]} */
	slots = [];

	/** Seconds left on each ability icon's swap pop, by slot and row. */
	/** @type {number[][]} */
	abilityPops = [];

	/** @type {SelectControl | null} */
	hoveredControl = null;

	/** Key of hoveredControl, so Menu Tap only plays on a new control. */
	hoveredControlKey = "";

	/** Slot indices in the order players joined, newest last. */
	/** @type {number[]} */
	joinOrder = [];

	/** Slot sliding back out after Escape, or null. */
	/** @type {number | null} */
	leavingSlot = null;

	/** Seconds since the leaving slot began sliding out. */
	leaveElapsed = 0;

	/** Slot reverting from its READY! chip back to its card, or null. */
	/** @type {number | null} */
	unreadySlot = null;

	/** Seconds since the ready card began reverting to its ability card. */
	unreadyElapsed = 0;

	/** Starts a fresh lobby every time the screen is entered. */
	enter() {
		this.elapsed = 0;
		this.introElapsed = 0;
		this.outroElapsed = 0;
		this.startElapsed = 0;
		this.pendingAction = undefined;
		this.hoveredControl = null;
		this.hoveredControlKey = "";
		this.joinOrder = [];
		this.leavingSlot = null;
		this.leaveElapsed = 0;
		this.unreadySlot = null;
		this.unreadyElapsed = 0;
		this.slots = Array.from(
			{ length: MAX_PLAYERS },
			/** Initialize one unjoined lobby slot. */ (_, index) => ({
				index,
				joined: false,
				gamepadIndex: null,
				selectedRow: 0,
				ready: false,
				colourIndex: index % PLAYER_COLOURS.length,
				abilities: [
					...(DEFAULT_ABILITY_SETS[index] ?? DEFAULT_ABILITY_SETS[0]),
				],
				joinElapsed: 0,
				readyElapsed: 0,
				hoverAmount: 0,
			}),
		);
		this.abilityPops = Array.from(
			{ length: MAX_PLAYERS },
			/** Initialize one pop timer for each ability row in the slot. */ () => [
				0, 0, 0,
			],
		);
		setCursor(this.game, CursorName.None);
	}

	/** The next state should get the normal cursor back. */
	exit() {
		setCursor(this.game, CursorName.Default);
		super.exit();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.elapsed += dt;
		this.introElapsed = Math.min(this.introElapsed + dt, INTRO_TOTAL);
		if (!this.pendingAction) this.removeDisconnectedPlayers();

		this.abilityPops.forEach(
			/** Advance the ability pop timers for one slot. */ (pops) => {
				for (let row = 0; row < pops.length; row += 1) {
					pops[row] = Math.max(0, pops[row] - dt);
				}
			},
		);

		if (this.leavingSlot !== null) {
			this.leaveElapsed += dt;

			if (this.leaveElapsed >= JOIN_DURATION) {
				this.resetSlot(this.leavingSlot);
				this.leavingSlot = null;
				this.leaveElapsed = 0;
			}
		}

		if (this.unreadySlot !== null) {
			this.unreadyElapsed += dt;

			if (this.unreadyElapsed >= READY_DURATION) {
				const slot = this.slots[this.unreadySlot];
				slot.ready = false;
				slot.readyElapsed = 0;
				this.unreadySlot = null;
				this.unreadyElapsed = 0;
			}
		}

		this.slots.forEach(
			/** Advance lobby animation timers for one slot. */ (slot) => {
				if (slot.joined) {
					slot.joinElapsed = Math.min(slot.joinElapsed + dt, JOIN_DURATION);
				}

				if (slot.ready) {
					slot.readyElapsed = Math.min(slot.readyElapsed + dt, READY_DURATION);
				}

				const isHovered =
					this.hoveredControl?.type === "join" &&
					this.hoveredControl.slot === slot.index;
				const target = isHovered && !this.pendingAction ? 1 : 0;
				const step = dt / HOVER_DURATION;

				slot.hoverAmount =
					target > slot.hoverAmount
						? Math.min(target, slot.hoverAmount + step)
						: Math.max(target, slot.hoverAmount - step);
			},
		);

		const showStart =
			this.areAllJoinedReady() &&
			!this.pendingAction &&
			this.leavingSlot === null &&
			this.unreadySlot === null;
		this.startElapsed = Math.min(
			Math.max(this.startElapsed + (showStart ? dt : -dt), 0),
			START_DURATION,
		);

		if (this.pendingAction) {
			this.outroElapsed += dt;

			if (this.outroElapsed >= OUTRO_TOTAL) {
				const action = this.pendingAction;
				this.pendingAction = undefined;
				action();
				return;
			}

			setCursor(this.game, CursorName.None);
			return;
		}

		if (this.introElapsed < INTRO_TOTAL) {
			this.hoveredControl = null;
			this.hoveredControlKey = "";
			setCursor(this.game, CursorName.None);
			return;
		}

		// A leaving card still needs its last call to update before it resets,
		// but the lobby takes no input until it has gone. A ready card going
		// back to its ability card waits the same way.
		if (
			(this.leavingSlot !== null && this.leaveElapsed > 0) ||
			this.unreadySlot !== null
		) {
			this.hoveredControl = null;
			this.hoveredControlKey = "";
			setCursor(this.game, CursorName.None);
			return;
		}

		const { input } = this.game;

		if (input.isKeyPressed(Input.KEYS.ESCAPE)) {
			this.leaveLobby();
			return;
		}

		this.updateControllers();
		if (
			this.pendingAction ||
			this.leavingSlot !== null ||
			this.unreadySlot !== null ||
			this.slots.some(
				/** Check whether any joined card is still entering. */ (slot) =>
					slot.joined && slot.joinElapsed < JOIN_DURATION,
			)
		) {
			return;
		}

		const mouse = input.getMousePosition();
		const control = this.controlAt(mouse);
		const key = control ? controlKey(control) : "";

		if (control && key !== this.hoveredControlKey) {
			this.game.sounds.play(SoundName.MenuTap);
		}

		this.hoveredControl = control;
		this.hoveredControlKey = key;
		setCursor(this.game, CursorName.None);

		if (input.isMouseButtonPressed(Input.MOUSE.LEFT) && control) {
			this.activate(control);
		}
	}

	/** Removes unplugged controllers so their slots are available to join again. */
	removeDisconnectedPlayers() {
		for (const slot of this.slots) {
			if (
				slot.gamepadIndex === null ||
				this.game.controller.isConnected(slot.gamepadIndex)
			) {
				continue;
			}
			this.resetSlot(slot.index);
			if (this.leavingSlot === slot.index) this.leavingSlot = null;
			if (this.unreadySlot === slot.index) this.unreadySlot = null;
		}
	}

	/** @returns {boolean} Whether the shared keyboard and mouse can still join. */
	canJoinWithKeyboard() {
		return !this.slots.some(
			/** Find whether a joined slot already uses keyboard and mouse. */
			(slot) => slot.joined && slot.gamepadIndex === null,
		);
	}

	/** Leaves one slot available for keyboard and mouse. */
	canJoinWithController() {
		return (
			this.slots.filter(
				/** Count the slots assigned to controllers. */ (slot) =>
					slot.gamepadIndex !== null,
			).length <
			MAX_PLAYERS - 1
		);
	}

	/** Each controller joins and edits its own card through its browser index. */
	updateControllers() {
		const { controller } = this.game;

		for (const index of controller.indices) {
			const slot = this.slots.find(
				/** Find the lobby slot that owns this controller. */ (slot) =>
					slot.gamepadIndex === index,
			);
			if (!slot) {
				const empty = this.slots.find(
					/** Find the first available slot. */ (slot) => !slot.joined,
				);
				if (
					empty &&
					this.canJoinWithController() &&
					controller.isButtonPressed(index, GamepadButton.A)
				) {
					this.joinSlot(empty, index);
				}
				continue;
			}

			if (slot.joinElapsed < JOIN_DURATION) continue;

			if (controller.isButtonPressed(index, GamepadButton.B)) {
				this.backFromSlot(slot.index);
				return;
			}

			if (!slot.ready) this.updateControllerCard(slot, index);
		}

		if (
			this.areAllJoinedReady() &&
			this.slots.some(
				/** Accept Start from any joined controller. */
				({ gamepadIndex }) =>
					gamepadIndex !== null &&
					controller.isButtonPressed(gamepadIndex, GamepadButton.Start),
			)
		) {
			this.activate({ type: "start" });
		} else if (
			this.joinOrder.length === 0 &&
			controller.isAnyButtonPressed(GamepadButton.B)
		) {
			this.leaveLobby();
		}
	}

	/**
	 * @param {AbilitySelectSlot} slot
	 * @param {number} index The controller that owns this card.
	 */
	updateControllerCard(slot, index) {
		const { controller, sounds } = this.game;
		if (controller.isButtonPressed(index, GamepadButton.A)) {
			this.activate({ type: "ready", slot: slot.index });
			return;
		}

		const rowCount = slot.abilities.length + 1;
		if (controller.isButtonPressed(index, GamepadButton.DpadUp)) {
			slot.selectedRow = (slot.selectedRow + rowCount - 1) % rowCount;
			sounds.play(SoundName.MenuTap);
		} else if (controller.isButtonPressed(index, GamepadButton.DpadDown)) {
			slot.selectedRow = (slot.selectedRow + 1) % rowCount;
			sounds.play(SoundName.MenuTap);
		}

		const direction = controller.isButtonPressed(index, GamepadButton.DpadLeft)
			? -1
			: controller.isButtonPressed(index, GamepadButton.DpadRight)
				? 1
				: 0;
		if (direction === 0) return;

		if (slot.selectedRow === slot.abilities.length) {
			this.activate({ type: "colour", slot: slot.index, direction });
		} else {
			this.cycleAbility(slot.index, slot.selectedRow, direction);
		}
	}

	/**
	 * Whether another joined player already uses a colour.
	 *
	 * @param {number} colourIndex The colour to check.
	 * @param {number} exceptSlot The slot that wants the colour.
	 * @returns {boolean} Whether another joined slot has that colour.
	 */
	isColourTaken(colourIndex, exceptSlot) {
		return this.slots.some(
			/** Find another joined slot using the same colour. */ (other) =>
				other.index !== exceptSlot &&
				other.joined &&
				other.colourIndex === colourIndex,
		);
	}

	/**
	 * @param {AbilitySelectSlot} slot An empty player slot.
	 * @param {number | null} gamepadIndex The joining controller, or null for mouse and keyboard.
	 */
	joinSlot(slot, gamepadIndex) {
		slot.joined = true;
		slot.gamepadIndex = gamepadIndex;
		if (this.isColourTaken(slot.colourIndex, slot.index)) {
			const count = PLAYER_COLOURS.length;
			for (let offset = 1; offset < count; offset += 1) {
				const candidate = (slot.colourIndex + offset) % count;
				if (!this.isColourTaken(candidate, slot.index)) {
					slot.colourIndex = candidate;
					break;
				}
			}
		}
		this.joinOrder.push(slot.index);
		this.hoveredControl = null;
		this.hoveredControlKey = "";
		this.game.sounds.play(SoundName.Accept);
	}

	/**
	 * @param {Point} mouse Mouse position.
	 * @returns {SelectControl | null} The control under the mouse, if any.
	 */
	controlAt(mouse) {
		if (
			this.startElapsed >= START_VISIBLE &&
			this.areAllJoinedReady() &&
			isOverButton(mouse, START_AREA)
		) {
			return { type: "start" };
		}

		for (const slot of this.slots) {
			if (!slot.joined) {
				if (
					this.canJoinWithKeyboard() &&
					isOverButton(mouse, joinArea(slot.index))
				) {
					return { type: "join", slot: slot.index };
				}

				continue;
			}

			if (slot.ready) {
				if (
					slot.readyElapsed >= READY_DURATION &&
					isOverButton(mouse, readyCardArea(slot.index))
				) {
					return { type: "unready", slot: slot.index };
				}

				continue;
			}

			if (isOverButton(mouse, readyArea(slot.index))) {
				return { type: "ready", slot: slot.index };
			}

			for (const direction of /** @type {const} */ ([-1, 1])) {
				if (
					isOverButton(mouse, arrowArea(slot.index, COLOUR_CENTRE_Y, direction))
				) {
					return { type: "colour", slot: slot.index, direction };
				}
			}

			for (let row = 0; row < slot.abilities.length; row += 1) {
				if (!isOverButton(mouse, abilityRowArea(slot.index, row))) {
					continue;
				}

				if (isOverButton(mouse, abilityArea(slot.index, row, -1))) {
					return { type: "ability", slot: slot.index, row, direction: -1 };
				}

				if (isOverButton(mouse, abilityArea(slot.index, row, 1))) {
					return { type: "ability", slot: slot.index, row, direction: 1 };
				}

				return { type: "ability", slot: slot.index, row, direction: 0 };
			}
		}

		return null;
	}

	/**
	 * @param {SelectControl} control The clicked control.
	 * @returns {void}
	 */
	activate(control) {
		if (control.type === "start") {
			this.game.sounds.play(SoundName.Collect5);
			const match = this.buildMatchProps();
			this.beginOutro(
				/** Start the match after the outro if the joined slots are still valid. */ () => {
					this.removeDisconnectedPlayers();
					if (match.players.length !== this.joinOrder.length) {
						this.introElapsed = 0;
						this.startElapsed = 0;
						return;
					}
					this.game.music.stop();
					this.game.stateMachine.change(StateName.RoundSetup, match);
				},
			);
			return;
		}

		const slot = this.slots[control.slot];

		if (!slot) {
			return;
		}

		if (control.type === "join") {
			this.joinSlot(slot, null);
			return;
		}

		if (control.type === "ready") {
			slot.ready = true;
			slot.readyElapsed = 0;
			this.hoveredControl = null;
			this.hoveredControlKey = "";
			this.game.sounds.play(SoundName.Accept);
			return;
		}

		if (control.type === "unready") {
			slot.ready = false;
			slot.readyElapsed = 0;
			slot.joinElapsed = 0;
			this.hoveredControl = null;
			this.hoveredControlKey = "";
			this.game.sounds.play(SoundName.MenuTap);
			return;
		}

		if (control.type === "colour") {
			const count = PLAYER_COLOURS.length;
			let next = slot.colourIndex;
			for (let step = 0; step < count; step += 1) {
				next = (next + control.direction + count) % count;
				if (!this.isColourTaken(next, slot.index)) {
					break;
				}
			}
			slot.colourIndex = next;
			this.game.sounds.play(SoundName.Accept);
			return;
		}

		if (
			control.direction === 0 &&
			!isOverButton(
				this.game.input.getMousePosition(),
				abilityArea(control.slot, control.row, 0),
			)
		) {
			return;
		}

		this.cycleAbility(control.slot, control.row, control.direction);
	}

	/**
	 * Moves one of a player's three abilities through the fixed pool.
	 *
	 * @param {number} slot Slot.
	 * @param {number} row Ability row from 0 to 2.
	 * @param {-1 | 0 | 1} direction -1 back, 1 forward, 0 icon click (forward).
	 * @returns {void}
	 */
	cycleAbility(slot, row, direction) {
		const player = this.slots[slot];

		if (!player || player.ready) {
			return;
		}

		const step = direction === 0 ? 1 : direction;
		const current = ABILITY_ORDER.indexOf(player.abilities[row]);
		const next = (current + step + ABILITY_ORDER.length) % ABILITY_ORDER.length;

		player.abilities[row] = ABILITY_ORDER[next];
		this.abilityPops[slot][row] = ABILITY_POP_DURATION;
		this.game.sounds.play(SoundName.MenuClickLoud);
	}

	/**
	 * @returns {boolean} Whether at least one player joined and all joined players are ready.
	 */
	areAllJoinedReady() {
		const joined = this.slots.filter(
			/** Keep joined slots that can take part in the match. */
			(slot) =>
				slot.joined &&
				slot.index !== this.leavingSlot &&
				slot.index !== this.unreadySlot,
		);

		return (
			joined.length > 0 &&
			joined.every(
				/** Require every joined slot to be ready. */ (slot) => slot.ready,
			)
		);
	}

	/**
	 * Builds the match data from whichever slots joined.
	 *
	 * @returns {MatchProps} The players, their scores and the first map.
	 */
	buildMatchProps() {
		const players = this.slots
			.filter(
				/** Keep only players who joined the lobby. */ (slot) => slot.joined,
			)
			.map(
				/** Convert one lobby slot into a match player. */ (slot) => ({
					index: slot.index,
					colour: PLAYER_COLOURS[slot.colourIndex].hex,
					...(slot.gamepadIndex === null
						? { inputDevice: InputDevice.Keyboard }
						: {
								inputDevice: InputDevice.Gamepad,
								gamepadIndex: slot.gamepadIndex,
							}),
					abilities: [...slot.abilities],
				}),
			);

		return {
			players,
			scores: Array.from(
				{ length: MAX_PLAYERS },
				/** Start each player's score at zero. */ () => 0,
			),
			mapIndex: 0,
		};
	}

	/**
	 * Starts the screen's exit animation, then runs the action.
	 *
	 * @param {() => void} action What happens once the controls are gone.
	 * @returns {void}
	 */
	beginOutro(action) {
		this.pendingAction = action;
		this.outroElapsed = 0;
		this.hoveredControl = null;
		this.hoveredControlKey = "";
		setCursor(this.game, CursorName.None);
	}

	/**
	 * Escape puts a readied player back on their ability card first, then
	 * slides the newest player back out, and finally leaves the empty lobby.
	 *
	 * @returns {void}
	 */
	leaveLobby() {
		const newest = this.joinOrder[this.joinOrder.length - 1];

		if (newest === undefined) {
			this.game.sounds.play(SoundName.AcceptReverse);
			this.beginOutro(
				/** Return to the title screen when nobody is left in the lobby. */ () =>
					this.game.stateMachine.change(StateName.TitleScreen),
			);
			return;
		}

		this.backFromSlot(newest);
	}

	/** @param {number} index The player whose ready or joined status should be undone. */
	backFromSlot(index) {
		this.game.sounds.play(SoundName.AcceptReverse);
		this.hoveredControl = null;
		this.hoveredControlKey = "";
		setCursor(this.game, CursorName.None);

		if (this.slots[index].ready) {
			this.unreadySlot = index;
			this.unreadyElapsed = 0;
			return;
		}

		this.leavingSlot = index;
		this.leaveElapsed = 0;
	}

	/**
	 * Puts a slot back to its empty click-to-join state.
	 *
	 * @param {number} index Slot.
	 * @returns {void}
	 */
	resetSlot(index) {
		const slot = this.slots[index];

		if (!slot) {
			return;
		}

		this.joinOrder = this.joinOrder.filter(
			/** Remove the departing slot from the join order. */ (joined) =>
				joined !== index,
		);
		slot.joined = false;
		slot.gamepadIndex = null;
		slot.selectedRow = 0;
		slot.ready = false;
		slot.abilities = [
			...(DEFAULT_ABILITY_SETS[index] ?? DEFAULT_ABILITY_SETS[0]),
		];
		slot.colourIndex = index % PLAYER_COLOURS.length;
		slot.joinElapsed = 0;
		slot.readyElapsed = 0;
		slot.hoverAmount = 0;
		this.abilityPops[index] = [0, 0, 0];
	}

	/**
	 * How far one slot's join button or card has moved during the screen intro
	 * or outro, and how visible it is.
	 *
	 * @param {number} index Slot.
	 * @param {number} baseY Resting top edge of the control.
	 * @returns {{ y: number; alpha: number }} Offset and opacity.
	 */
	elementOffset(index, baseY) {
		if (this.pendingAction) {
			const delay = index * OUTRO_STAGGER;
			const progress = Easing.easeInQuad(
				Math.min(Math.max(this.outroElapsed - delay, 0), OUTRO_DURATION),
				0,
				1,
				OUTRO_DURATION,
			);

			return {
				y: progress * (CANVAS_HEIGHT + 80 - baseY),
				alpha: 1 - progress,
			};
		}

		const delay = index * INTRO_STAGGER;
		const progress = Easing.easeOutQuad(
			Math.min(Math.max(this.introElapsed - delay, 0), INTRO_DURATION),
			0,
			1,
			INTRO_DURATION,
		);

		return { y: -(1 - progress) * INTRO_DISTANCE, alpha: progress };
	}

	/**
	 * @returns {number} How visible the ready cards and START pill are during the outro.
	 */
	outroFade() {
		if (!this.pendingAction) {
			return 1;
		}

		return Math.max(0, 1 - this.outroElapsed / OUTRO_DURATION);
	}

	/**
	 * @param {AbilitySelectSlot} slot Slot whose card is joining.
	 * @returns {number} 0 before it appears, 1 once it has settled.
	 */
	joinProgress(slot) {
		return Easing.easeOutQuad(
			Math.min(slot.joinElapsed, JOIN_DURATION),
			0,
			1,
			JOIN_DURATION,
		);
	}

	/**
	 * @param {AbilitySelectSlot} slot Ready slot.
	 * @returns {number} 0 at the click, 1 once its compact chip has arrived.
	 */
	readyProgress(slot) {
		return Easing.easeInOutQuad(
			Math.min(slot.readyElapsed, READY_DURATION),
			0,
			1,
			READY_DURATION,
		);
	}

	/**
	 * @param {AbilitySelectSlot} slot Slot sliding back out.
	 * @returns {number} 0 at the Escape, 1 once it has left.
	 */
	leaveProgress(slot) {
		if (this.leavingSlot !== slot.index) {
			return 0;
		}

		return Easing.easeInQuad(
			Math.min(this.leaveElapsed, JOIN_DURATION),
			0,
			1,
			JOIN_DURATION,
		);
	}

	/**
	 * @param {AbilitySelectSlot} slot Slot reverting to its card.
	 * @returns {number} 0 at the Escape, 1 once its card is back.
	 */
	unreadyProgress(slot) {
		if (this.unreadySlot !== slot.index) {
			return 0;
		}

		return Easing.easeInOutQuad(
			Math.min(this.unreadyElapsed, READY_DURATION),
			0,
			1,
			READY_DURATION,
		);
	}

	/**
	 * @param {AbilitySelectSlot} slot Card to label.
	 * @returns {string} What the card's header previews.
	 */
	headerText(slot) {
		if (slot.ready) {
			return "READY!";
		}

		const control = this.hoveredControl;

		if (control?.type === "ability" && control.slot === slot.index) {
			return ABILITY_LABELS[slot.abilities[control.row]];
		}

		if (control?.type === "colour" && control.slot === slot.index) {
			return PLAYER_COLOURS[slot.colourIndex].name.toUpperCase();
		}

		if (slot.gamepadIndex !== null) {
			return slot.selectedRow < slot.abilities.length
				? ABILITY_LABELS[slot.abilities[slot.selectedRow]]
				: PLAYER_COLOURS[slot.colourIndex].name.toUpperCase();
		}

		return "COLOR";
	}

	/**
	 * @param {number} slot Slot.
	 * @param {number} row Ability row.
	 * @param {-1 | 0 | 1} part Which control.
	 * @returns {boolean} Whether that control is under the mouse.
	 */
	isHovered(slot, row, part) {
		return (
			this.hoveredControl?.type === "ability" &&
			this.hoveredControl.slot === slot &&
			this.hoveredControl.row === row &&
			this.hoveredControl.direction === part
		);
	}

	/**
	 * @param {number} slot Slot whose check button may be hovered.
	 * @returns {boolean} Whether the check button is under the mouse.
	 */
	isCheckHovered(slot) {
		return (
			this.hoveredControl?.type === "ready" && this.hoveredControl.slot === slot
		);
	}

	/**
	 * @param {number} slot Slot whose ready card may be hovered.
	 * @returns {boolean} Whether the ready card is under the mouse.
	 */
	isReadyCardHovered(slot) {
		return (
			this.hoveredControl?.type === "unready" &&
			this.hoveredControl.slot === slot
		);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		renderMenuBackground(
			context,
			this.game.images.get(ImageName.TitleClouds),
			this.elapsed,
		);

		this.slots.forEach(
			/** Draw one player card in the lobby. */ (slot) => {
				if (slot.ready) {
					if (slot.readyElapsed < READY_DURATION) {
						this.renderCard(context, slot);
					} else if (this.unreadySlot === slot.index) {
						this.renderCard(context, slot, this.unreadyProgress(slot));
					}

					this.renderReadyCard(context, slot);
				} else if (slot.joined) {
					this.renderCard(context, slot);
				} else {
					this.renderJoinButton(context, slot);
				}
			},
		);

		if (this.startElapsed > 0) {
			this.renderStart(context);
		}

		renderMenuText(context, "LOCAL GAME", 1155, 42, {
			size: 27,
			fill: "#155f94",
			letterSpacing: 3.5,
			stretch: 1,
			weight: 0,
			squish: 0.92,
		});

		this.renderHint(context);
		const keyboardSlot = this.slots.find(
			(slot) => slot.joined && slot.gamepadIndex === null,
		);
		renderCursor(
			this.game,
			context,
			keyboardSlot ? PLAYER_COLOURS[keyboardSlot.colourIndex].hex : undefined,
		);
	}

	/**
	 * Draws the empty slot's clickable join square.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Empty slot.
	 * @returns {void}
	 */
	renderJoinButton(context, slot) {
		const element = this.elementOffset(slot.index, JOIN_Y);

		if (element.alpha <= 0) {
			return;
		}

		const area = joinArea(slot.index);
		const hover = slot.hoverAmount;
		const fill =
			hover < 0.5
				? mixColour(BLUE.fill, TAN.fill, hover * 2)
				: mixColour(TAN.fill, ORANGE.fill, (hover - 0.5) * 2);
		const border =
			hover < 0.5
				? mixColour(BLUE.border, TAN.border, hover * 2)
				: mixColour(TAN.border, ORANGE.border, (hover - 0.5) * 2);
		const text = hover > 0.55 ? ORANGE.text : BLUE.text;
		const x = area.x;
		const y = area.y + element.y;

		context.save();
		context.globalAlpha = element.alpha;
		context.beginPath();
		context.roundRect(x, y, JOIN_SIZE, JOIN_SIZE, JOIN_RADIUS);
		context.fillStyle = fill;
		context.fill();
		context.lineWidth = 6;
		context.lineJoin = "round";
		context.strokeStyle = border;
		context.stroke();

		renderMenuText(
			context,
			this.canJoinWithController()
				? this.canJoinWithKeyboard()
					? "CLICK OR"
					: "PRESS A"
				: "CLICK",
			area.x + JOIN_SIZE / 2,
			y + 70,
			{
				size: 26,
				fill: text,
				letterSpacing: 2,
				stretch: 1,
				weight: 0,
				squish: 0.92,
			},
		);
		renderMenuText(
			context,
			this.canJoinWithKeyboard() && this.canJoinWithController()
				? "PRESS A"
				: "TO JOIN",
			area.x + JOIN_SIZE / 2,
			y + 108,
			{
				size: 26,
				fill: text,
				letterSpacing: 2,
				stretch: 1,
				weight: 0,
				squish: 0.92,
			},
		);
		context.restore();
	}

	/**
	 * Draws a joined player's card. The card drops in from the top cloud and
	 * shrinks away when the player readies.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 * @param {number} [opacity=1] Extra fade, used when a ready card comes back.
	 * @returns {void}
	 */
	renderCard(context, slot, opacity = 1) {
		const join =
			this.leavingSlot === slot.index
				? 1 - this.leaveProgress(slot)
				: this.joinProgress(slot);
		const element = this.elementOffset(slot.index, CARD_Y);
		const readyFade =
			slot.ready && this.unreadySlot !== slot.index
				? Math.max(0, 1 - slot.readyElapsed / 0.15)
				: 1;
		const alpha = element.alpha * readyFade * opacity;

		if (alpha <= 0) {
			return;
		}

		const x = columnX(slot.index);
		const slide = element.y - (1 - join) * (CARD_BOTTOM + 60);

		context.save();
		context.globalAlpha = alpha;
		context.translate(0, slide);

		this.drawInputHeader(context, slot);

		context.beginPath();
		context.roundRect(x, CARD_Y, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS);
		context.fillStyle = CARD_FILL;
		context.fill();
		context.lineWidth = slot.ready ? 7 : 6;
		context.lineJoin = "round";
		context.strokeStyle = CARD_BORDER;
		context.stroke();

		context.save();
		context.beginPath();
		context.roundRect(x, CARD_Y, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS);
		context.clip();
		this.drawCardContent(context, slot);
		context.restore();

		this.drawCheck(context, slot);

		context.restore();
	}

	/**
	 * Draws the card's header, colour choices, ability slots and avatar.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 * @returns {void}
	 */
	drawCardContent(context, slot) {
		const centreX = columnCentre(slot.index);

		renderMenuText(context, this.headerText(slot), centreX, HEADER_Y, {
			size: 24,
			fill: CARD_TEXT,
			letterSpacing: 2,
			stretch: 1,
			weight: 0,
			squish: 0.92,
		});

		this.drawTeamIcon(context, slot);
		slot.abilities.forEach(
			/** Draw the ability control for one row. */ (ability, row) => {
				this.drawAbilityRow(context, slot, ability, row);
			},
		);
		this.drawAvatar(context, slot);
		this.drawColourArrows(context, slot);
	}

	/**
	 * Draws the three-player team emblem under the header.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 * @returns {void}
	 */
	drawTeamIcon(context, slot) {
		const graphic = this.game.images.get(ImageName.SelectComponents);

		if (!graphic) {
			return;
		}

		const frame = SELECT_COMPONENT_FRAMES.team;
		const width = TEAM_WIDTH;
		const height = width * (frame.height / frame.width);

		drawTinted(
			context,
			graphic.image,
			frame,
			CARD_BORDER,
			columnCentre(slot.index) - width / 2,
			TEAM_TOP,
			width,
			height,
		);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 */
	drawColourArrows(context, slot) {
		const focused =
			!slot.ready &&
			slot.gamepadIndex !== null &&
			slot.selectedRow === slot.abilities.length;

		if (!focused && !this.isColourRowHovered(slot)) {
			return;
		}

		for (const direction of /** @type {const} */ ([-1, 1])) {
			const { x, width } = arrowArea(slot.index, COLOUR_CENTRE_Y, direction);
			const hovered =
				this.hoveredControl?.type === "colour" &&
				this.hoveredControl.slot === slot.index &&
				this.hoveredControl.direction === direction;
			this.drawChevron(
				context,
				x + width / 2,
				COLOUR_CENTRE_Y,
				direction,
				hovered,
			);
		}
	}

	/**
	 * @param {AbilitySelectSlot} slot Slot whose avatar or colour arrows may be under the pointer.
	 * @returns {boolean} Whether the pointer is on the colour row.
	 */
	isColourRowHovered(slot) {
		const mouse = this.game.input.getMousePosition();

		return (
			mouse.x >= columnX(slot.index) &&
			mouse.x <= columnX(slot.index) + CARD_WIDTH &&
			Math.abs(mouse.y - COLOUR_CENTRE_Y) <= ARROW_HIT_HEIGHT / 2
		);
	}

	/**
	 * Draws one ability row with its arrows, circular icon well and icon.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 * @param {AbilityTypeName} ability Ability shown in this row.
	 * @param {number} row Row from 0 to 2.
	 * @returns {void}
	 */
	drawAbilityRow(context, slot, ability, row) {
		const x = columnX(slot.index);
		const centreX = columnCentre(slot.index);
		const centreY = SLOT_CENTRES[row];
		const rowHovered =
			this.hoveredControl?.type === "ability" &&
			this.hoveredControl.slot === slot.index &&
			this.hoveredControl.row === row;
		const rowFocused =
			!slot.ready && slot.gamepadIndex !== null && slot.selectedRow === row;

		context.save();
		context.beginPath();
		context.arc(centreX, centreY, SLOT_RADIUS, 0, Math.PI * 2);
		context.lineWidth = 6;
		context.strokeStyle = rowFocused ? ORANGE.fill : WELL_BORDER;
		context.stroke();
		context.restore();

		const pop = this.abilityPops[slot.index][row] / ABILITY_POP_DURATION;
		this.drawAbilityIcon(
			context,
			ability,
			centreX,
			centreY,
			SLOT_ICON_SIZE * (1 + pop * 0.1),
		);

		if (rowHovered || rowFocused) {
			this.drawChevron(
				context,
				x + ARROW_CENTRE,
				centreY,
				-1,
				this.isHovered(slot.index, row, -1),
			);
			this.drawChevron(
				context,
				x + CARD_WIDTH - ARROW_CENTRE,
				centreY,
				1,
				this.isHovered(slot.index, row, 1),
			);
			return;
		}

		this.drawAbilityKey(context, x + 20, centreY, row);
	}

	/**
	 * Draws the three-dot button icon that marks an ability row. Each row
	 * has its own cluster, and the cycle arrows replace it while hovered.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} x Left edge of the icon.
	 * @param {number} centreY Row centre.
	 * @param {number} row Ability row from 0 to 2.
	 * @returns {void}
	 */
	drawAbilityKey(context, x, centreY, row) {
		const graphic = this.game.images.get(ImageName.SelectComponents);
		const frame = SELECT_COMPONENT_FRAMES.abilityKeys[row];

		if (!graphic || !frame) {
			return;
		}

		const width = 32;
		const height = width * (frame.height / frame.width);

		drawTinted(
			context,
			graphic.image,
			frame,
			CARD_BORDER,
			x,
			centreY - height / 2,
			width,
			height,
		);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} x Arrow centre.
	 * @param {number} y Arrow centre.
	 * @param {-1 | 1} direction -1 points left, 1 points right.
	 * @param {boolean} isHovered Whether the pointer is over this arrow.
	 * @returns {void}
	 */
	drawChevron(context, x, y, direction, isHovered) {
		const graphic = this.game.images.get(ImageName.SelectComponents);
		const frame = SELECT_COMPONENT_FRAMES.arrow;

		if (!graphic) {
			return;
		}

		const width = 24;
		const height = 42;

		context.save();
		context.translate(x, y);

		if (direction > 0) {
			context.scale(-1, 1);
		}

		drawTinted(
			context,
			graphic.image,
			frame,
			isHovered ? "#ffffff" : CARD_BORDER,
			-width / 2,
			-height / 2,
			width,
			height,
		);
		context.restore();
	}

	/**
	 * Crops one ability icon from the sheet and fits it in a square.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilityTypeName} ability Ability to draw.
	 * @param {number} centreX Destination centre.
	 * @param {number} centreY Destination centre.
	 * @param {number} size Longest side in pixels.
	 * @returns {void}
	 */
	drawAbilityIcon(context, ability, centreX, centreY, size) {
		const frame = ABILITY_ICON_FRAMES[ability];
		const graphic = this.game.images.get(ImageName.AbilityIcons);

		if (!frame || !graphic) {
			return;
		}

		const scale = Math.min(size / frame.width, size / frame.height);
		const width = frame.width * scale;
		const height = frame.height * scale;

		context.drawImage(
			graphic.image,
			frame.x,
			frame.y,
			frame.width,
			frame.height,
			centreX - width / 2,
			centreY - height / 2,
			width,
			height,
		);
	}

	/**
	 * Draws the blue input badge above a card with the keyboard-and-mouse art
	 * from MouseIndicators.png. The circle is drawn behind the card so its lower
	 * arc is covered by the card's top edge, and the device icons sit across it.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 * @returns {void}
	 */
	drawInputHeader(context, slot) {
		const centreX = columnCentre(slot.index);
		const graphic = this.game.images.get(ImageName.InputIcons);

		context.save();
		context.beginPath();
		context.arc(centreX, INPUT_HEADER_Y, INPUT_HEADER_RADIUS, 0, Math.PI * 2);
		context.fillStyle = CARD_FILL;
		context.fill();
		context.lineWidth = 6;
		context.strokeStyle = CARD_BORDER;
		context.stroke();
		context.restore();

		if (!graphic) {
			return;
		}

		if (slot.gamepadIndex !== null) {
			const controller = INPUT_ICON_FRAMES.controller;
			const height = 62;
			const width = height * (controller.width / controller.height);

			context.drawImage(
				graphic.image,
				controller.x,
				controller.y,
				controller.width,
				controller.height,
				centreX - width / 2,
				INPUT_HEADER_Y - height / 2,
				width,
				height,
			);
			return;
		}

		const { keyboard, mouse } = INPUT_ICON_FRAMES;
		const keyboardHeight =
			INPUT_KEYBOARD_WIDTH * (keyboard.height / keyboard.width);
		const mouseWidth = INPUT_MOUSE_HEIGHT * (mouse.width / mouse.height);
		const groupWidth = INPUT_KEYBOARD_WIDTH + INPUT_ICON_GAP + mouseWidth;
		const left = centreX - groupWidth / 2;

		context.drawImage(
			graphic.image,
			keyboard.x,
			keyboard.y,
			keyboard.width,
			keyboard.height,
			left,
			INPUT_HEADER_Y - keyboardHeight / 2,
			INPUT_KEYBOARD_WIDTH,
			keyboardHeight,
		);

		context.drawImage(
			graphic.image,
			mouse.x,
			mouse.y,
			mouse.width,
			mouse.height,
			left + INPUT_KEYBOARD_WIDTH + INPUT_ICON_GAP,
			INPUT_HEADER_Y - INPUT_MOUSE_HEIGHT / 2,
			mouseWidth,
			INPUT_MOUSE_HEIGHT,
		);
	}

	/**
	 * @returns {SpriteFrameDefinition} The current Bopl idle frame.
	 */
	idleFrame() {
		return BOPL_IDLE_FRAMES[
			Math.floor(this.elapsed * 7) % BOPL_IDLE_FRAMES.length
		];
	}

	/**
	 * Draws the grass-and-rock ground capsule with the smaller Bopl idle sprite
	 * sitting on top of it.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 * @returns {void}
	 */
	drawAvatar(context, slot) {
		const centreX = columnCentre(slot.index);
		const bopl = this.game.images.get(ImageName.PlayerIdle);
		const frame = this.idleFrame();
		const ground = this.game.images.get(ImageName.MediumCapsule);
		const groundTop = AVATAR_GROUND_TOP;

		if (ground) {
			const groundWidth = 230;
			const groundHeight =
				groundWidth * (ground.image.height / ground.image.width);

			context.drawImage(
				ground.image,
				centreX - groundWidth / 2,
				groundTop,
				groundWidth,
				groundHeight,
			);
		}

		if (bopl) {
			const boplWidth = 90;
			const boplHeight = boplWidth * (frame.height / frame.width);

			context.drawImage(
				recolourPlayerImage(bopl.image, PLAYER_COLOURS[slot.colourIndex].hex),
				frame.x,
				frame.y,
				frame.width,
				frame.height,
				centreX - boplWidth / 2,
				groundTop - boplHeight + 6,
				boplWidth,
				boplHeight,
			);
		}
	}

	/**
	 * Draws the readiness check over the bottom edge of the card.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Joined slot.
	 * @returns {void}
	 */
	drawCheck(context, slot) {
		const centreX = columnCentre(slot.index);
		const isHovered = this.isCheckHovered(slot.index);
		const graphic = this.game.images.get(ImageName.SelectComponents);
		const frame = SELECT_COMPONENT_FRAMES.check;
		const scale = isHovered ? 1.12 : 1;

		context.save();
		context.translate(centreX, CARD_BOTTOM);
		context.scale(scale, scale);

		context.beginPath();
		context.arc(0, 0, CHECK_RADIUS, 0, Math.PI * 2);
		context.fillStyle = isHovered ? "#29d6f2" : CARD_FILL;
		context.fill();
		context.lineWidth = 6;
		context.strokeStyle = CARD_BORDER;
		context.stroke();

		if (graphic) {
			context.save();

			if (!isHovered) {
				context.filter = "invert(1)";
			}

			context.drawImage(
				graphic.image,
				frame.x,
				frame.y,
				frame.width,
				frame.height,
				-22,
				-16,
				44,
				34,
			);
			context.restore();
		}

		context.restore();
	}

	/**
	 * Draws the compact READY! card in the player's original join slot. It is a
	 * big cropped Bopl idle face with READY! above it, like the reference.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AbilitySelectSlot} slot Ready slot.
	 * @returns {void}
	 */
	renderReadyCard(context, slot) {
		const progress =
			this.leavingSlot === slot.index
				? 1 - this.leaveProgress(slot)
				: this.unreadySlot === slot.index
					? 1 - this.unreadyProgress(slot)
					: this.readyProgress(slot);
		const alpha = this.outroFade() * progress;

		if (alpha <= 0) {
			return;
		}

		const area = readyCardArea(slot.index);
		const centreX = area.x + area.width / 2;
		const hovered = this.isReadyCardHovered(slot.index);
		const graphic = this.game.images.get(ImageName.EmotingCharacters);
		const frame = READY_BOPL_FRAME;
		const slide = (1 - progress) * -(area.y + area.height + 80);

		context.save();
		context.globalAlpha = alpha;
		context.translate(0, slide);

		context.beginPath();
		context.roundRect(area.x, area.y, area.width, area.height, CARD_RADIUS);
		context.fillStyle = CARD_FILL;
		context.fill();

		context.save();
		context.clip();

		if (graphic) {
			const faceWidth = area.width + 34;
			const faceHeight = faceWidth * (frame.height / frame.width);

			context.drawImage(
				recolourPlayerImage(
					graphic.image,
					PLAYER_COLOURS[slot.colourIndex].hex,
				),
				frame.x,
				frame.y,
				frame.width,
				frame.height,
				centreX - faceWidth / 2,
				area.y + 52,
				faceWidth,
				faceHeight,
			);
		}

		context.restore();

		context.lineWidth = hovered ? 7 : 6;
		context.lineJoin = "round";
		context.strokeStyle = CARD_BORDER;
		context.beginPath();
		context.roundRect(area.x, area.y, area.width, area.height, CARD_RADIUS);
		context.stroke();

		renderMenuText(context, "READY!", centreX, area.y + 28, {
			size: 23,
			fill: CARD_TEXT,
			letterSpacing: 2,
			stretch: 1,
			weight: 0,
			squish: 0.92,
		});
		context.restore();
	}

	/**
	 * Draws the START! pill at the top once every joined player is ready.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderStart(context) {
		const progress = Easing.easeOutQuad(
			Math.min(this.startElapsed, START_DURATION),
			0,
			1,
			START_DURATION,
		);
		const alpha = this.outroFade() * progress;
		const hovered = this.hoveredControl?.type === "start";
		const fill = hovered ? "#27a8e2" : START_FILL;
		const centreX = START_AREA.x + START_AREA.width / 2;
		const centreY = START_AREA.y + START_AREA.height / 2 + (1 - progress) * -24;

		context.save();
		context.globalAlpha = alpha;
		context.translate(centreX, centreY);
		context.scale(0.85 + progress * 0.15, 0.85 + progress * 0.15);
		context.beginPath();
		context.roundRect(
			-START_AREA.width / 2,
			-START_AREA.height / 2,
			START_AREA.width,
			START_AREA.height,
			START_AREA.height / 2,
		);
		context.fillStyle = fill;
		context.fill();
		context.lineWidth = 6;
		context.strokeStyle = CARD_BORDER;
		context.stroke();

		renderMenuText(context, "START!", 0, 2, {
			size: 30,
			fill: CARD_TEXT,
			letterSpacing: 3,
			stretch: 1,
			weight: 0,
			squish: 0.92,
		});
		context.restore();
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderHint(context) {
		context.save();
		context.beginPath();
		context.roundRect(CANVAS_WIDTH / 2 - 320, 690, 640, 26, 13);
		context.fillStyle = HINT_PLATE;
		context.fill();
		context.restore();

		renderMenuText(
			context,
			"D-PAD: EDIT   A: READY   START: PLAY   B / ESC: BACK",
			CANVAS_WIDTH / 2,
			703,
			{
				size: 12,
				fill: "#e1f4ff",
				letterSpacing: 1.1,
				stretch: 1,
				weight: 0,
				squish: 0.92,
			},
		);
	}
}
