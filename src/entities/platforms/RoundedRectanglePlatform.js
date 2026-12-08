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

		this.innerWidth = width - cornerRadius * 2;
		this.innerHeight = height - cornerRadius * 2;
	}

	/** The rectangle connecting the rounded corners' centres. */
	get innerRectangle() {
		const { x, y } = this.body.position;
		return Rectangle.fromCenter(x, y, this.innerWidth, this.innerHeight);
	}

	/** @param {CanvasRenderingContext2D} context */
	renderDebug(context) {
		super.renderDebug(context);
		this.innerRectangle.render(context, "blue");
	}
}
