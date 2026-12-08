import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { Easing } from "@lib/Easing.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { Track } from "@src/config/music.js";
import { CursorName, ImageName, SoundName, StateName } from "@src/enums.js";
import { isOverButton, renderMenuButton } from "@src/services/button.js";
import { setCursor } from "@src/services/cursor.js";
import { renderMenuText } from "@src/services/text.js";

const UP_KEYS = [Input.KEYS.ARROW_UP, Input.KEYS.W];
const DOWN_KEYS = [Input.KEYS.ARROW_DOWN, Input.KEYS.S];

// The polka dots behind the menu: a checkerboard of two shades and sizes that
// scrolls towards the bottom left, and repeats every two cells.
const DOT_SPACING = 116;
const DOT_TILE = DOT_SPACING * 2;
const DOT_SPEED = 16;
const DOT_RADIUS_LIGHT = 47;
const DOT_RADIUS_DARK = 41;

/** The sky's colours from top to bottom. */
const SKY_COLOURS = ["#0b96f7", "#10a0fb", "#19abff"];

/** Two white washes over the sky, which make the light and dark dots. */
const DOT_COLOURS = ["rgba(255, 255, 255, 0.32)", "rgba(255, 255, 255, 0.16)"];

// The buttons slide in from the left one after another, then leave towards the
// bottom starting with the last button. Times are in seconds.
const INTRO_STAGGER = 0.08;
const INTRO_DURATION = 0.5;
const INTRO_TOTAL = INTRO_STAGGER * 3 + INTRO_DURATION;
const OUTRO_STAGGER = 0.08;
const OUTRO_DURATION = 0.42;
const OUTRO_TOTAL = OUTRO_STAGGER * 3 + OUTRO_DURATION;

/** How far off screen the buttons start and finish. */
const INTRO_DISTANCE = 60;
const OUTRO_DISTANCE = 40;

// The credits popup slides in from the left and back out through the bottom.
const CREDITS_IN_DURATION = 0.45;
const CREDITS_OUT_DURATION = 0.4;
const CREDITS_PANEL = { x: 360, y: 180, width: 560, height: 340 };
const CREDITS_RADIUS = 32;

/**
 * An option on the title screen before its area is worked out.
 *
 * @typedef {object} TitleMenuOption
 * @property {string} label
 * @property {string} [stateName] Where the button goes; leave it out to exit.
 * @property {boolean} [isCredits] Opens the credits popup instead of a state.
 * @property {number} width
 * @property {number} height
 * @property {number} centreY
 * @property {number} fontSize
 * @property {number} letterSpacing
 * @property {number} lineWidth
 * @property {number} stretch
 * @property {number} weight
 * @property {number} squish
 */

/**
 * One option with the area its pill is drawn in.
 *
 * @typedef {MenuButtonStyle & {
 *   readonly stateName?: string;
 *   readonly isCredits?: boolean;
 * }} TitleMenuButton
 */

/**
 * The menu, from top to bottom. Sizes follow the reference screen: Play is the
 * big headline button and the rest are smaller options below it.
 *
 * @type {readonly TitleMenuOption[]}
 */
const MENU_BUTTONS = [
	{
		label: "PLAY",
		stateName: StateName.AbilitySelect,
		width: 272,
		height: 108,
		centreY: 225,
		fontSize: 80,
		letterSpacing: 5,
		lineWidth: 8,
		stretch: 1,
		weight: 0,
		squish: 0.92,
	},
	{
		label: "SETTINGS",
		stateName: StateName.Settings,
		width: 178,
		height: 54,
		centreY: 352,
		fontSize: 34,
		letterSpacing: 3,
		lineWidth: 4,
		stretch: 1,
		weight: 0,
		squish: 0.92,
	},
	{
		label: "CREDITS",
		isCredits: true,
		width: 162,
		height: 54,
		centreY: 418,
		fontSize: 34,
		letterSpacing: 3,
		lineWidth: 4,
		stretch: 1,
		weight: 0,
		squish: 0.92,
	},
	{
		label: "EXIT",
		width: 102,
		height: 48,
		centreY: 480,
		fontSize: 32,
		letterSpacing: 3,
		lineWidth: 4,
		stretch: 1,
		weight: 0,
		squish: 0.92,
	},
];

/** @type {readonly TitleMenuButton[]} */
const BUTTONS = MENU_BUTTONS.map(({ centreY, ...button }) => ({
	...button,
	area: {
		x: CANVAS_WIDTH / 2 - button.width / 2,
		y: centreY - button.height / 2,
		width: button.width,
		height: button.height,
	},
}));

/** The credits popup's only button, which sits over its bottom edge. */
/** @type {MenuButtonStyle} */
const BACK_BUTTON = {
	label: "BACK",
	area: {
		x: CANVAS_WIDTH / 2 - 85,
		y: 501,
		width: 170,
		height: 58,
	},
	fontSize: 30,
	letterSpacing: 4,
	lineWidth: 5,
	stretch: 1,
	weight: 0,
	squish: 0.92,
};

const CREDITS_HEADING_COLOUR = "#145b88";

/** The same lines the game's original credits screen showed. */
/** @type {readonly string[]} */
const CREDITS_LINES = [
	"Bopl Battle by Johan Grönvall",
	"Music by Jupiter V",
	"Final Project by",
	"Sarah Soucy, Caio Nunes and Jimmy Rashed",
];

/** @type {MenuTextStyle} */
const CREDITS_HEADING_STYLE = {
	size: 32,
	fill: CREDITS_HEADING_COLOUR,
	letterSpacing: 3,
	stretch: 1,
	weight: 0,
	squish: 0.92,
};

/** @type {MenuTextStyle} */
const CREDITS_LINE_STYLE = {
	size: 24,
	fill: CREDITS_HEADING_COLOUR,
	letterSpacing: 1.5,
	stretch: 1,
	weight: 0,
	squish: 0.92,
};

/** @type {MenuTextStyle} */
const CREDITS_SMALL_STYLE = {
	size: 18,
	fill: CREDITS_HEADING_COLOUR,
	letterSpacing: 1.5,
	stretch: 1,
	weight: 0,
	squish: 0.92,
};

/**
 * The main menu, over the game's cloudy sky. Play opens the ability select
 * screen, Settings opens its own screen, Credits opens a popup over this
 * screen, and Exit closes the game. The mouse can hover and click any button,
 * or the arrow keys can pick one and Enter can open it.
 */
export default class TitleScreenState extends State {
	/** Index of the orange button, or -1 when nothing is selected. */
	selectedIndex = -1;

	/** Index of the button the mouse was over last frame. */
	hoveredIndex = -1;

	/** Whether the mouse was over the credits Back button last frame. */
	isOverBack = false;

	/** The mouse position last frame, to tell hovering from keyboard input. */
	lastMouse = { x: -1, y: -1 };

	/** Seconds the sky has been drifting, used to scroll the dots. */
	elapsed = 0;

	/** Seconds since the menu started sliding in. */
	introElapsed = 0;

	/** Seconds since the menu started sliding out. */
	outroElapsed = 0;

	/** Work to run once every button has slid out of the bottom. */
	/** @type {(() => void) | undefined} */
	pendingAction;

	/** Which part of the credits popup's animation is showing. */
	/** @type {"closed" | "opening" | "open" | "closing"} */
	creditsPhase = "closed";

	/** Seconds since the credits popup started opening or closing. */
	creditsElapsed = 0;

	/** Resets the menu animations whenever the state is entered. */
	enter() {
		this.selectedIndex = -1;
		this.hoveredIndex = -1;
		this.isOverBack = false;
		this.lastMouse = { x: -1, y: -1 };
		this.elapsed = 0;
		this.introElapsed = 0;
		this.outroElapsed = 0;
		this.pendingAction = undefined;
		this.creditsPhase = "closed";
		this.creditsElapsed = 0;
		this.game.music.play(Track.Menu);
		this.game.sounds.play(SoundName.FastLowWhoosh);
	}

	/** Stops the menu music when another screen takes over. */
	exit() {
		this.game.music.stop();
		super.exit();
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

		if (this.creditsPhase !== "closed") {
			this.updateCredits(dt);
			return;
		}

		// While the buttons are sliding in or out they should not react to the
		// pointer, so the menu only takes input once it has settled.
		if (this.introElapsed < INTRO_TOTAL) {
			setCursor(this.game, CursorName.Default);
			return;
		}

		this.updateMenu();
	}

	/** Handles hover, keyboard selection and clicks on the settled menu. */
	updateMenu() {
		const { input } = this.game;
		const mouse = input.getMousePosition();
		const hovered = BUTTONS.findIndex((button) =>
			isOverButton(mouse, button.area),
		);
		const isMouseOver =
			mouse.x !== this.lastMouse.x || mouse.y !== this.lastMouse.y;

		this.lastMouse = mouse;

		// Moving the mouse takes over from the keyboard; moving it off every
		// button clears the selection, so no button is orange until pointed at.
		if (isMouseOver) {
			this.selectedIndex = hovered;

			if (hovered >= 0 && hovered !== this.hoveredIndex) {
				this.game.sounds.play(SoundName.MenuTap);
			}

			this.hoveredIndex = hovered;
		}

		if (UP_KEYS.some((key) => input.isKeyPressed(key))) {
			this.selectedIndex =
				this.selectedIndex <= 0 ? BUTTONS.length - 1 : this.selectedIndex - 1;
		} else if (DOWN_KEYS.some((key) => input.isKeyPressed(key))) {
			this.selectedIndex = (this.selectedIndex + 1) % BUTTONS.length;
		}

		setCursor(
			this.game,
			hovered >= 0 ? CursorName.Pointer : CursorName.Default,
		);

		if (input.isMouseButtonPressed(Input.MOUSE.LEFT) && hovered >= 0) {
			this.activate(hovered);
		} else if (input.isKeyPressed(Input.KEYS.ENTER)) {
			this.activate(this.selectedIndex >= 0 ? this.selectedIndex : 0);
		}
	}

	/**
	 * Starts the credits popup or the menu's exit animation, then runs the
	 * button's action once the menu is out of the way.
	 *
	 * @param {number} index Which button was activated.
	 * @returns {void}
	 */
	activate(index) {
		const button = BUTTONS[index];

		this.selectedIndex = index;

		if (button.isCredits) {
			this.creditsPhase = "opening";
			this.creditsElapsed = 0;
			this.isOverBack = false;
			this.game.sounds.play(SoundName.FastLowWhoosh);
			setCursor(this.game, CursorName.Default);
			return;
		}

		if (button.stateName === StateName.AbilitySelect) {
			this.game.sounds.play(SoundName.Collect5);
		}

		this.outroElapsed = 0;
		const stateName = button.stateName;

		this.pendingAction = stateName
			? () => {
					this.game.sounds.play(SoundName.Bonus2);
					this.game.stateMachine.change(stateName);
				}
			: () => {
					// Browsers only allow this for windows a script opened, such
					// as the itch.io game frame; elsewhere the tab stays open.
					window.close();
				};
		setCursor(this.game, CursorName.Default);
	}

	/**
	 * Advances the credits popup and handles its Back button once it is open.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	updateCredits(dt) {
		this.creditsElapsed += dt;

		if (
			this.creditsPhase === "opening" &&
			this.creditsElapsed >= CREDITS_IN_DURATION
		) {
			this.creditsPhase = "open";
		} else if (
			this.creditsPhase === "closing" &&
			this.creditsElapsed >= CREDITS_OUT_DURATION
		) {
			this.creditsPhase = "closed";
			this.creditsElapsed = 0;
			this.selectedIndex = -1;
			return;
		}

		if (this.creditsPhase !== "open") {
			setCursor(this.game, CursorName.Default);
			return;
		}

		const { input } = this.game;
		const overBack = isOverButton(input.getMousePosition(), BACK_BUTTON.area);

		if (overBack && !this.isOverBack) {
			this.game.sounds.play(SoundName.MenuTap);
		}

		this.isOverBack = overBack;
		setCursor(this.game, overBack ? CursorName.Pointer : CursorName.Default);

		if (input.isMouseButtonPressed(Input.MOUSE.LEFT) && overBack) {
			this.closeCredits();
		} else if (
			input.isKeyPressed(Input.KEYS.ESCAPE) ||
			input.isKeyPressed(Input.KEYS.ENTER)
		) {
			this.closeCredits();
		}
	}

	/** Starts the credits popup's slide back out through the bottom. */
	closeCredits() {
		this.game.sounds.play(SoundName.RetroConfirm);
		this.creditsPhase = "closing";
		this.creditsElapsed = 0;
	}

	/**
	 * How far a menu button has moved from its resting place.
	 *
	 * @param {number} index Button index, top to bottom.
	 * @returns {Point} Offset from the button's resting position.
	 */
	menuOffset(index) {
		const button = BUTTONS[index];

		if (this.pendingAction) {
			const delay = (BUTTONS.length - 1 - index) * OUTRO_STAGGER;
			const progress = Easing.easeInQuad(
				Math.min(Math.max(this.outroElapsed - delay, 0), OUTRO_DURATION),
				0,
				1,
				OUTRO_DURATION,
			);

			return {
				x: 0,
				y: progress * (CANVAS_HEIGHT + OUTRO_DISTANCE - button.area.y),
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
			x: -(1 - progress) * (button.area.x + button.area.width + INTRO_DISTANCE),
			y: 0,
		};
	}

	/**
	 * How far the credits popup has moved from its resting place.
	 *
	 * @returns {Point} Offset from the popup's resting position.
	 */
	creditsOffset() {
		if (this.creditsPhase === "opening") {
			const progress = Easing.easeOutQuad(
				Math.min(this.creditsElapsed, CREDITS_IN_DURATION),
				0,
				1,
				CREDITS_IN_DURATION,
			);

			return {
				x:
					-(CREDITS_PANEL.x + CREDITS_PANEL.width + INTRO_DISTANCE) *
					(1 - progress),
				y: 0,
			};
		}

		if (this.creditsPhase === "closing") {
			const progress = Easing.easeInQuad(
				Math.min(this.creditsElapsed, CREDITS_OUT_DURATION),
				0,
				1,
				CREDITS_OUT_DURATION,
			);

			return {
				x: 0,
				y: progress * (CANVAS_HEIGHT + OUTRO_DISTANCE - CREDITS_PANEL.y),
			};
		}

		return { x: 0, y: 0 };
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.renderSky(context);

		BUTTONS.forEach((button, index) => {
			const offset = this.menuOffset(index);

			renderMenuButton(
				context,
				button,
				index === this.selectedIndex,
				offset.x,
				offset.y,
			);
		});

		if (this.creditsPhase !== "closed") {
			this.renderCredits(context);
		}
	}

	/**
	 * Draws the sky, the drifting dots, then the clouds over their edges.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderSky(context) {
		const sky = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
		sky.addColorStop(0, SKY_COLOURS[0]);
		sky.addColorStop(0.55, SKY_COLOURS[1]);
		sky.addColorStop(1, SKY_COLOURS[2]);
		context.fillStyle = sky;
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

		this.renderDots(context);

		this.game.images
			.get(ImageName.TitleClouds)
			.render(context, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
	}

	/**
	 * Scrolls a checkerboard of two dot shades towards the bottom left. The
	 * pattern is two cells wide, so resetting the offset every two cells loops
	 * without a visible jump.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderDots(context) {
		const offset = (this.elapsed * DOT_SPEED) % DOT_TILE;

		context.save();

		for (let row = -2; row * DOT_SPACING < CANVAS_HEIGHT + DOT_TILE; row += 1) {
			for (
				let column = -2;
				column * DOT_SPACING < CANVAS_WIDTH + DOT_TILE;
				column += 1
			) {
				const isLight = (row + column) % 2 === 0;

				context.fillStyle = isLight ? DOT_COLOURS[0] : DOT_COLOURS[1];
				context.beginPath();
				context.arc(
					column * DOT_SPACING - offset,
					row * DOT_SPACING + offset,
					isLight ? DOT_RADIUS_LIGHT : DOT_RADIUS_DARK,
					0,
					Math.PI * 2,
				);
				context.fill();
			}
		}

		context.restore();
	}

	/**
	 * Draws the credits panel, its text and the Back button, all following the
	 * popup's current animation offset.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderCredits(context) {
		const offset = this.creditsOffset();
		const panelX = CREDITS_PANEL.x + offset.x;
		const panelY = CREDITS_PANEL.y + offset.y;
		const centreX = panelX + CREDITS_PANEL.width / 2;

		context.save();
		context.beginPath();
		context.roundRect(
			panelX,
			panelY,
			CREDITS_PANEL.width,
			CREDITS_PANEL.height,
			CREDITS_RADIUS,
		);
		context.fillStyle = "#37a3f0";
		context.fill();
		context.lineWidth = 6;
		context.lineJoin = "round";
		context.strokeStyle = "#175f90";
		context.stroke();
		context.restore();

		renderMenuText(context, "CREDITS", centreX, panelY + 70, {
			...CREDITS_HEADING_STYLE,
		});

		renderMenuText(context, CREDITS_LINES[0], centreX, panelY + 140, {
			...CREDITS_LINE_STYLE,
		});

		renderMenuText(context, CREDITS_LINES[1], centreX, panelY + 180, {
			...CREDITS_LINE_STYLE,
		});

		renderMenuText(context, CREDITS_LINES[2], centreX, panelY + 250, {
			...CREDITS_SMALL_STYLE,
		});

		renderMenuText(context, CREDITS_LINES[3], centreX, panelY + 280, {
			...CREDITS_SMALL_STYLE,
		});

		renderMenuButton(context, BACK_BUTTON, false, offset.x, offset.y, "orange");
	}
}
