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
	{
		name: "Split Bridge",
		background: ImageName.Sky,
		platforms: [
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformLong,
				x: 375,
				y: 455,
				width: 430,
				height: 72,
				angle: -0.12,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformLong,
				x: 905,
				y: 455,
				width: 430,
				height: 72,
				angle: 0.12,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 640,
				y: 575,
				radius: 60,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 640,
				y: 260,
				radius: 72,
			},
		],
		spawns: [
			{ x: 320, y: 365 },
			{ x: 960, y: 365 },
			{ x: 490, y: 350 },
			{ x: 790, y: 350 },
		],
	},
	{
		name: "Stepping Stones",
		background: ImageName.Sky,
		platforms: [
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 245,
				y: 570,
				radius: 80,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 435,
				y: 480,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 625,
				y: 390,
				radius: 90,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 815,
				y: 305,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 1010,
				y: 225,
				radius: 80,
			},
		],
		spawns: [
			{ x: 245, y: 445 },
			{ x: 1010, y: 100 },
			{ x: 435, y: 365 },
			{ x: 815, y: 190 },
		],
	},
	{
		name: "Twin Peaks",
		background: ImageName.Sky,
		platforms: [
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 380,
				y: 300,
				width: 190,
				height: 190,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 900,
				y: 300,
				width: 190,
				height: 190,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformLong,
				x: 640,
				y: 545,
				width: 660,
				height: 110,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 640,
				y: 365,
				radius: 58,
			},
		],
		spawns: [
			{ x: 380, y: 160 },
			{ x: 900, y: 160 },
			{ x: 525, y: 440 },
			{ x: 755, y: 440 },
		],
	},
];
