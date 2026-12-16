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

/** Introduces the game and explains how to start a match. */
export default class InstructionsTitleState extends State {
	elapsed = 0;
	isOverBack = false;
	/** @type {number | null} */
	outroElapsed = null;

	enter() {
		this.elapsed = 0;
		this.isOverBack = false;
		this.outroElapsed = null;
		setCursor(this.game, CursorName.None);
		this.game.sounds.play(SoundName.FastLowWhoosh);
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

		const textX = PANEL.x + 44;
		const textY = PANEL.y + 64;
		const textWidth = PANEL.width - 88;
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
		OVERVIEW_LINES.forEach((line, index) => {
			context.fillText(line, textX, textY + (index + 1) * 35, textWidth);
		});

		context.fillText(
			"Head over to the Play tab, start a game, pick your abilities,",
			textX,
			textY + 239,
			textWidth,
		);
		context.fillText("and get fighting!", textX, textY + 274);
		context.restore();
	}
}
