import { matter } from "@src/services/physics.js";
import Platform from "./Platform.js";
import { createPlatform } from "@src/services/PlatformFactory.js";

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

		const height = definition.height ?? width;

		const matterOffset = 

		super(
			game,
			Bodies.rectangle(x, y, width, height, {
				isStatic: true,
				angle,
				chamfer: { radius: width * CORNER_RATIO },
			}),
			definition,
		);

		this.innerRectangle = {x: (x - width * 0.5) + width * CORNER_RATIO, y: y - (height * 0.5) + height * CORNER_RATIO , width: width * (CORNER_RATIO * 2), height: height * (CORNER_RATIO * 2)}
	}

	render(context) {
		super.render(context);
		const { x, y, width, height } = this.innerRectangle;
		context.fillStyle = "blue";
		context.fillRect(x, y, width, height);
	}

	renderDebug(context) {
		super.renderDebug(context);
		context.fillStyle = "royalblue";
		context.fillRect(this.innerRectangle.x, this.innerRectangle.y, this.innerRectangle.width, this.innerRectangle.height )
	
	}
}
