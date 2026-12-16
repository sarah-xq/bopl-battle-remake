// How big each platform sprite is, so a platform's body matches its art.
// Each entry is measured off the image itself: the outline is the box its
// opaque pixels fill (the rest is transparent margin), and the corner is
// the radius of the outline's rounded corners, both in image pixels. The
// pixels per unit come from Bopl's own sprite data, so platforms come out
// at Bopl's own size next to the player.

import { ImageName } from "../enums.js";
import { PLAYER_BODY_UNITS } from "./sprites.js";

/**
 * Screen pixels per Bopl unit: a 20-pixel radius for the player's
 * PLAYER_BODY_UNITS-wide body. The player's own art is drawn a little
 * smaller than this (PLAYER_ART_RADIUS in Player.js).
 */
export const SCREEN_PIXELS_PER_UNIT = (20 * 2) / PLAYER_BODY_UNITS;

/**
 * @typedef {object} PlatformSprite
 * @property {number} pixelsPerUnit Image pixels per Bopl unit, from Bopl's sprite data.
 * @property {number} imageWidth The whole image's width, in pixels.
 * @property {number} imageHeight The whole image's height, in pixels.
 * @property {{ x: number, y: number, width: number, height: number }} outline The box the art's opaque pixels fill.
 * @property {number} [cornerRadius] The outline's corner radius, for rounded rectangles.
 * @property {string} [boulder] The boulder Rock Throw carves out of this platform, in the same style.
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
		boulder: ImageName.Boulder2,
	},
	// SnowBlockBig.png: a square with small rounded corners.
	[ImageName.PlatformBlock]: {
		pixelsPerUnit: 64,
		imageWidth: 814,
		imageHeight: 812,
		outline: { x: 6, y: 6, width: 800, height: 800 },
		cornerRadius: 96,
		boulder: ImageName.Boulder2,
	},
	// SnowBlockCircle.png.
	[ImageName.PlatformCircle]: {
		pixelsPerUnit: 64,
		imageWidth: 487,
		imageHeight: 487,
		outline: { x: 3, y: 3, width: 480, height: 480 },
		boulder: ImageName.Boulder2,
	},
	// boulder_0000 to boulder_0004: the rocks Rock Throw carves out, one per
	// platform style (ice, grass, snow, plain, metal).
	[ImageName.Boulder0]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 34, y: 35, width: 187, height: 186 },
	},
	[ImageName.Boulder1]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 29, y: 33, width: 201, height: 190 },
	},
	[ImageName.Boulder2]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 34, y: 35, width: 187, height: 186 },
	},
	[ImageName.Boulder3]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 34, y: 35, width: 187, height: 186 },
	},
	[ImageName.Boulder4]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 34, y: 32, width: 189, height: 189 },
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
