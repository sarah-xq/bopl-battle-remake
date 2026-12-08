// Every map as data. Arena builds itself from one of these.
// Positions are the centre of each piece, in pixels; angles are in radians.
// A platform's size comes from its sprite in config/platforms.js, unless the
// entry gives width/height (or radius) itself.

import { ImageName } from "../enums.js";

/** @type {readonly MapDefinition[]} */
export const maps = [
	// Three floating islands.
	{
		name: "Islands",
		background: ImageName.Sky,
		// Sizes come from each sprite (config/platforms.js), at Bopl's own scale:
		// the long bar is about 980 x 165, a block about 243 square, and the
		// circle about 146 across.
		platforms: [
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformLong,
				x: 640,
				y: 570,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 200,
				y: 260,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 1080,
				y: 260,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 640,
				y: 230,
			},
		],
		// Just above each platform's top, so players drop onto it.
		spawns: [
			{ x: 460, y: 455 },
			{ x: 820, y: 455 },
			{ x: 200, y: 105 },
			{ x: 1080, y: 105 },
		],
	},
	// Three floating islands.
	{
		name: "Islands 2",
		background: ImageName.Sky,
		// Sizes come from each sprite (config/platforms.js), at Bopl's own scale:
		// the long bar is about 980 x 165, a block about 243 square, and the
		// circle about 146 across.
		platforms: [
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformLong,
				x: 640,
				y: 570,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 200,
				y: 260,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 1080,
				y: 260,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 640,
				y: 230,
			},
		],
		// Just above each platform's top, so players drop onto it.
		spawns: [
			{ x: 460, y: 455 },
			{ x: 820, y: 455 },
			{ x: 200, y: 105 },
			{ x: 1080, y: 105 },
		],
	},
];
