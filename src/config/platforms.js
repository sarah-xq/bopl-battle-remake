// How big each platform sprite is, so a platform's body matches its art.
// Each entry is measured off the image itself: the outline is the box its
// opaque pixels fill (the rest is transparent margin), and the corner is
// the radius of the outline's rounded corners, both in image pixels. The
// pixels per unit come from Bopl's own sprite data, so platforms come out
// at Bopl's own size next to the player.

import { ImageName } from "../enums.js";
import { PLAYER_BODY_UNITS } from "./sprites.js";

/**
 * Screen pixels per Bopl unit: the player's art is drawn at a 20-pixel
 * radius for its PLAYER_BODY_UNITS-wide body (PLAYER_ART_RADIUS in
 * Player.js, written out here to avoid a circular import).
 */
export const SCREEN_PIXELS_PER_UNIT = (20 * 2) / PLAYER_BODY_UNITS;

/**
 * @typedef {object} PlatformSprite
 * @property {number} pixelsPerUnit Image pixels per Bopl unit, from Bopl's sprite data.
 * @property {number} imageWidth The whole image's width, in pixels.
 * @property {number} imageHeight The whole image's height, in pixels.
 * @property {{ x: number, y: number, width: number, height: number }} outline The box the art's opaque pixels fill.
 * @property {number} [cornerRadius] The outline's corner radius, for rounded rectangles.
 */

/** @type {Readonly<Record<string, PlatformSprite>>} */
export const platformSprites = {
	// snowblockLong.png: a long bar with fully round ends.
	[ImageName.PlatformLong]: {
		pixelsPerUnit: 39.974,
		imageWidth: 2048,
		imageHeight: 352,
		outline: { x: 15, y: 6, width: 2017, height: 339 },
		cornerRadius: 169,
	},
	// SnowBlockBig.png: a square with small rounded corners.
	[ImageName.PlatformBlock]: {
		pixelsPerUnit: 64,
		imageWidth: 814,
		imageHeight: 812,
		outline: { x: 6, y: 6, width: 800, height: 800 },
		cornerRadius: 96,
	},
	// SnowBlockCircle.png.
	[ImageName.PlatformCircle]: {
		pixelsPerUnit: 64,
		imageWidth: 487,
		imageHeight: 487,
		outline: { x: 3, y: 3, width: 480, height: 480 },
	},
};

/**
 * @param {string} imageName An ImageName.
 * @returns {number} Screen pixels per image pixel for that sprite.
 */
const screenScale = (imageName) =>
	SCREEN_PIXELS_PER_UNIT / platformSprites[imageName].pixelsPerUnit;

/**
 * A platform sprite's outline at Bopl's own size on screen.
 *
 * @param {string} imageName An ImageName from platformSprites.
 * @returns {{ width: number, height: number, cornerRadius: number }} Sizes in screen pixels; cornerRadius is 0 when the sprite has none.
 */
export const getPlatformSize = (imageName) => {
	const sprite = platformSprites[imageName];
	const scale = screenScale(imageName);

	return {
		width: sprite.outline.width * scale,
		height: sprite.outline.height * scale,
		cornerRadius: (sprite.cornerRadius ?? 0) * scale,
	};
};
