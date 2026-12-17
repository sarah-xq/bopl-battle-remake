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
 * @property {number} lineWidth How thick the black line round the art's edge is, in image pixels. It's cut off and every platform draws the same line instead (see Platform.render()).
 * @property {PlatformThemeName} [theme] Platform style, which picks its boulder art and grass animation.
 * @property {number} [alpha] Opacity of the platform art, from 0 to 1.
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
		lineWidth: 4,
		theme: "snow",
		boulder: ImageName.Boulder2,
	},
	// SnowBlockBig.png: a square with small rounded corners.
	[ImageName.PlatformBlock]: {
		pixelsPerUnit: 64,
		imageWidth: 814,
		imageHeight: 812,
		outline: { x: 6, y: 6, width: 800, height: 800 },
		cornerRadius: 96,
		lineWidth: 6,
		theme: "snow",
		boulder: ImageName.Boulder2,
	},
	// SnowBlockCircle.png.
	[ImageName.PlatformCircle]: {
		pixelsPerUnit: 64,
		imageWidth: 487,
		imageHeight: 487,
		outline: { x: 3, y: 3, width: 480, height: 480 },
		lineWidth: 5,
		theme: "snow",
		boulder: ImageName.Boulder2,
	},
	// SnowBlockSmall.png: a small rounded snow block.
	[ImageName.PlatformSmall]: {
		pixelsPerUnit: 64,
		imageWidth: 579,
		imageHeight: 324,
		outline: { x: 4, y: 3, width: 570, height: 318 },
		cornerRadius: 96,
		lineWidth: 4,
		theme: "snow",
		boulder: ImageName.Boulder2,
	},
	// IceBlock.png: a portrait rounded block of clear blue ice.
	[ImageName.IceBlock]: {
		pixelsPerUnit: 64,
		imageWidth: 406,
		imageHeight: 544,
		outline: { x: 3, y: 4, width: 400, height: 537 },
		cornerRadius: 50,
		lineWidth: 6,
		alpha: 0.8,
		theme: "ice",
		boulder: ImageName.Boulder0,
	},
	// IceBlock_big.png: a wide rounded bar of clear blue ice.
	[ImageName.IceBlockBig]: {
		pixelsPerUnit: 64,
		imageWidth: 1470,
		imageHeight: 624,
		outline: { x: 2, y: 3, width: 1465, height: 619 },
		cornerRadius: 267,
		lineWidth: 6,
		alpha: 0.8,
		theme: "ice",
		boulder: ImageName.Boulder0,
	},
	// LongRect.png: a long grass capsule.
	[ImageName.PlatformGrassLong]: {
		pixelsPerUnit: 45.770897,
		imageWidth: 2048,
		imageHeight: 462,
		outline: { x: 41, y: 27, width: 1970, height: 409 },
		cornerRadius: 202,
		lineWidth: 4,
		theme: "grass",
		boulder: ImageName.Boulder1,
	},
	// MediumCapsule.png: a big grass capsule with rocks in its middle.
	[ImageName.MediumCapsule]: {
		pixelsPerUnit: 55.822826,
		imageWidth: 1024,
		imageHeight: 684,
		outline: { x: 6, y: 9, width: 1014, height: 667 },
		cornerRadius: 326,
		lineWidth: 4,
		theme: "grass",
		boulder: ImageName.Boulder1,
	},
	// SmallCapsule.png: a small grass capsule.
	[ImageName.PlatformGrassSmall]: {
		pixelsPerUnit: 64,
		imageWidth: 939,
		imageHeight: 594,
		outline: { x: 95, y: 124, width: 751, height: 346 },
		cornerRadius: 173,
		lineWidth: 4,
		theme: "grass",
		boulder: ImageName.Boulder1,
	},
	// boulder_0001.png also works as the round grass platform: it is a round
	// grass-edged rock, and there is no separate grass circle texture.
	[ImageName.PlatformGrassCircle]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 38, y: 38, width: 179, height: 180 },
		lineWidth: 3,
		theme: "grass",
		boulder: ImageName.Boulder1,
	},
	// boulder_0000 to boulder_0004: the rocks Rock Throw carves out, one per
	// platform style (ice, grass, snow, plain, metal). Their outlines are the
	// circle itself, measured from the images: Bopl's boxes leave a margin.
	[ImageName.Boulder0]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 38, y: 38, width: 179, height: 180 },
		lineWidth: 3,
	},
	[ImageName.Boulder1]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 38, y: 38, width: 179, height: 180 },
		lineWidth: 3,
	},
	[ImageName.Boulder2]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 38, y: 38, width: 179, height: 180 },
		lineWidth: 3,
	},
	[ImageName.Boulder3]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 38, y: 38, width: 179, height: 180 },
		lineWidth: 3,
	},
	[ImageName.Boulder4]: {
		pixelsPerUnit: 34.86328,
		imageWidth: 255,
		imageHeight: 256,
		outline: { x: 36, y: 35, width: 184, height: 183 },
		lineWidth: 3,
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
