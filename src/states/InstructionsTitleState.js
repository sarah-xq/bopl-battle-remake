import { GamepadButton } from "@lib/Controller.js";
import { Easing } from "@lib/Easing.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import {
	CursorName,
	FontName,
	ImageName,
	SoundName,
	StateName,
} from "@src/enums.js";
import { isOverButton, renderMenuButton } from "@src/services/button.js";
import { renderCursor, setCursor } from "@src/services/cursor.js";
import { renderMenuBackground } from "@src/services/menuBackground.js";
import { renderMenuText } from "@src/services/text.js";

const CENTRE_X = CANVAS_WIDTH / 2;
const PANEL = { x: CENTRE_X - 440, y: 152, width: 880, height: 362 };
const VIEWPORT = {
	x: PANEL.x + 44,
	y: PANEL.y + 24,
	width: PANEL.width - 88,
	height: PANEL.height - 64,
};
const INTRO_DURATION = 0.5;
const INTRO_STAGGER = 0.08;
const INTRO_DISTANCE = 60;
const OUTRO_DURATION = 0.42;
const OUTRO_STAGGER = 0.08;
const OUTRO_DISTANCE = 40;
const BODY_FONT = `24px "${FontName.Menu}", sans-serif`;
const TEXT_COLOUR = "#123f61";
const GAME_TITLE = "Bopl Battle";
const FIRST_LINE = " is a couch multiplayer game created by Johan Grönvall.";
const OVERVIEW_LINES = [
	"Up to 4 players battle in an arena of floating platforms over a surface",
	"of water. The players use abilities to fight one another. The abilities",
	"nearly all have creative and unique uses and interactions with one",
	"another. The last player standing wins the round, and a leaderboard",
	"of each player's win is kept up to date each round.",
];
const CONTROL_ROWS = [
	["Move", "A / D", "Left stick"],
	["Jump", "Space", "A"],
	["Aim", "Move mouse", "Right stick"],
	["Ability 1", "Left mouse button", "X"],
	["Ability 2", "Middle mouse button", "Y"],
	["Ability 3", "Right mouse button", "B"],
	["Return to title", "Esc", "Back / Select"],
];
const LINE_HEIGHT = 35;
const FIRST_CONTROL_Y = 364;
const CONTENT_HEIGHT = FIRST_CONTROL_Y + CONTROL_ROWS.length * LINE_HEIGHT;
const MAX_SCROLL = CONTENT_HEIGHT - VIEWPORT.height;
const SCROLL_SPEED = 360;

/** @type {MenuButtonStyle} */
const BACK_BUTTON = {
	label: "BACK",
	area: { x: CENTRE_X - 85, y: 542, width: 170, height: 58 },
	fontSize: 30,
	letterSpacing: 4,
	lineWidth: 5,
	stretch: 1,
	weight: 0,
	squish: 0.92,
};

/**
 * @param {ButtonArea} area Where the element comes to rest.
 * @param {number} elapsed Seconds since the element started sliding in.
 * @returns {number} Horizontal offset from its resting position.
 */
const introOffset = (area, elapsed) => {
	const progress = Easing.easeOutQuad(
		Math.min(Math.max(elapsed, 0), INTRO_DURATION),
		0,
		1,
		INTRO_DURATION,
	);
	return -(1 - progress) * (area.x + area.width + INTRO_DISTANCE);
};

/**
 * @param {ButtonArea} area The element's resting position.
 * @param {number} elapsed Seconds since the element started sliding out.
 * @returns {number} Vertical offset from its resting position.
 */
const outroOffset = (area, elapsed) => {
	const progress = Easing.easeInQuad(
		Math.min(Math.max(elapsed, 0), OUTRO_DURATION),
		0,
		1,
		OUTRO_DURATION,
	);
	return progress * (CANVAS_HEIGHT + OUTRO_DISTANCE - area.y);
};

/** Introduces the game and shows the controls for each input device. */
export default class InstructionsTitleState extends State {
	elapsed = 0;
	isOverBack = false;
	scrollOffset = 0;
	/** @type {number | null} */
	outroElapsed = null;

	/** Resets the panel and listens for wheel input while the instructions are open. */
	enter() {
		this.elapsed = 0;
		this.isOverBack = false;
		this.outroElapsed = null;
		this.scrollOffset = 0;
		this.game.input.canvas.addEventListener("wheel", this.onWheel, {
			passive: false,
		});
		setCursor(this.game, CursorName.None);
		this.game.sounds.play(SoundName.FastLowWhoosh);
	}

	/** Removes the wheel listener when leaving the instructions screen. */
	exit() {
		this.game.input.canvas.removeEventListener("wheel", this.onWheel);
		super.exit();
	}

	/** @param {WheelEvent} event */
	onWheel = (event) => {
		if (
			this.elapsed < INTRO_DURATION + INTRO_STAGGER ||
			this.outroElapsed !== null
		) {
			return;
		}

		const { input } = this.game;
		input.updateMouse(event);
		if (!isOverButton(input.getMousePosition(), PANEL)) return;

		event.preventDefault();
		const { deltaMode, deltaY } = event;
		const unit =
			deltaMode === 1 ? LINE_HEIGHT : deltaMode === 2 ? VIEWPORT.height : 1;
		this.scrollBy(deltaY * unit);
	};

	/** @param {number} distance Scroll distance in canvas pixels. */
	scrollBy(distance) {
		this.scrollOffset = Math.max(
			0,
			Math.min(MAX_SCROLL, this.scrollOffset + distance),
		);
	}

	/** @param {number} dt Elapsed seconds. */
	update(dt) {
		this.elapsed += dt;
		const { controller, input, sounds, stateMachine } = this.game;
		if (this.outroElapsed !== null) {
			this.outroElapsed += dt;
			if (this.outroElapsed >= OUTRO_DURATION + OUTRO_STAGGER) {
				stateMachine.change(StateName.TitleScreen);
			}
			return;
		}

		if (this.elapsed < INTRO_DURATION + INTRO_STAGGER) {
			return;
		}

		const keyUp = input.isKeyPressed(Input.KEYS.ARROW_UP);
		const keyDown = input.isKeyPressed(Input.KEYS.ARROW_DOWN);
		const pads = [...controller.indices];
		const padUp = pads.some(
			/** Check for upward scrolling on a connected controller. */ (index) =>
				controller.isButtonHeld(index, GamepadButton.DpadUp),
		);
		const padDown = pads.some(
			/** Check for downward scrolling on a connected controller. */ (index) =>
				controller.isButtonHeld(index, GamepadButton.DpadDown),
		);
		this.scrollBy(
			(Number(keyDown) - Number(keyUp)) * LINE_HEIGHT +
				(Number(padDown) - Number(padUp)) * SCROLL_SPEED * dt,
		);

		const overBack = isOverButton(input.getMousePosition(), BACK_BUTTON.area);

		if (overBack && !this.isOverBack) {
			sounds.play(SoundName.MenuTap);
		}
		this.isOverBack = overBack;

		if (
			(overBack && input.isMouseButtonPressed(Input.MOUSE.LEFT)) ||
			input.isKeyPressed(Input.KEYS.ESCAPE) ||
			input.isKeyPressed(Input.KEYS.ENTER) ||
			controller.isAnyButtonPressed(GamepadButton.B) ||
			controller.isAnyButtonPressed(GamepadButton.A)
		) {
			sounds.play(SoundName.RetroConfirm);
			this.outroElapsed = 0;
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. */
	render(context) {
		renderMenuBackground(
			context,
			this.game.images.get(ImageName.TitleClouds),
			this.elapsed,
		);

		renderMenuText(context, "INSTRUCTIONS", CENTRE_X, 92, {
			size: 52,
			fill: "#155f94",
			letterSpacing: 4,
			squish: 0.92,
		});

		context.save();
		const outro = this.outroElapsed;
		context.translate(
			outro === null ? introOffset(PANEL, this.elapsed) : 0,
			outro === null ? 0 : outroOffset(PANEL, outro - OUTRO_STAGGER),
		);
		this.renderPanel(context);
		context.restore();

		renderMenuButton(
			context,
			BACK_BUTTON,
			this.isOverBack,
			outro === null
				? introOffset(BACK_BUTTON.area, this.elapsed - INTRO_STAGGER)
				: 0,
			outro === null ? 0 : outroOffset(BACK_BUTTON.area, outro),
		);
		renderCursor(this.game, context);
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. */
	renderPanel(context) {
		context.save();
		context.beginPath();
		context.roundRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height, 32);
		context.fillStyle = "#37a3f0";
		context.fill();
		context.lineWidth = 6;
		context.strokeStyle = "#175f90";
		context.stroke();

		context.save();
		context.beginPath();
		context.rect(VIEWPORT.x, VIEWPORT.y, VIEWPORT.width, VIEWPORT.height);
		context.clip();
		context.translate(0, -this.scrollOffset);
		this.renderContent(context);
		context.restore();

		const trackX = PANEL.x + PANEL.width - 27;
		const thumbHeight = VIEWPORT.height ** 2 / CONTENT_HEIGHT;
		const thumbY =
			VIEWPORT.y +
			(VIEWPORT.height - thumbHeight) * (this.scrollOffset / MAX_SCROLL);
		context.beginPath();
		context.roundRect(trackX, VIEWPORT.y, 8, VIEWPORT.height, 4);
		context.fillStyle = "#175f90";
		context.fill();
		context.beginPath();
		context.roundRect(trackX, thumbY, 8, thumbHeight, 4);
		context.fillStyle = "#e1f4ff";
		context.fill();

		context.fillStyle = TEXT_COLOUR;
		context.font = `18px "${FontName.Menu}", sans-serif`;
		context.textAlign = "center";
		context.textBaseline = "middle";
		context.fillText(
			"Scroll with the mouse wheel, ↑ / ↓, or D-pad",
			CENTRE_X,
			PANEL.y + PANEL.height - 20,
		);
		context.restore();
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. */
	renderContent(context) {
		const { x: textX, y, width: textWidth } = VIEWPORT;
		const textY = y + 40;
		context.fillStyle = TEXT_COLOUR;
		context.textAlign = "left";
		context.textBaseline = "middle";
		context.font = `italic ${BODY_FONT}`;
		context.fillText(GAME_TITLE, textX, textY);
		const titleWidth = context.measureText(GAME_TITLE).width;

		context.font = BODY_FONT;
		context.fillText(
			FIRST_LINE,
			textX + titleWidth,
			textY,
			textWidth - titleWidth,
		);
		OVERVIEW_LINES.forEach(
			/** Draw one line of the game overview. */ (line, index) => {
				context.fillText(
					line,
					textX,
					textY + (index + 1) * LINE_HEIGHT,
					textWidth,
				);
			},
		);

		context.fillText(
			"Head over to the Play tab, start a game, pick your abilities,",
			textX,
			textY + 239,
			textWidth,
		);
		context.fillText("and get fighting!", textX, textY + 259);
		const columnX = [textX, textX + 238, textX + 568];
		context.font = `bold ${BODY_FONT}`;
		["Action", "Keyboard / Mouse", "Controller"].forEach(
			/** Draw one controls column heading. */ (heading, column) => {
				context.fillText(
					heading,
					columnX[column],
					y + FIRST_CONTROL_Y - LINE_HEIGHT,
				);
			},
		);
		context.font = BODY_FONT;
		CONTROL_ROWS.forEach(
			/** Draw the bindings for one action. */ (row, index) => {
				row.forEach(
					/** Draw one cell in the controls table. */ (label, column) => {
						context.fillText(
							label,
							columnX[column],
							y + FIRST_CONTROL_Y + index * LINE_HEIGHT,
						);
					},
				);
			},
		);
	}
}
