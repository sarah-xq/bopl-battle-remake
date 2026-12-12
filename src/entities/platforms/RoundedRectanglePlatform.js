import { matter } from "@src/services/physics.js";
import Platform from "./Platform.js";
import Rectangle from "@src/objects/Rectangle.js";

const { Bodies } = matter;

const DEFAULT_SIZE = 100;
// How much of the platform's shorter side each corner rounds off.
const CORNER_RATIO = 0.25;

/**
 * A rectangular platform with rounded corners. Every non-circle platform in
 * the game is one of these; they only differ in size. Leave out `height` for
 * a square.
 */
export default class RoundedRectanglePlatform extends Platform {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, definition) {
		const { x, y, width = DEFAULT_SIZE, angle = 0 } = definition;
		const height = definition.height ?? width;

		// Based on the shorter side so the corners never overlap on long, thin platforms.
		const cornerRadius = Math.min(width, height) * CORNER_RATIO;

		super(
			game,
			Bodies.rectangle(x, y, width, height, {
				isStatic: true,
				angle,
				chamfer: { radius: cornerRadius },
			}),
			definition,
		);

		/** Radius of each rounded corner, in pixels. */
		this.cornerRadius = cornerRadius;

		/**
		 * The platform shrunk by the corner radius on every side. Its corners are
		 * the centres of the rounded corners, so every point on the platform's
		 * edge is exactly cornerRadius away from it.
		 *
		 * @type {Rectangle}
		 */
		this.innerRectangle = Rectangle.fromCenter(
			x,
			y,
			width - cornerRadius * 2,
			height - cornerRadius * 2,
		);
	}

	/**
	 * Keeps the rounded corners and the inner rectangle the player clings to
	 * in step with the body when the Shrink + Grow Ray resizes it.
	 *
	 * @param {number} ratio New size over the size before.
	 * @returns {void}
	 */
	onBodyScaled(ratio) {
		const { innerRectangle } = this;

		this.cornerRadius *= ratio;
		this.innerRectangle = Rectangle.fromCenter(
			innerRectangle.centerX,
			innerRectangle.centerY,
			innerRectangle.width * ratio,
			innerRectangle.height * ratio,
		);
	}

	renderDebug(context) {
		super.renderDebug(context);
		this.innerRectangle.render(context, "blue");
	}
}
