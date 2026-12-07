import { DebugSettings } from "@src/config/game.js";
import GameObject from "../GameObject.js";

/**
 * Base class for every platform players stand on. Subclasses build the Matter
 * body for their shape. Platforms start static, held in place; abilities that
 * push or shrink them change that.
 *
 * @see README Types Table: Platform shares mass, centre of gravity, sprite, and theme.
 */
export default class Platform extends GameObject {
	/** Which art set to draw this platform with. */
	theme = "default";

	placeholderColour = "#4f7a3a";

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The platform's body.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, body, definition) {
		super(game, body);
		this.definition = definition;
		this.sprite = definition.image
			? game.images.get(definition.image)
			: undefined;
	}

	/** @param {CanvasRenderingContext2D} context */
	render(context) {
		const { body, sprite: sprite } = this;
		if (!sprite?.image.naturalWidth) {
			super.render(context);
			return;
		}

		const { width, height } = this.getBodySize();
		context.save();
		context.translate(body.position.x, body.position.y);
		context.rotate(body.angle);
		sprite.render(context, -width / 2, -height / 2, width, height);
		context.restore();

		if (DebugSettings.isEnabled) {
			this.renderDebug(context);
		}
	}
}
