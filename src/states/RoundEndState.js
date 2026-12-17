import { GamepadButton } from "@lib/Controller.js";
import { Easing } from "@lib/Easing.js";
import Input from "@lib/Input.js";
import Sprite from "@lib/Sprite.js";
import State from "@lib/State.js";
import Timer from "@lib/Timer.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config/game.js";
import { CursorName, ImageName, StateName } from "@src/enums.js";
import { cursorColour, renderCursor, setCursor } from "@src/services/cursor.js";
import { recolourPlayerImage } from "@src/services/playerColour.js";
import { renderMenuText, renderOutlinedText } from "@src/services/text.js";

// Where each piece of art sits in its image, in pixels from the top-left,
// from Bopl's sprite data (which counts up from the bottom, so the y values
// are flipped here).
const TRIANGLE_FRAME = { x: 0, y: 87, width: 3990, height: 1323 };
const WINNER_FRAME = { x: 57, y: 17, width: 2892, height: 2020 };
const DRAW_FRAMES = [
	{ x: 0, y: 88, width: 1320, height: 1472 },
	{ x: 1235, y: 1528, width: 813, height: 1299 },
	{ x: 4, y: 1580, width: 1228, height: 1169 },
	{ x: 110, y: 2811, width: 1102, height: 1030 },
];
const BANNER_FRAME = { x: 778, y: 542, width: 1200, height: 469 };

// The blue triangle, as in Bopl: only its left edge shows, running from
// near the bottom-left corner up to the right edge near the top, with its
// point off screen. Its base sits on the bottom edge.
const TRIANGLE_SCALE = 0.6;
const TRIANGLE_X = 222;
// The edge's slope on screen, in radians: about 28.5 degrees up to the right.
const TRIANGLE_EDGE_ANGLE = -0.497;
// The winner fills the left of the screen, its face above the triangle and
// its bottom tucked behind it. x and y are its art's top-left corner.
const WINNER_SCALE = 0.316;
const WINNER_X = 106;
const WINNER_Y = 56;
// "WINNER!!" sits on the triangle's edge, tilted along it, in the menu font.
// The point is the middle of the word.
const WINNER_TEXT_X = 732;
const WINNER_TEXT_Y = 405;
/** @type {MenuTextStyle} */
const WINNER_TEXT_STYLE = {
	size: 88,
	fill: "#ffffff",
	letterSpacing: 12,
	outline: "#000000",
	outlineWidth: 6,
};
// The sad bopls of a draw stand in a row across the triangle.
const DRAW_SCALE = 0.17;
const DRAW_CENTRES_X = [420, 640, 860, 1080];
const DRAW_BOTTOM = CANVAS_HEIGHT + 10;
// The score pills stack down the top left.
const BANNER_SCALE = 0.2;
const BANNER_X = 50;
const BANNER_Y = 190;
const BANNER_GAP = 14;

// How the screen slides in from the right: each piece starts a screen to
// the right and eases into place, one after another.
const SLIDE_DURATION = 0.55;
const SLIDE_STAGGER = 0.12;
const DIM_ALPHA = 0.3;

/**
 * Shows who won the round over the arena, the way Bopl does: the blue
 * triangle slides in from the right carrying the winner, or the sad bopls of
 * a draw, followed by the title and everyone's score. Then it moves on to the
 * next round or back to the main menu.
 *
 * @extends {State<RoundEndProps>}
 */
export default class RoundEndState extends State {
	/** @type {Arena | undefined} */
	arena;

	/**
	 * Round wins including this round.
	 *
	 * @type {readonly number[]}
	 */
	scores = [];

	timer = new Timer();

	/**
	 * How far right of its place each piece still is, in pixels. Tweened to 0.
	 */
	slide = { triangle: 0, winner: 0, title: 0, scores: 0 };

	/** How dark the arena behind is, from 0 to DIM_ALPHA. */
	dim = { alpha: 0 };

	/** @type {Record<string, Sprite> | undefined} */
	sprites;

	/**
	 * @param {RoundEndProps} props The round that just ended.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		setCursor(this.game, CursorName.None);
		this.arena = props.arena;
		this.scores = props.scores.map(
			/** Choose the displayed score for one player. */ (score, index) =>
				props.winners.includes(index) ? score + 1 : score,
		);
		this.sprites ??= this.loadSprites();
		this.slideIn();
	}

	/**
	 * Cuts the screen's art out of its images.
	 *
	 * @returns {Record<string, Sprite>} The triangle, winner, banner and each draw bopl.
	 */
	loadSprites() {
		const { images } = this.game;
		/**
		 * @param {string} name An ImageName.
		 * @param {{ x: number, y: number, width: number, height: number }} frame Where the art is.
		 * @returns {Sprite}
		 */
		const cut = (name, { x, y, width, height }) =>
			new Sprite(images.get(name), x, y, width, height);

		return {
			triangle: cut(ImageName.WinnerTriangle, TRIANGLE_FRAME),
			winner: cut(ImageName.WinnerBopl, WINNER_FRAME),
			banner: cut(ImageName.ScoreBanner, BANNER_FRAME),
			...Object.fromEntries(
				DRAW_FRAMES.map(
					/** Create a keyed sprite for one frame of the draw artwork. */ (
						frame,
						index,
					) => [`draw${index}`, cut(ImageName.DrawBopls, frame)],
				),
			),
		};
	}

	/**
	 * Puts every piece a screen to the right, then eases each into place in
	 * turn, and dims the arena behind.
	 *
	 * @returns {void}
	 */
	slideIn() {
		this.timer.cancelAll();
		this.dim.alpha = 0;
		this.timer.tween(this.dim, { alpha: DIM_ALPHA }, SLIDE_DURATION);

		/** @type {(keyof RoundEndState["slide"])[]} */
		const order = ["triangle", "winner", "title", "scores"];
		order.forEach(
			/** Start the entrance effect for one podium piece. */ (piece, index) => {
				this.slide[piece] = CANVAS_WIDTH;
				this.timer.after(
					index * SLIDE_STAGGER,
					/** Start the slide and play its sound after the stagger delay. */ () => {
						this.timer.tween(this.slide, { [piece]: 0 }, SLIDE_DURATION, {
							easing: Easing.easeOutQuad,
						});
					},
				);
			},
		);
	}

	/**
	 * The round is over, so clear the world.
	 *
	 * @returns {void}
	 */
	exit() {
		this.timer.cancelAll();
		this.arena?.destroy();
		this.arena = undefined;
		super.exit();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.timer.update(dt);

		const { controller, input, stateMachine } = this.game;
		const { players, mapIndex } = this.activeProps;

		const gamepads = players
			.map(
				/** Read the controller index assigned to one slot. */ (slot) =>
					slot.gamepadIndex,
			)
			.filter(
				/** Keep slots with an assigned controller. */ (index) =>
					index !== undefined,
			);

		if (
			input.isKeyPressed(Input.KEYS.ENTER) ||
			gamepads.some(
				/** Check whether a joined controller pressed Start. */ (index) =>
					controller.isButtonPressed(index, GamepadButton.Start),
			)
		) {
			const outgoingArena = this.arena;
			this.arena = undefined;

			stateMachine.change(StateName.RoundSetup, {
				players,
				scores: this.scores,
				mapIndex: mapIndex + 1,
				outgoingArena,
			});
		} else if (
			input.isKeyPressed(Input.KEYS.ESCAPE) ||
			gamepads.some(
				/** Check whether a joined controller pressed B. */ (index) =>
					controller.isButtonPressed(index, GamepadButton.B),
			)
		) {
			stateMachine.change(StateName.TitleScreen);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		if (!this.props || !this.sprites) {
			return;
		}

		const { arena, winners } = this.props;
		const { sprites, slide } = this;

		arena.render(context);
		context.fillStyle = `rgba(0, 0, 0, ${this.dim.alpha})`;
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

		// The winner goes behind the triangle, which hides its bottom.
		if (winners.length > 0) {
			this.renderWinner(context);
		}

		sprites.triangle.render(
			context,
			TRIANGLE_X + slide.triangle,
			CANVAS_HEIGHT - TRIANGLE_FRAME.height * TRIANGLE_SCALE,
			TRIANGLE_SCALE,
		);

		if (winners.length === 0) {
			this.renderDrawBopls(context);
			renderOutlinedText(
				context,
				"Draw!",
				CANVAS_WIDTH / 2 + slide.title,
				110,
				{ size: 80, lineWidth: 8 },
			);
		} else {
			context.save();
			context.translate(WINNER_TEXT_X + slide.title, WINNER_TEXT_Y);
			context.rotate(TRIANGLE_EDGE_ANGLE);
			renderMenuText(context, "WINNER!!", 0, 0, WINNER_TEXT_STYLE);
			context.restore();
		}

		this.renderScores(context);

		renderOutlinedText(
			context,
			"Enter / Start for next round    Esc / B for main menu",
			CANVAS_WIDTH / 2 + slide.triangle,
			CANVAS_HEIGHT - 24,
			{ size: 18, lineWidth: 3 },
		);
		renderCursor(this.game, context, cursorColour(this.props?.players));
	}

	/**
	 * Draws the big winner in their colour, filling the left of the screen.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderWinner(context) {
		if (!this.props || !this.sprites) {
			return;
		}

		const { arena, winners, players } = this.props;
		const winner = arena.players.find(
			/** Find the winning player by lobby slot index. */
			(player) => player.slot.index === winners[0],
		);
		const colour =
			winner?.slot.colour ??
			players.find(
				/** Find the winner's selected colour. */ (slot) =>
					slot.index === winners[0],
			)?.colour;
		const image = this.sprites.winner.graphic.image;

		this.sprites.winner.render(
			context,
			WINNER_X + this.slide.winner,
			WINNER_Y,
			WINNER_SCALE,
			colour ? recolourPlayerImage(image, colour) : image,
		);
	}

	/**
	 * Draws the four sad bopls of a draw in a row, standing on the bottom edge.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderDrawBopls(context) {
		DRAW_FRAMES.forEach(
			/** Draw one player from the draw artwork. */ (frame, index) => {
				const sprite = this.sprites?.[`draw${index}`];

				sprite?.render(
					context,
					DRAW_CENTRES_X[index] -
						(frame.width * DRAW_SCALE) / 2 +
						this.slide.winner,
					DRAW_BOTTOM - frame.height * DRAW_SCALE,
					DRAW_SCALE,
				);
			},
		);
	}

	/**
	 * Draws one rounded banner per player, filled with their colour, with
	 * their round wins.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderScores(context) {
		if (!this.props || !this.sprites) {
			return;
		}

		const width = BANNER_FRAME.width * BANNER_SCALE;
		const height = BANNER_FRAME.height * BANNER_SCALE;
		const x = BANNER_X + this.slide.scores;

		this.props.players.forEach(
			/** Draw one player's row in the score display. */ (
				{ index, colour },
				row,
			) => {
				const y = BANNER_Y + row * (height + BANNER_GAP);

				// The banner art is only an outline, so fill its inside first.
				context.save();
				context.fillStyle = colour;
				context.beginPath();
				context.roundRect(x + 3, y + 3, width - 6, height - 6, height / 2);
				context.fill();
				context.restore();

				this.sprites?.banner.render(context, x, y, BANNER_SCALE);

				renderOutlinedText(
					context,
					`Player ${index + 1}: ${this.scores[index]}`,
					x + width / 2,
					y + height / 2,
					{ size: 30, lineWidth: 4 },
				);
			},
		);
	}
}
