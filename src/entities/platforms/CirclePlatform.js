import { getPlatformSize, platformSprites } from "@src/config/platforms.js";
import { matter } from "@src/services/physics.js";
import Platform from "./Platform.js";

const { Bodies } = matter;

const DEFAULT_RADIUS = 50;

/**
 * A round platform. With a sprite from config/platforms.js its radius comes
 * from the art, unless the map gives one.
 */
export default class CirclePlatform extends Platform {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, definition) {
		const { x, y, angle = 0, image } = definition;
		const art =
			image && platformSprites[image] ? getPlatformSize(image) : undefined;
		const radius = definition.radius ?? (art ? art.width / 2 : DEFAULT_RADIUS);

		super(
			game,
			Bodies.circle(x, y, radius, { isStatic: true, angle }),
			definition,
		);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} width Diameter, in pixels.
	 * @returns {void}
	 */
	traceShape(context, width) {
		context.beginPath();
		context.arc(0, 0, width / 2, 0, Math.PI * 2);
	}
}
