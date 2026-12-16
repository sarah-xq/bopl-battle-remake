import { getPlatformSize, platformSprites } from "@src/config/platforms.js";
import Rectangle from "@src/objects/Rectangle.js";
import { matter } from "@src/services/physics.js";
import Platform from "./Platform.js";

const { Bodies } = matter;

const DEFAULT_SIZE = 100;
// How much of the platform's shorter side each corner rounds off, for a
// platform whose sprite has no measured corner.
const CORNER_RATIO = 0.25;
// The most a corner may round off. Just under half, so a bar with fully
// round ends keeps a sliver of straight side: PlayerGroundedState needs the
// inner rectangle to have some height to tell its top from its bottom.
const MAX_CORNER_RATIO = 0.48;

/**
 * A rectangular platform with rounded corners. Every non-circle platform in
 * the game is one of these; they only differ in size. With a sprite from
 * config/platforms.js, the size and corners come from the art; a map can
 * still give `width` and `height` itself. Without either, leave out `height`
 * for a square.
 */
export default class RoundedRectanglePlatform extends Platform {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, definition) {
		const { x, y, angle = 0, image } = definition;
		const art =
			image && platformSprites[image] ? getPlatformSize(image) : undefined;
		const width = definition.width ?? art?.width ?? DEFAULT_SIZE;
		const height = definition.height ?? art?.height ?? width;

		// The art's own corner, scaled if the map resized it; otherwise a share
		// of the shorter side. Capped so the corners never overlap.
		const shorter = Math.min(width, height);
		const cornerRadius = Math.min(
			art?.cornerRadius
				? art.cornerRadius * (width / art.width)
				: shorter * CORNER_RATIO,
			shorter * MAX_CORNER_RATIO,
		);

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
		this.originalCornerRadius = cornerRadius;

		this.innerWidth = width - cornerRadius * 2;
		this.innerHeight = height - cornerRadius * 2;
	}

	get cornerRadius() {
		return this.originalCornerRadius * this.scale;
	}

	/** The rectangle connecting the rounded corners' centres. */
	get innerRectangle() {
		const { x, y } = this.body.position;
		return this.innerRectangleAt(x, y);
	}

	/**
	 * The inner rectangle around a chosen centre, used for anchored platform
	 * geometry so a shifted platform does not move its riders.
	 *
	 * @param {number} centerX Centre x in the arena.
	 * @param {number} centerY Centre y in the arena.
	 * @returns {Rectangle} The inner rectangle at that centre.
	 */
	innerRectangleAt(centerX, centerY) {
		return Rectangle.fromCenter(
			centerX,
			centerY,
			this.innerWidth * this.scale,
			this.innerHeight * this.scale,
		);
	}

	/** @param {CanvasRenderingContext2D} context */
	renderDebug(context) {
		super.renderDebug(context);
		this.innerRectangle.render(context, "blue");
	}
}
