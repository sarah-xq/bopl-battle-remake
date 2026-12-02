import { matter } from "@src/services/physics.js";
import Platform from "./Platform.js";

const { Bodies } = matter;

const DEFAULT_SIZE = 100;
// How much of the square's side each corner rounds off.
const CORNER_RATIO = 0.25;

/**
 * A square platform with rounded corners.
 */
export default class RoundedSquarePlatform extends Platform {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, definition) {
		const { x, y, width = DEFAULT_SIZE, angle = 0 } = definition;

		super(
			game,
			Bodies.rectangle(x, y, width, width, {
				isStatic: true,
				angle,
				chamfer: { radius: width * CORNER_RATIO },
			}),
			definition,
		);
	}
}
