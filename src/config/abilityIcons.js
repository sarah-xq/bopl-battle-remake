import { AbilityType } from "@src/enums.js";

/**
 * The abilities every player can cycle through, in order.
 *
 * @type {readonly AbilityTypeName[]}
 */
export const ABILITY_ORDER = [
	AbilityType.Grenade,
	AbilityType.GrowRay,
	AbilityType.ShrinkRay,
	AbilityType.Bow,
	AbilityType.DeathLaser,
	AbilityType.Rock,
	AbilityType.RockThrow,
];

/** The name shown under each ability's icon. */
/** @type {Readonly<Record<AbilityTypeName, string>>} */
export const ABILITY_LABELS = {
	[AbilityType.Grenade]: "GRENADE",
	[AbilityType.GrowRay]: "GROW RAY",
	[AbilityType.ShrinkRay]: "SHRINK RAY",
	[AbilityType.Bow]: "BOW",
	[AbilityType.DeathLaser]: "DEATH LASER",
	[AbilityType.Rock]: "ROCK",
	[AbilityType.RockThrow]: "ROCK THROW",
};

/**
 * Where each icon sits in AbilityIconsSheet.png, converted from the Unity
 * sprite metadata to canvas coordinates.
 *
 * @type {Readonly<Record<AbilityTypeName, SpriteFrameDefinition>>}
 */
export const ABILITY_ICON_FRAMES = {
	[AbilityType.Grenade]: { x: 1397, y: 28, width: 267, height: 240 },
	[AbilityType.GrowRay]: { x: 710, y: 1180, width: 285, height: 261 },
	[AbilityType.ShrinkRay]: { x: 1045, y: 1184, width: 299, height: 242 },
	[AbilityType.Bow]: { x: 1394, y: 596, width: 277, height: 275 },
	[AbilityType.DeathLaser]: { x: 1378, y: 1460, width: 305, height: 285 },
	[AbilityType.Rock]: { x: 720, y: 26, width: 268, height: 247 },
	[AbilityType.RockThrow]: { x: 40, y: 310, width: 273, height: 242 },
};

/**
 * What each player starts with, before they cycle anything.
 *
 * @type {readonly (readonly AbilityTypeName[])[]}
 */
export const DEFAULT_ABILITY_SETS = [
	[AbilityType.Grenade, AbilityType.Bow, AbilityType.Rock],
	[AbilityType.GrowRay, AbilityType.DeathLaser, AbilityType.RockThrow],
	[AbilityType.Bow, AbilityType.RockThrow, AbilityType.Grenade],
	[AbilityType.DeathLaser, AbilityType.ShrinkRay, AbilityType.Rock],
];

/** The static Bopl face used on the compact READY! card. */
export const READY_BOPL_FRAME = { x: 737, y: 2, width: 488, height: 280 };

/** Pieces of charSelect_Components.png used by the lobby buttons. */
export const SELECT_COMPONENT_FRAMES = {
	team: { x: 916, y: 112, width: 263, height: 137 },
	// The filled circle and its ring, used as the badge behind an ability icon.
	circleFill: { x: 1199, y: 385, width: 164, height: 164 },
	circleRing: { x: 1019, y: 385, width: 164, height: 164 },
	check: { x: 1676, y: 333, width: 58, height: 45 },
	arrow: { x: 1576, y: 491, width: 40, height: 69 },
	// One key cluster per ability row, in row order.
	abilityKeys: [
		{ x: 916, y: 386, width: 62, height: 44 },
		{ x: 916, y: 497, width: 62, height: 43 },
		{ x: 916, y: 443, width: 62, height: 43 },
	],
};

/** The twelve-frame Bopl idle loop from idle_final.png. */
export const BOPL_IDLE_FRAMES = [
	{ x: 0, y: 1.02675, width: 185.97325, height: 128.97325 },
	{ x: 200.04291, y: 0.04293, width: 175.90297, height: 129.88097 },
	{ x: 389.02676, y: 0.07611, width: 177.97325, height: 128.89713 },
	{ x: 574.0761, y: 1.02676, width: 181.92387, height: 128.96034 },
	{ x: 766.01294, y: 0.07613, width: 177.91096, height: 128.88097 },
	{ x: 11.02675, y: 130, width: 174.89713, height: 129.98709 },
	{ x: 200.07613, y: 131.07613, width: 170.89713, height: 128.92387 },
	{ x: 386.0761, y: 130, width: 172.89713, height: 130 },
	{ x: 573.0761, y: 130, width: 170.88399, height: 129.97325 },
	{ x: 761.0761, y: 130, width: 172.89713, height: 130 },
	{ x: 7.07612, y: 260, width: 169.84775, height: 130 },
	{ x: 197.07613, y: 260, width: 173.84775, height: 130 },
];

/** The swaying grass tufts in AnimatedGrass.png. */
export const GRASS_FRAMES = [
	{ x: 0, y: 0, width: 316, height: 119.92388 },
	{ x: 316.0761, y: 0, width: 315.9239, height: 116.84776 },
	{ x: 634.0761, y: 0, width: 313.91098, height: 115.84776 },
	{ x: 4.0761204, y: 120, width: 306.84778, height: 119.948685 },
	{ x: 321.0761, y: 120, width: 310.84778, height: 118.84776 },
	{ x: 634.0761, y: 120, width: 313.86752, height: 119.92388 },
	{ x: 0.076120496, y: 240, width: 315.9239, height: 119.92388 },
];

/** The keyboard, controller and mouse pieces of MouseIndicators.png. */
export const INPUT_ICON_FRAMES = {
	keyboard: { x: 37, y: 137, width: 199, height: 81 },
	controller: { x: 381.0761, y: 109.076, width: 173.84775, height: 143.92387 },
	mouse: { x: 246, y: 130, width: 62, height: 88 },
};
