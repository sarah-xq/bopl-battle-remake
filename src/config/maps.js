// Every map as data. Arena builds itself from one of these.
// Positions are the centre of each piece, in pixels; angles are in radians.

import { ImageName } from "../enums.js";

/** @type {readonly MapDefinition[]} */
export const maps = [
	// Three floating islands.
	{
		name: "Islands",
		background: ImageName.Sky,
		platforms: [
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformLong,
				x: 640,
				y: 500,
				width: 520,
				height: 60,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 300,
				y: 330,
				width: 140,
				height: 200,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 980,
				y: 330,
				width: 140,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 640,
				y: 230,
				radius: 50,
			},
		],
		spawns: [
			{ x: 460, y: 440 },
			{ x: 820, y: 440 },
			{ x: 300, y: 230 },
			{ x: 980, y: 230 },
		],
	},
	// Three floating islands.
	{
		name: "Islands 2",
		background: ImageName.Sky,
		platforms: [
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformLong,
				x: 640,
				y: 500,
				width: 520,
				height: 60,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 300,
				y: 330,
				width: 140,
				height: 200,
			},
			{
				shape: "rounded-rectangle",
				image: ImageName.PlatformBlock,
				x: 980,
				y: 330,
				width: 140,
			},
			{
				shape: "circle",
				image: ImageName.PlatformCircle,
				x: 640,
				y: 230,
				radius: 50,
			},
		],
		spawns: [
			{ x: 460, y: 440 },
			{ x: 820, y: 440 },
			{ x: 300, y: 230 },
			{ x: 980, y: 230 },
		],
	},
];
