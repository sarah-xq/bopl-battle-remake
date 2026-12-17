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

	/** Returns the corner radius at the platform's current scale. */
	get cornerRadius() {
		return this.originalCornerRadius * this.scale;
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} width Unrotated width, in pixels.
	 * @param {number} height Unrotated height, in pixels.
	 * @returns {void}
	 */
	traceShape(context, width, height) {
		context.beginPath();
		context.roundRect(
			-width / 2,
			-height / 2,
			width,
			height,
			Math.min(this.cornerRadius, width / 2, height / 2),
		);
	}

	/**
	 * @returns {number} Corner radius in arena pixels.
	 */
	getCornerRadius() {
		return this.cornerRadius;
	}

	/**
	 * The rectangle connecting the rounded corners' centres, in the
	 * platform's own frame: centred on (0, 0) and unrotated. A tilted
	 * platform's inner rectangle is tilted too, so measure against it with
	 * toLocal() and turn the answer back with toWorld().
	 *
	 * @returns {Rectangle}
	 */
	get innerRectangle() {
		return Rectangle.fromCenter(
			0,
			0,
			this.innerWidth * this.scale,
			this.innerHeight * this.scale,
		);
	}

	/**
	 * @param {Point} point A point in the arena.
	 * @param {Point} [center] Where the platform's centre counts as being: its tether point, for players standing on a pushed platform.
	 * @returns {Point} The same point in the platform's frame: from its centre, with its turn undone.
	 */
	toLocal(point, center = this.body.position) {
		return rotate(
			{ x: point.x - center.x, y: point.y - center.y },
			-this.body.angle,
		);
	}

	/**
	 * @param {Point} point A point in the platform's frame.
	 * @param {Point} [center] Where the platform's centre counts as being, as for toLocal().
	 * @returns {Point} The same point in the arena.
	 */
	toWorld(point, center = this.body.position) {
		const turned = rotate(point, this.body.angle);
		return { x: center.x + turned.x, y: center.y + turned.y };
	}

	/**
	 * @param {Point} direction A direction in the platform's frame.
	 * @returns {Point} The same direction in the arena, turned with the platform.
	 */
	toWorldDirection(direction) {
		return rotate(direction, this.body.angle);
	}

	/** @param {CanvasRenderingContext2D} context */
	renderDebug(context) {
		super.renderDebug(context);
		const { position, angle } = this.body;
		context.save();
		context.translate(position.x, position.y);
		context.rotate(angle);
		this.innerRectangle.render(context, "blue");
		context.restore();
	}
}

/**
 * @param {Point} point A point or direction.
 * @param {number} angle Radians, clockwise on screen.
 * @returns {Point} It turned about the origin.
 */
function rotate({ x, y }, angle) {
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	return { x: x * cos - y * sin, y: x * sin + y * cos };
}
