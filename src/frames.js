import Sprite from "@lib/Sprite.js";

/**
 * Turns source rectangles into sprites from one image.
 *
 * @param {Graphic} graphic Image the frames are cut from.
 * @param {readonly SpriteFrameDefinition[]} frames Source rectangles.
 * @returns {GameSprite[]} One sprite per frame.
 */
export const loadSprites = (graphic, frames) =>
	frames.map(
		/** Create a sprite for one frame rectangle. */
		(frame) => new Sprite(graphic, frame.x, frame.y, frame.width, frame.height),
	);
