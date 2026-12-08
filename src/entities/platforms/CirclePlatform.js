import { matter } from "@src/services/physics.js";
import Platform from "./Platform.js";

const { Bodies } = matter;

const DEFAULT_RADIUS = 50;

/**
 * A round platform.
 */
export default class CirclePlatform extends Platform {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, definition) {
		const { x, y, radius = DEFAULT_RADIUS, angle = 0 } = definition;

		super(
			game,
			Bodies.circle(x, y, radius, { isStatic: true, angle }),
			definition,
		);
	}
}
