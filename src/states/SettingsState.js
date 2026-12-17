import { GamepadButton } from "@lib/Controller.js";
import { Easing } from "@lib/Easing.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { CursorName, ImageName, SoundName, StateName } from "@src/enums.js";
import { isOverButton } from "@src/services/button.js";
import { renderCursor, setCursor } from "@src/services/cursor.js";
import { renderMenuBackground } from "@src/services/menuBackground.js";
import { renderMenuText } from "@src/services/text.js";

const ROW_WIDTH = 620;
const ROW_HEIGHT = 104;
const MUSIC_ROW_Y = 250;
const SFX_ROW_Y = 388;
const ARROW_HIT_WIDTH = 64;
const ARROW_HIT_HEIGHT = 72;
const SAVE_WIDTH = 210;
const SAVE_HEIGHT = 64;
const SAVE_Y = 552;

// The controls slide in from the left one after another, then leave towards
// the bottom starting with the last one. Times are in seconds.
const INTRO_STAGGER = 0.08;
const INTRO_DURATION = 0.5;
const INTRO_TOTAL = INTRO_STAGGER * 2 + INTRO_DURATION;
const OUTRO_STAGGER = 0.08;
const OUTRO_DURATION = 0.42;
const OUTRO_TOTAL = OUTRO_STAGGER * 2 + OUTRO_DURATION;

/** How far off screen the controls start and finish. */
const INTRO_DISTANCE = 60;
const OUTRO_DISTANCE = 40;

/** The title screen's resting and highlighted palettes. */
const BLUE = { fill: "#1898e8", border: "#105890", text: "#155f94" };
const ORANGE = { fill: "#ff9b22", border: "#c97400", text: "#fff8ee" };

/**
 * Where one volume row and its two arrows sit.
 *
 * @typedef {object} VolumeRow
 * @property {"music" | "sfx"} kind
 * @property {string} label
 * @property {ButtonArea} area
 * @property {ButtonArea} downArea
 * @property {ButtonArea} upArea
 */

/**
 * Builds a centred volume row and the clickable areas beside it.
 *
 * @param {"music" | "sfx"} kind Which volume this row changes.
 * @param {string} label Row label, in capitals.
 * @param {number} centreY Middle of the row.
 * @returns {VolumeRow} The row's drawing and hit areas.
 */
const makeRow = (kind, label, centreY) => {
	const x = CANVAS_WIDTH / 2 - ROW_WIDTH / 2;

	return {
		kind,
		label,
		area: {
			x,
			y: centreY - ROW_HEIGHT / 2,
			width: ROW_WIDTH,
			height: ROW_HEIGHT,
		},
		downArea: {
			x: x - ARROW_HIT_WIDTH,
			y: centreY - ARROW_HIT_HEIGHT / 2,
			width: ARROW_HIT_WIDTH,
			height: ARROW_HIT_HEIGHT,
		},
		upArea: {
			x: x + ROW_WIDTH,
			y: centreY - ARROW_HIT_HEIGHT / 2,
			width: ARROW_HIT_WIDTH,
			height: ARROW_HIT_HEIGHT,
		},
	};
};

/** @type {readonly VolumeRow[]} */
const ROWS = [
	makeRow("music", "MUSIC VOL", MUSIC_ROW_Y),
	makeRow("sfx", "SFX VOL", SFX_ROW_Y),
];

const SAVE_BUTTON = {
	label: "SAVE",
	area: {
		x: CANVAS_WIDTH / 2 - SAVE_WIDTH / 2,
		y: SAVE_Y - SAVE_HEIGHT / 2,
		width: SAVE_WIDTH,
		height: SAVE_HEIGHT,
	},
};

/** @type {MenuTextStyle} */
const HEADING_STYLE = {
	size: 52,
	fill: BLUE.text,
	letterSpacing: 4,
	stretch: 1,
	weight: 0,
	squish: 0.92,
};

/** @type {MenuTextStyle} */
const HINT_STYLE = {
	size: 16,
	fill: BLUE.text,
	letterSpacing: 2,
	stretch: 1,
	weight: 0,
	squish: 0.92,
};

/**
 * Music and sound-effect volumes, plus the Save button. Volumes run from 0 to
 * 10; the arrows on either side of each row change them.
 */
export default class SettingsState extends State {
	elapsed = 0;
	musicVolume = 5;
	sfxVolume = 5;
	hoveredRow = -1;

	/** The arrow or button the mouse is over, or null. */
	/** @type {string | null} */
	hoveredControl = null;

	introElapsed = 0;
	outroElapsed = 0;

	/** Work to run once every control has slid out of the bottom. */
	/** @type {(() => void) | undefined} */
	pendingAction;

	/** Loads the volumes the audio services are already using. */
	enter() {
		this.elapsed = 0;
		this.musicVolume = this.toScale(this.game.music.volume);
		this.sfxVolume = this.toScale(this.game.sounds.volume);
		this.introElapsed = 0;
		this.outroElapsed = 0;
		this.pendingAction = undefined;
		this.hoveredRow = -1;
		this.hoveredControl = null;
		setCursor(this.game, CursorName.None);
		this.game.sounds.play(SoundName.FastLowWhoosh);
	}

	/**
	 * @param {number} volume From 0 to 1.
	 * @returns {number} The same volume on the 0 to 10 scale.
	 */
	toScale(volume) {
		return Math.min(10, Math.max(0, Math.round(volume * 10)));
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.elapsed += dt;
		this.introElapsed = Math.min(this.introElapsed + dt, INTRO_TOTAL);

		if (this.pendingAction) {
			this.outroElapsed += dt;

			if (this.outroElapsed >= OUTRO_TOTAL) {
				const action = this.pendingAction;
				this.pendingAction = undefined;
				action();
			}

			return;
		}

		if (this.introElapsed < INTRO_TOTAL) {
			setCursor(this.game, CursorName.None);
			return;
		}

		const { controller, input } = this.game;

		if (
			input.isKeyPressed(Input.KEYS.ESCAPE) ||
			controller.isAnyButtonPressed(GamepadButton.B)
		) {
			this.leave();
			return;
		}

		const mouse = input.getMousePosition();
		const control = this.controlAt(mouse);

		this.hoveredRow = ROWS.findIndex(
			/** Find the settings row under the pointer. */
			(row) =>
				isOverButton(mouse, row.area) ||
				isOverButton(mouse, row.downArea) ||
				isOverButton(mouse, row.upArea),
		);

		if (control && control !== this.hoveredControl) {
			this.game.sounds.play(SoundName.MenuTap);
		}

		this.hoveredControl = control;
		setCursor(this.game, CursorName.None);

		if (!input.isMouseButtonPressed(Input.MOUSE.LEFT)) {
			return;
		}

		if (control === "save") {
			this.leave();
		} else if (control) {
			this.adjustVolume(control);
		}
	}

	/**
	 * @param {Point} mouse Mouse position.
	 * @returns {string | null} The control under the mouse, if any.
	 */
	controlAt(mouse) {
		if (isOverButton(mouse, SAVE_BUTTON.area)) {
			return "save";
		}

		for (const row of ROWS) {
			if (isOverButton(mouse, row.downArea)) {
				return `${row.kind}-down`;
			}

			if (isOverButton(mouse, row.upArea)) {
				return `${row.kind}-up`;
			}
		}

		return null;
	}

	/**
	 * @param {string} control The arrow that was clicked.
	 * @returns {void}
	 */
	adjustVolume(control) {
		if (control.startsWith("music-")) {
			const next = Math.min(
				10,
				Math.max(0, this.musicVolume + (control === "music-up" ? 1 : -1)),
			);

			if (next === this.musicVolume) {
				return;
			}

			this.musicVolume = next;
			this.game.music.setVolume(next / 10);
			return;
		}

		const next = Math.min(
			10,
			Math.max(0, this.sfxVolume + (control === "sfx-up" ? 1 : -1)),
		);

		if (next === this.sfxVolume) {
			return;
		}

		this.sfxVolume = next;
		this.game.sounds.setVolume(next / 10);
		this.game.sounds.play(SoundName.BowShot);
	}

	/** Confirms, then slides the controls out towards the title screen. */
	leave() {
		if (this.pendingAction) {
			return;
		}

		this.game.sounds.play(SoundName.RetroConfirm);
		this.outroElapsed = 0;
		this.pendingAction = /** Complete the return to the title screen. */ () =>
			this.game.stateMachine.change(StateName.TitleScreen);
		setCursor(this.game, CursorName.None);
	}

	/**
	 * How far one control has moved from its resting place.
	 *
	 * @param {number} index 0 for music, 1 for SFX, 2 for Save.
	 * @returns {Point} Offset from the control's resting position.
	 */
	buttonOffset(index) {
		const area = index < ROWS.length ? ROWS[index].area : SAVE_BUTTON.area;

		if (this.pendingAction) {
			const count = ROWS.length + 1;
			const delay = (count - 1 - index) * OUTRO_STAGGER;
			const progress = Easing.easeInQuad(
				Math.min(Math.max(this.outroElapsed - delay, 0), OUTRO_DURATION),
				0,
				1,
				OUTRO_DURATION,
			);

			return {
				x: 0,
				y: progress * (CANVAS_HEIGHT + OUTRO_DISTANCE - area.y),
			};
		}

		const delay = index * INTRO_STAGGER;
		const progress = Easing.easeOutQuad(
			Math.min(Math.max(this.introElapsed - delay, 0), INTRO_DURATION),
			0,
			1,
			INTRO_DURATION,
		);

		return {
			x: -(1 - progress) * (area.x + area.width + INTRO_DISTANCE),
			y: 0,
		};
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

		renderMenuText(context, "SETTINGS", CANVAS_WIDTH / 2, 92, HEADING_STYLE);

		ROWS.forEach(
			/** Draw one volume control at its animated offset. */ (row, index) => {
				const value = row.kind === "music" ? this.musicVolume : this.sfxVolume;

				this.renderRow(
					context,
					row,
					value,
					index === this.hoveredRow,
					this.buttonOffset(index),
				);
			},
		);

		this.renderSave(context, this.buttonOffset(ROWS.length));

		renderCursor(this.game, context);
	}

	/**
	 * Draws one volume row: its pill, its value and both arrows.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {VolumeRow} row Row to draw.
	 * @param {number} value Volume from 0 to 10.
	 * @param {boolean} isActive Whether the row is under the mouse.
	 * @param {Point} offset Offset while the controls animate.
	 * @returns {void}
	 */
	renderRow(context, row, value, isActive, offset) {
		const palette = isActive ? ORANGE : BLUE;
		const { area } = row;
		const x = area.x + offset.x;
		const y = area.y + offset.y;

		context.save();
		context.beginPath();
		context.roundRect(x, y, area.width, area.height, area.height / 2);
		context.fillStyle = palette.fill;
		context.fill();
		context.lineWidth = 6;
		context.lineJoin = "round";
		context.strokeStyle = palette.border;
		context.stroke();
		context.restore();

		renderMenuText(
			context,
			`${row.label} : ${value}`,
			x + area.width / 2,
			y + area.height / 2 + 1,
			{
				size: 42,
				fill: palette.text,
				letterSpacing: 2,
				stretch: 1,
				weight: 0,
				squish: 0.92,
			},
		);

		const arrowColour = isActive ? ORANGE.fill : BLUE.text;

		this.renderArrow(context, row.downArea, -1, arrowColour, offset);
		this.renderArrow(context, row.upArea, 1, arrowColour, offset);
	}

	/**
	 * Draws one triangular volume arrow.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {ButtonArea} area Clickable area around the arrow.
	 * @param {-1 | 1} direction -1 points left, 1 points right.
	 * @param {string} colour Arrow fill.
	 * @param {Point} offset Offset while the controls animate.
	 * @returns {void}
	 */
	renderArrow(context, area, direction, colour, offset) {
		const centreX = area.x + area.width / 2 + offset.x;
		const centreY = area.y + area.height / 2 + offset.y;

		context.save();
		context.fillStyle = colour;
		context.beginPath();
		context.moveTo(centreX + direction * 18, centreY);
		context.lineTo(centreX - direction * 18, centreY - 25);
		context.lineTo(centreX - direction * 18, centreY + 25);
		context.closePath();
		context.fill();
		context.restore();
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {Point} offset Offset while the controls animate.
	 * @returns {void}
	 */
	renderSave(context, offset) {
		const palette = this.hoveredControl === "save" ? ORANGE : BLUE;
		const { area } = SAVE_BUTTON;
		const x = area.x + offset.x;
		const y = area.y + offset.y;

		context.save();
		context.beginPath();
		context.roundRect(x, y, area.width, area.height, area.height / 2);
		context.fillStyle = palette.fill;
		context.fill();
		context.lineWidth = 6;
		context.lineJoin = "round";
		context.strokeStyle = palette.border;
		context.stroke();
		context.restore();

		renderMenuText(
			context,
			SAVE_BUTTON.label,
			x + area.width / 2,
			y + area.height / 2 + 1,
			{
				size: 34,
				fill: palette.text,
				letterSpacing: 3,
				stretch: 1,
				weight: 0,
				squish: 0.92,
			},
		);
	}
}
