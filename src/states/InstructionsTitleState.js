import { GamepadButton } from "@lib/Controller.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_WIDTH, UI_FONT } from "@src/config/game.js";
import { CursorName, ImageName, SoundName, StateName } from "@src/enums.js";
import { isOverButton, renderMenuButton } from "@src/services/button.js";
import { renderCursor, setCursor } from "@src/services/cursor.js";
import { renderMenuBackground } from "@src/services/menuBackground.js";
import { renderMenuText } from "@src/services/text.js";

const CENTRE_X = CANVAS_WIDTH / 2;
const PANEL = { x: CENTRE_X - 440, y: 152, width: 880, height: 362 };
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

/** Introduces the game and explains how to start a match. */
export default class InstructionsTitleState extends State {
	elapsed = 0;
	isOverBack = false;

	enter() {
		this.elapsed = 0;
		this.isOverBack = false;
		setCursor(this.game, CursorName.None);
		this.game.sounds.play(SoundName.FastLowWhoosh);
	}

	/** @param {number} dt Elapsed seconds. */
	update(dt) {
		this.elapsed += dt;
		const { controller, input, sounds, stateMachine } = this.game;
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
			stateMachine.change(StateName.TitleScreen);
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
		context.beginPath();
		context.roundRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height, 32);
		context.fillStyle = "#37a3f0";
		context.fill();
		context.lineWidth = 6;
		context.strokeStyle = "#175f90";
		context.stroke();

		const textX = PANEL.x + 44;
		const textY = PANEL.y + 64;
		context.fillStyle = TEXT_COLOUR;
		context.textAlign = "left";
		context.textBaseline = "middle";
		context.font = "italic 24px " + UI_FONT;
		context.fillText(GAME_TITLE, textX, textY);
		const titleWidth = context.measureText(GAME_TITLE).width;

		context.font = "24px " + UI_FONT;
		context.fillText(FIRST_LINE, textX + titleWidth, textY);
		OVERVIEW_LINES.forEach((line, index) => {
			context.fillText(line, textX, textY + (index + 1) * 35);
		});

		context.fillText(
			"Head over to the Play tab, start a game, pick your abilities,",
			textX,
			textY + 239,
		);
		context.fillText("and get fighting!", textX, textY + 274);
		context.restore();

		renderMenuButton(context, BACK_BUTTON, this.isOverBack);
		renderCursor(this.game, context);
	}
}
