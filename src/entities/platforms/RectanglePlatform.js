import { matter } from "@src/services/physics.js";
import Platform from "./Platform.js";

const { Bodies } = matter;

const DEFAULT_WIDTH = 300;
const DEFAULT_HEIGHT = 50;

/**
 * A long, flat platform.
 */
export default class RectanglePlatform extends Platform {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, definition) {
		const {
			x,
			y,
			width = DEFAULT_WIDTH,
			height = DEFAULT_HEIGHT,
			angle = 0,
		} = definition;

		super(
			game,
			Bodies.rectangle(x, y, width, height, { isStatic: true, angle }),
			definition,
		);
	}
}
