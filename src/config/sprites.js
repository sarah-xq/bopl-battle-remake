// Frame rectangles in the sprite sheets listed in src/assets.js.
// Generated from the Unity sprite metadata (rects and pivots) in
// assets/BOPL_HOLY_GRAIL/Assets/Sprite/*.json, converted to canvas coordinates.
//
// The player art is pure green (#00ff00): tint it to each player's colour.
//
// The sheets aren't drawn at one scale. Each keeps the pixels per unit Unity
// drew it at (m_PixelsToUnits in the metadata), and art is pixels /
// pixelsPerUnit Unity units across. Scale by that, not by pixel size, or the
// player grows and shrinks between animations: walk is 55 and idle is 60.
import { ImageName } from "@src/enums.js";

/**
 * The player's collision circle's diameter, in Unity units. In every sheet
 * the blob's feet sit about 1.03 units below its pivot, and the prefab puts the
 * pivot on the body's centre, so the circle has a radius of about 1.03. The
 * art is wider than that (2.8 units idle, up to 3.6 running) and hangs over
 * the circle's sides, as in the original: measure by the feet, not the width.
 */
export const PLAYER_BODY_UNITS = 2.06;

/**
 * A frame that knows where it's drawn from. The offset puts the frame's pivot
 * on the centre of the Matter body, and differs by frame because the art sits
 * differently in each one.
 *
 * @param {number} x Left edge in the image.
 * @param {number} y Top edge in the image.
 * @param {number} width Frame width.
 * @param {number} height Frame height.
 * @param {number} [offsetX] Where to draw the frame's left edge, from the centre.
 * @param {number} [offsetY] Where to draw the frame's top edge, from the centre.
 * @returns {AnchoredFrame} The frame.
 */
export const frame = (
	x,
	y,
	width,
	height,
	offsetX = -width / 2,
	offsetY = -height / 2,
) => ({
	x,
	y,
	width,
	height,
	offset: { x: offsetX, y: offsetY },
});

/**
 * Locomotion and death, shared by every player.
 */
export const playerSheets = {
	/** PlayerIdleState. 12 frames from idle_final.png. */
	idle: {
		image: ImageName.PlayerIdle,
		pixelsPerUnit: 60,
		frames: [
			frame(0, 1, 186, 129, -95, -64),
			frame(200, 0, 176, 130, -85, -65),
			frame(389, 0, 178, 129, -83, -65),
			frame(574, 1, 182, 129, -87, -64),
			frame(766, 0, 178, 129, -85, -65),
			frame(11, 130, 175, 130, -84, -65),
			frame(200, 131, 171, 129, -83, -64),
			frame(386, 130, 173, 130, -86, -65),
			frame(573, 130, 171, 130, -88, -65),
			frame(761, 130, 173, 130, -89, -65),
			frame(7, 260, 170, 130, -88, -65),
			frame(197, 260, 174, 130, -86, -65),
		],
	},
	/** PlayerWalkState. 7 frames from run_CLEAN.png. */
	walk: {
		image: ImageName.PlayerWalk,
		pixelsPerUnit: 55,
		frames: [
			frame(67, 12, 200, 114, -79, -55),
			frame(356, 13, 211, 113, -82, -54),
			frame(654, 6, 208, 122, -76, -61),
			frame(70, 129, 198, 127, -76, -66),
			frame(356, 128, 196, 128, -82, -67),
			frame(644, 128, 199, 128, -86, -67),
			frame(52, 261, 218, 123, -94, -62),
		],
	},
	/** Turning around while walking. 5 frames from RunTurnAround.png. */
	turn: {
		image: ImageName.PlayerTurn,
		pixelsPerUnit: 60,
		frames: [
			frame(0, 0, 292, 128, -146, -64),
			frame(292, 0, 292, 128, -146, -64),
			frame(584, 0, 292, 128, -146, -64),
			frame(0, 128, 292, 128, -146, -64),
			frame(292, 128, 292, 128, -146, -64),
		],
	},
	/** PlayerJumpState: rising, up to the apex. 8 frames from fallLeft.png. */
	jump: {
		image: ImageName.PlayerJumpFall,
		pixelsPerUnit: 60,
		frames: [
			frame(15, 94, 153, 197, -89, -82),
			frame(236, 100, 172, 205, -98, -76),
			frame(483, 97, 142, 196, -81, -79),
			frame(697, 99, 160, 180, -97, -77),
			frame(938, 101, 151, 176, -86, -75),
			frame(1162, 99, 163, 162, -92, -77),
			frame(1380, 99, 179, 146, -103, -77),
			frame(1629, 102, 166, 130, -85, -74),
		],
	},
	/** PlayerFallState: turning over after the apex, before fallLoop. 9 frames from fallLeft.png. */
	fallStart: {
		image: ImageName.PlayerJumpFall,
		pixelsPerUnit: 60,
		frames: [
			frame(13, 423, 176, 128, -91, -73),
			frame(235, 423, 188, 126, -99, -73),
			frame(483, 415, 166, 139, -80, -81),
			frame(714, 414, 163, 142, -80, -82),
			frame(942, 400, 162, 156, -82, -96),
			frame(1174, 388, 157, 168, -80, -108),
			frame(1403, 388, 159, 168, -81, -108),
			frame(1633, 379, 158, 177, -80, -117),
			frame(23, 688, 157, 188, -81, -128),
		],
	},
	/** PlayerFallState: falling, looped. 11 frames from FallLeftLoop.png. */
	fallLoop: {
		image: ImageName.PlayerFallLoop,
		pixelsPerUnit: 60,
		frames: [
			frame(21, 0, 159, 236, -83, -176),
			frame(249, 0, 161, 236, -85, -176),
			frame(479, 0, 160, 236, -84, -176),
			frame(712, 0, 157, 236, -82, -176),
			frame(22, 320, 157, 236, -82, -176),
			frame(252, 320, 156, 236, -82, -176),
			frame(482, 320, 156, 237, -81, -176),
			frame(712, 320, 157, 236, -82, -176),
			frame(22, 640, 157, 236, -81, -176),
			frame(252, 640, 157, 237, -81, -176),
			frame(482, 640, 156, 237, -81, -176),
		],
	},
	/** Squash on landing, before Idle or Walk. 6 frames from land_final.png. */
	land: {
		image: ImageName.PlayerLand,
		pixelsPerUnit: 60,
		frames: [
			frame(15, 25, 334, 103, -174, -41),
			frame(377, 32, 365, 98, -189, -34),
			frame(9, 164, 350, 96, -180, -34),
			frame(416, 146, 275, 113, -150, -52),
			frame(71, 264, 226, 127, -117, -66),
			frame(470, 266, 199, 124, -96, -64),
		],
	},
	/**
	 * PlayerSpawnState: drops of slime gathering into a blob. 20 frames from
	 * spawn.png; the last five are a plain wobbling blob with no face.
	 */
	spawn: {
		image: ImageName.PlayerSpawn,
		pixelsPerUnit: 70,
		frames: [
			frame(0, 0, 374, 368, -187, -184),
			frame(374, 0, 374, 368, -187, -184),
			frame(748, 0, 374, 368, -187, -184),
			frame(1122, 0, 374, 368, -187, -184),
			frame(1496, 0, 374, 368, -187, -184),
			frame(0, 368, 374, 368, -187, -184),
			frame(374, 368, 374, 368, -187, -184),
			frame(748, 368, 374, 368, -187, -184),
			frame(1122, 368, 374, 368, -187, -184),
			frame(1496, 368, 374, 368, -187, -184),
			frame(0, 736, 374, 368, -187, -184),
			frame(374, 736, 374, 368, -187, -184),
			frame(748, 736, 374, 368, -187, -184),
			frame(1122, 736, 374, 368, -187, -184),
			frame(1496, 736, 374, 368, -187, -184),
			frame(0, 1104, 374, 368, -187, -184),
			frame(374, 1104, 374, 368, -187, -184),
			frame(748, 1104, 374, 368, -187, -184),
			frame(1122, 1104, 374, 368, -187, -184),
			frame(1496, 1104, 374, 368, -187, -184),
		],
	},
	/** PlayerDeathState: the splat. 19 frames from death2.png. */
	death: {
		image: ImageName.PlayerDeath,
		pixelsPerUnit: 50,
		frames: [
			frame(610, 142, 144, 96, -65, -45),
			frame(935, 23, 385, 322, -190, -164),
			frame(1354, 1, 441, 365, -221, -186),
			frame(0, 386, 443, 357, -225, -175),
			frame(454, 386, 432, 362, -221, -175),
			frame(900, 381, 450, 333, -225, -180),
			frame(1395, 424, 384, 310, -180, -137),
			frame(18, 748, 426, 374, -207, -187),
			frame(461, 785, 435, 311, -214, -150),
			frame(910, 748, 440, 351, -215, -187),
			frame(1359, 783, 441, 318, -216, -152),
			frame(7, 1122, 397, 362, -218, -187),
			frame(572, 1123, 244, 334, -103, -186),
			frame(1025, 1131, 240, 319, -100, -178),
			frame(1476, 1137, 235, 313, -99, -172),
			frame(150, 1609, 209, 211, -75, -74),
			frame(450, 1496, 450, 374, -225, -187),
			frame(900, 1496, 450, 374, -225, -187),
			frame(1350, 1496, 450, 374, -225, -187),
		],
	},
};

/**
 * What the player looks like while using each ability.
 */
export const abilitySheets = {
	/** Grenade: throwing in the air. 10 frames from throwGrenadeAir.png. */
	grenadeThrowAir: {
		image: ImageName.GrenadeThrowAir,
		pixelsPerUnit: 64,
		frames: [
			frame(42, 24, 183, 159, -85, -86),
			frame(296, 36, 187, 145, -87, -74),
			frame(552, 33, 209, 149, -86, -77),
			frame(783, 35, 209, 147, -110, -75),
			frame(33, 254, 199, 147, -95, -76),
			frame(304, 253, 171, 136, -79, -77),
			frame(563, 249, 183, 141, -75, -81),
			frame(814, 248, 180, 141, -78, -82),
			frame(59, 475, 166, 140, -68, -75),
			frame(316, 482, 154, 140, -66, -68),
		],
	},
	/** Grenade: throwing on the ground. 6 frames from throwGrenadeUp2Ground.png. */
	grenadeThrowGround: {
		image: ImageName.GrenadeThrowGround,
		pixelsPerUnit: 64,
		frames: [
			frame(297, 39, 193, 144, -85, -71),
			frame(557, 42, 196, 139, -80, -68),
			frame(812, 41, 194, 141, -80, -69),
			frame(46, 256, 187, 145, -82, -74),
			frame(311, 240, 157, 160, -71, -90),
			frame(566, 245, 157, 155, -72, -85),
		],
	},
	/** Grenade: throwing upward. 2 frames from throwGrenadeUp2.png. */
	grenadeThrowUp: {
		image: ImageName.GrenadeThrowUp,
		pixelsPerUnit: 64,
		frames: [
			frame(306, 38, 185, 143, -77, -72),
			frame(56, 240, 159, 156, -72, -90),
		],
	},
	/** Shrink + Grow Ray: the player turns into the ray gun and back. 12 frames from QuantumTransform.png. */
	ray: {
		image: ImageName.Ray,
		pixelsPerUnit: 60,
		frames: [
			frame(186, 115, 117, 248, -55, -135),
			frame(688, 45, 83, 376, -36, -205),
			frame(1127, 117, 213, 251, -80, -133),
			frame(1585, 186, 291, 152, -105, -64),
			frame(139, 677, 277, 167, -103, -73),
			frame(631, 678, 256, 178, -93, -72),
			frame(1111, 674, 260, 185, -96, -76),
			frame(1585, 560, 238, 302, -105, -190),
			frame(99, 1047, 211, 311, -143, -203),
			frame(581, 1150, 258, 214, -144, -100),
			frame(1135, 1148, 192, 217, -72, -102),
			frame(1610, 1141, 188, 204, -80, -109),
		],
	},
	/** Shrink + Grow Ray: eating a player two size tiers smaller. 12 frames from bite.png. */
	eat: {
		image: ImageName.Eat,
		pixelsPerUnit: 60,
		frames: [
			frame(186, 657, 169, 125, -84, -61),
			frame(1, 270, 217, 158, -77, -94),
			frame(281, 1, 221, 158, -77, -94),
			frame(12, 3, 251, 132, -81, -68),
			frame(7, 138, 255, 128, -81, -64),
			frame(283, 171, 217, 127, -81, -63),
			frame(9, 566, 172, 125, -83, -61),
			frame(6, 436, 171, 125, -83, -61),
			frame(7, 704, 162, 139, -82, -75),
			frame(226, 415, 189, 107, -92, -43),
			frame(236, 303, 182, 108, -89, -46),
			frame(1, 849, 172, 115, -83, -51),
		],
	},
	/** Bow and Arrow: turning into the bow, drawing, and back. The arrow is in projectileSheets. 17 frames from BowTransform.png. */
	bow: {
		image: ImageName.Bow,
		pixelsPerUnit: 70,
		frames: [
			frame(94, 291, 292, 120, -141, -39),
			frame(470, 308, 470, 113, -235, -22),
			frame(1032, 256, 295, 251, -143, -74),
			frame(1526, 61, 249, 353, -119, -269),
			frame(1881, 0, 456, 342, -234, -330),
			frame(2385, 20, 394, 342, -200, -310),
			frame(2867, 38, 366, 341, -188, -292),
			frame(3350, 98, 342, 341, -175, -232),
			frame(75, 648, 313, 347, -160, -189),
			frame(551, 652, 301, 359, -154, -185),
			frame(1023, 653, 296, 359, -152, -184),
			frame(1411, 531, 456, 314, -234, -306),
			frame(1889, 531, 461, 284, -226, -306),
			frame(2415, 646, 350, 264, -170, -191),
			frame(2958, 641, 198, 301, -97, -196),
			frame(3455, 641, 152, 311, -70, -196),
			frame(139, 1259, 199, 183, -96, -85),
		],
	},
	/** Death Laser: firing in the air. 13 frames from beamAir.png. */
	deathLaserAir: {
		image: ImageName.LaserAir,
		pixelsPerUnit: 60,
		frames: [
			frame(10, 4, 291, 231, -77, -77),
			frame(295, 324, 196, 132, -81, -73),
			frame(3, 528, 246, 263, -79, -179),
			frame(263, 583, 248, 267, -81, -182),
			frame(4, 251, 263, 266, -84, -177),
			frame(5, 805, 250, 250, -78, -164),
			frame(303, 14, 207, 294, -145, -120),
			frame(175, 1179, 150, 305, -85, -121),
			frame(334, 1387, 150, 309, -82, -130),
			frame(267, 860, 149, 309, -81, -89),
			frame(10, 1057, 148, 310, -80, -93),
			frame(2, 1372, 148, 308, -80, -92),
			frame(5, 1688, 147, 308, -81, -91),
		],
	},
	/** Death Laser: firing on the ground. 12 frames from Beam_ground.png. */
	deathLaserGround: {
		image: ImageName.LaserGround,
		pixelsPerUnit: 60,
		frames: [
			frame(531, 470, 175, 122, -84, -54),
			frame(810, 536, 192, 125, -108, -56),
			frame(553, 347, 246, 115, -103, -52),
			frame(284, 224, 258, 132, -101, -63),
			frame(325, 92, 266, 129, -104, -61),
			frame(606, 213, 265, 131, -114, -62),
			frame(23, 177, 255, 127, -146, -58),
			frame(676, 81, 259, 125, -152, -56),
			frame(188, 609, 180, 120, -85, -51),
			frame(810, 416, 199, 118, -82, -49),
			frame(2, 547, 183, 120, -83, -51),
			frame(2, 669, 174, 121, -84, -52),
		],
	},
	/** Death Laser: the hand holding the staff, on the ground. 4 frames from Beam_ground.png. */
	deathLaserGroundHand: {
		image: ImageName.LaserGround,
		pixelsPerUnit: 60,
		frames: [
			frame(348, 7, 309, 75, -109, -47),
			frame(4, 99, 312, 74, -115, -46),
			frame(667, 8, 311, 70, -115, -44),
			frame(26, 6, 312, 70, -115, -44),
		],
	},
	/** Death Laser: firing upward on the ground. 5 frames from Beam_ground.png. */
	deathLaserUp: {
		image: ImageName.LaserGround,
		pixelsPerUnit: 60,
		frames: [
			frame(524, 596, 177, 122, -106, -53),
			frame(230, 487, 174, 120, -104, -52),
			frame(551, 808, 171, 139, -89, -71),
			frame(704, 667, 171, 139, -89, -71),
			frame(379, 812, 170, 139, -90, -71),
		],
	},
	/** Death Laser: the hand, firing upward on the ground. 5 frames from Beam_ground.png. */
	deathLaserUpHand: {
		image: ImageName.LaserGround,
		pixelsPerUnit: 60,
		frames: [
			frame(12, 313, 249, 91, -132, -57),
			frame(729, 471, 72, 72, 28, -64),
			frame(430, 494, 85, 197, -18, -220),
			frame(4, 800, 86, 199, -18, -219),
			frame(106, 797, 85, 202, -17, -220),
		],
	},
	/** Death Laser: the staff, firing upward on the ground. 2 frames from Beam_ground.png. */
	deathLaserUpStaff: {
		image: ImageName.LaserGround,
		pixelsPerUnit: 60,
		frames: [
			frame(271, 359, 249, 126, -132, -57),
			frame(8, 412, 204, 132, -104, -64),
		],
	},
	/** Invulnerable Rock. 1 frames from PhysicsBall.png. */
	rock: {
		image: ImageName.Rock,
		pixelsPerUnit: 65,
		frames: [frame(115, 115, 282, 282, -141, -141)],
	},
	/** Rock Throw (Bopl's Macho Throw): carving out the rock, holding it, and throwing. 43 frames from MachoThrow3.png. */
	rockThrow: {
		image: ImageName.RockThrow,
		pixelsPerUnit: 25,
		frames: [
			frame(340, 1270, 156, 70, -41, -36),
			frame(741, 628, 184, 89, -73, -57),
			frame(199, 641, 182, 113, -73, -82),
			frame(0, 168, 228, 146, -103, -115),
			frame(324, 0, 313, 161, -130, -129),
			frame(5, 2, 318, 165, -134, -134),
			frame(641, 6, 280, 142, -120, -108),
			frame(230, 338, 207, 84, -81, -54),
			frame(176, 929, 173, 92, -60, -59),
			frame(167, 1443, 146, 127, -45, -96),
			frame(739, 496, 140, 132, -41, -100),
			frame(426, 472, 123, 150, -32, -112),
			frame(892, 150, 128, 157, -34, -125),
			frame(888, 456, 123, 171, -44, -138),
			frame(182, 758, 174, 171, -49, -140),
			frame(519, 1241, 155, 189, -52, -158),
			frame(682, 1111, 156, 212, -56, -181),
			frame(860, 926, 160, 211, -62, -178),
			frame(553, 648, 175, 209, -81, -177),
			frame(230, 425, 196, 212, -82, -176),
			frame(0, 918, 176, 207, -81, -177),
			frame(2, 492, 196, 212, -82, -176),
			frame(731, 718, 169, 207, -73, -176),
			frame(2, 1328, 165, 210, -68, -177),
			frame(358, 850, 168, 208, -68, -176),
			frame(531, 858, 166, 208, -67, -175),
			frame(174, 1232, 165, 209, -67, -177),
			frame(384, 641, 165, 209, -69, -177),
			frame(703, 933, 156, 176, -68, -142),
			frame(521, 1066, 156, 174, -69, -141),
			frame(344, 1340, 150, 176, -63, -144),
			frame(657, 147, 231, 179, -47, -145),
			frame(329, 162, 224, 175, -46, -143),
			frame(4, 316, 225, 173, -47, -141),
			frame(559, 326, 221, 167, -47, -134),
			frame(555, 494, 178, 151, -43, -118),
			frame(898, 308, 119, 144, -42, -110),
			frame(441, 338, 111, 131, -41, -97),
			frame(782, 385, 102, 89, -48, -54),
			frame(925, 6, 96, 67, -44, -31),
			frame(923, 73, 86, 50, -50, -16),
			frame(180, 1023, 170, 209, -71, -175),
			frame(350, 1061, 167, 207, -81, -173),
		],
	},
};

/**
 * What abilities launch.
 */
export const projectileSheets = {
	/** Grenade. 1 frames from grenade3.png. */
	grenade: {
		image: ImageName.Grenade,
		pixelsPerUnit: 45,
		frames: [frame(76, 72, 101, 112, -49, -62)],
	},
	/** Arrow. 1 frames from BowTransform.png. */
	arrow: {
		image: ImageName.Bow,
		pixelsPerUnit: 70,
		frames: [frame(663, 1035, 82, 341, -42, -54)],
	},
};

/**
 * One-off effects that play where something happened.
 */
export const effectSheets = {
	/**
	 * Rock Throw: the dust that bursts up as the rock is pulled out of the
	 * ground. 11 frames from MachoSmoke.png, drawn in black to be tinted,
	 * anchored where they touch the ground.
	 */
	machoSmoke: {
		image: ImageName.MachoSmoke,
		pixelsPerUnit: 45,
		frames: [
			frame(15, 1284, 556, 182, -259, -137),
			frame(617, 1171, 606, 259, -279, -210),
			frame(1346, 1, 636, 316, -283, -250),
			frame(671, 5, 661, 341, -301, -275),
			frame(1315, 768, 617, 387, -279, -320),
			frame(655, 786, 602, 371, -292, -301),
			frame(10, 873, 602, 393, -298, -320),
			frame(12, 444, 630, 421, -317, -347),
			frame(671, 354, 638, 427, -321, -354),
			frame(1338, 329, 641, 429, -319, -358),
			frame(12, 1, 652, 435, -326, -363),
		],
	},
	/**
	 * Something falling into the water: a column of water shoots up and falls
	 * back into ripples. 23 frames from WaterSplash.png, anchored at the
	 * bottom centre, where the water's surface is.
	 */
	splash: {
		image: ImageName.WaterSplash,
		pixelsPerUnit: 35,
		frames: [
			frame(0, 0, 467, 545, -233.5, -545),
			frame(467, 0, 467, 545, -233.5, -545),
			frame(934, 0, 467, 545, -233.5, -545),
			frame(1401, 0, 467, 545, -233.5, -545),
			frame(1868, 0, 467, 545, -233.5, -545),
			frame(2335, 0, 467, 545, -233.5, -545),
			frame(2802, 0, 467, 545, -233.5, -545),
			frame(3269, 0, 467, 545, -233.5, -545),
			frame(0, 545, 467, 545, -233.5, -545),
			frame(467, 545, 467, 545, -233.5, -545),
			frame(931, 545, 467, 545, -233.5, -545),
			frame(1401, 545, 467, 545, -233.5, -545),
			frame(1868, 545, 467, 545, -233.5, -545),
			frame(2335, 545, 467, 545, -233.5, -545),
			frame(2802, 545, 467, 545, -233.5, -545),
			frame(3269, 545, 467, 545, -233.5, -545),
			frame(0, 1090, 467, 545, -233.5, -545),
			frame(467, 1090, 467, 545, -233.5, -545),
			frame(934, 1090, 467, 545, -233.5, -545),
			frame(1401, 1090, 467, 545, -233.5, -545),
			frame(1868, 1090, 467, 545, -233.5, -545),
			frame(2335, 1090, 467, 545, -233.5, -545),
			frame(2802, 1090, 467, 545, -233.5, -545),
		],
	},
	/**
	 * Grenade explosion: white flash, fireball, then smoke. Frames 1 to 14 from
	 * MineExplosion.png; frame 0, a black dot, is left out.
	 */
	explosion: {
		image: ImageName.Explosion,
		pixelsPerUnit: 20,
		frames: [
			frame(537, 165, 150, 150, -72, -76),
			frame(871, 108, 292, 264, -147, -133),
			frame(1241, 39, 376, 339, -186, -202),
			frame(1638, 15, 407, 383, -198, -226),
			frame(0, 418, 407, 377, -200, -220),
			frame(411, 405, 390, 382, -198, -235),
			frame(861, 399, 311, 399, -157, -241),
			frame(1274, 461, 313, 257, -153, -179),
			frame(1681, 457, 318, 263, -155, -183),
			frame(44, 855, 325, 263, -156, -184),
			frame(451, 854, 328, 264, -158, -185),
			frame(861, 850, 334, 272, -157, -189),
			frame(1269, 851, 328, 271, -158, -188),
			frame(1732, 852, 271, 270, -104, -187),
		],
	},
	/** Death Laser: the orb burst at the front of the beam. 6 frames from beamOrb.png. */
	laserOrb: {
		image: ImageName.LaserOrb,
		pixelsPerUnit: 60,
		frames: [
			frame(375, 22, 192, 158),
			frame(1165, 48, 214, 213),
			frame(1421, 17, 181, 216),
			frame(37, 178, 185, 194),
			frame(887, 179, 213, 197),
			frame(1057, 736, 165, 183),
		],
	},
	/** Death Laser: the impact burst at the end of the beam. 8 frames from beamHit.png. */
	laserHit: {
		image: ImageName.LaserHit,
		pixelsPerUnit: 60,
		frames: [
			frame(877, 8, 138, 232),
			frame(876, 256, 129, 248),
			frame(12, 354, 212, 253),
			frame(469, 327, 170, 279),
			frame(14, 631, 153, 245),
			frame(844, 788, 152, 241),
			frame(6, 887, 147, 234),
			frame(375, 876, 141, 245),
		],
	},
};

/**
 * The rock Rock Throw carves out of a platform, one per platform theme.
 *
 * @type {readonly SpriteSheet[]}
 */
export const boulderSheets = [
	{
		image: ImageName.Boulder0,
		pixelsPerUnit: 34.86328,
		frames: [frame(34, 35, 187, 186, -94, -93)],
	},
	{
		image: ImageName.Boulder1,
		pixelsPerUnit: 34.86328,
		frames: [frame(29, 33, 201, 190, -98, -95)],
	},
	{
		image: ImageName.Boulder2,
		pixelsPerUnit: 34.86328,
		frames: [frame(34, 35, 187, 186, -94, -93)],
	},
	{
		image: ImageName.Boulder3,
		pixelsPerUnit: 34.86328,
		frames: [frame(34, 35, 187, 186, -94, -93)],
	},
	{
		image: ImageName.Boulder4,
		pixelsPerUnit: 34.86328,
		frames: [frame(34, 32, 189, 189, -93, -96)],
	},
];

/** The swaying grass tufts in AnimatedGrass.png, for grass platforms. */
export const GRASS_FRAMES = [
	{ x: 0, y: 0, width: 316, height: 119.92388 },
	{ x: 316.0761, y: 0, width: 315.9239, height: 116.84776 },
	{ x: 634.0761, y: 0, width: 313.91098, height: 115.84776 },
	{ x: 4.0761204, y: 120, width: 306.84778, height: 119.948685 },
	{ x: 321.0761, y: 120, width: 310.84778, height: 118.84776 },
	{ x: 634.0761, y: 120, width: 313.86752, height: 119.92388 },
	{ x: 0.076120496, y: 240, width: 315.9239, height: 119.92388 },
];

/**
 * The arena's scenery: foam drifting on the water, and the big clouds on
 * the horizon behind the platforms.
 */
export const scenerySheets = {
	/** A fleck of foam forming and fading on the water. 7 frames from WaterWave.png. */
	foam: {
		image: ImageName.WaterFoam,
		pixelsPerUnit: 35,
		frames: [
			frame(0, 0, 73, 27),
			frame(73, 0, 73, 27),
			frame(146, 0, 73, 27),
			frame(0, 27, 73, 27),
			frame(73, 27, 73, 27),
			frame(146, 27, 73, 27),
			frame(0, 54, 73, 27),
		],
	},
	/**
	 * The sky's pieces from SkyComp_optimized.png: two banks of puffy clouds,
	 * cut flat along the bottom to sit on the horizon (pieces 7 and 0), and
	 * the little cubes that float in the sky (pieces 2, 5, 4 and 6).
	 */
	sky: {
		image: ImageName.SkyClouds,
		pixelsPerUnit: 60,
		clouds: [frame(1714, 1031, 2374, 1017), frame(10, 854, 1715, 1194)],
		cubes: [
			frame(1839, 1, 593, 476),
			frame(2799, 142, 676, 752),
			frame(3576, 185, 379, 382),
			frame(3701, 721, 169, 121),
		],
	},
};
