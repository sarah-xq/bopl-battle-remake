// Central manifest passed to Game while it constructs image, font, and sound services.
// Add an entry here for every asset in assets/, using a name from enums.js.
import {
	getSoundName,
	getSoundPath,
	soundGroups,
	soundVolumes,
} from "./config/sounds.js";
import { FontName, ImageName, MusicName } from "./enums.js";

const SOUND_VOLUME = 0.4;
const MUSIC_VOLUME = 0.3;
// Sound groups that repeat until stopped.
const LOOPING_SOUND_GROUPS = new Set(["beam-loop-low"]);

/** Music files, straight from the extracted Bopl audio folder. */
/** @type {Record<string, string>} */
const MUSIC_FILES = {
	[MusicName.FriendshipIntro]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/FRIENDSHIP_LoopIntro-06262021.ogg",
	[MusicName.FriendshipLoop]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/FRIENDSHIP_Loop-06262021.ogg",
	[MusicName.TheBoplIntro]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/THE_BOPL_LoopIntro(with reverb tail)-06262021.ogg",
	[MusicName.TheBoplLoop]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/THE_BOPL_Loop-06262021.ogg",
	[MusicName.PumpItUpIntro]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/PUMPITUP-LoopIntro-30Sep2023.ogg",
	[MusicName.PumpItUpLoop]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/PUMPITUP-Loop-30Sep2024.ogg",
	[MusicName.LightningCruiserIntro]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/LIGHTNINGCRUISER-LoopIntro-30sep2023.ogg",
	[MusicName.LightningCruiserLoop]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/LIGHTNINGCRUISER-Loop-30sep2023.ogg",
	[MusicName.DontGetHitIntro]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/DONTGETHIT_REDUX-LoopIntro-14NOV2023_BOOSTED.ogg",
	[MusicName.DontGetHitLoop]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/DONTGETHIT_REDUX-Loop-14NOV2023_BOOSTED.ogg",
	[MusicName.BattleBlobsIntro]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/BATTLE_BLOBS_LoopIntro-02152022.ogg",
	[MusicName.BattleBlobsLoop]:
		"./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/BATTLE_BLOBS_Loop-02152022.ogg",
};

/**
 * Font assets loaded during game initialization.
 *
 * @type {readonly FontDefinition[]}
 */
export const fontDefinitions = [
	{
		name: FontName.Menu,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Font/SF_Arch_Rival_Bold.ttf",
	},
];

/**
 * Image assets loaded during game initialization.
 *
 * @type {readonly ImageDefinition[]}
 */
export const imageDefinitions = [
	{
		name: ImageName.TitleClouds,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/Clouds.png",
		width: 2500,
		height: 1436,
	},
	{
		name: ImageName.AbilityIcons,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/AbilityIconsSheet.png",
		width: 2048,
		height: 2048,
	},
	{
		name: ImageName.BoplPortrait,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/MidSelectCharacters2.png",
		width: 2024,
		height: 1024,
	},
	{
		name: ImageName.SelectGrass,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/AnimatedGrass.png",
		width: 1024,
		height: 512,
	},
	{
		name: ImageName.InputIcons,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/MouseIndicators.png",
		width: 1024,
		height: 512,
	},
	{
		name: ImageName.SelectComponents,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/charSelect_Components.png",
		width: 1869,
		height: 1086,
	},
	{
		name: ImageName.EmotingCharacters,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/emotingCharacters.png",
		width: 1229,
		height: 614,
	},
	{
		name: ImageName.MediumCapsule,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/MediumCapsule.png",
		width: 1024,
		height: 684,
	},
	{
		name: ImageName.Cursor,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/cursor2_small.png",
		width: 32,
		height: 32,
	},
	{
		name: ImageName.Sky,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/Sky3Clean.png",
		width: 4096,
		height: 2048,
	},
	{
		name: ImageName.CloudySky,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/CloudsWithBG.png",
		width: 2500,
		height: 1436,
	},
	{
		name: ImageName.Water,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/WavesTest4.png",
		width: 1024,
		height: 1024,
	},
	{
		name: ImageName.PlatformLong,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/snowblockLong.png",
		width: 2048,
		height: 352,
	},
	{
		name: ImageName.PlatformBlock,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/SnowBlockBig.png",
		width: 814,
		height: 812,
	},
	{
		name: ImageName.PlatformCircle,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/SnowBlockCircle.png",
		width: 487,
		height: 487,
	},
	{
		name: ImageName.PlatformSmall,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/SnowBlockSmall.png",
		width: 579,
		height: 324,
	},
	{
		name: ImageName.PlatformGrassLong,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/LongRect.png",
		width: 2048,
		height: 462,
	},
	{
		name: ImageName.PlatformGrassSmall,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/SmallCapsule.png",
		width: 939,
		height: 594,
	},
	{
		name: ImageName.PlatformGrassCircle,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/boulder_0001.png",
		width: 255,
		height: 256,
	},
	{
		name: ImageName.IceBlock,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/IceBlock.png",
		width: 406,
		height: 544,
	},
	{
		name: ImageName.IceBlockBig,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/IceBlock_big.png",
		width: 1470,
		height: 624,
	},
	{
		name: ImageName.Icebergs,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/IceBergs.png",
		width: 4096,
		height: 2048,
	},
	{
		name: ImageName.AuroraMask,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/AuroraMask.png",
		width: 2048,
		height: 1024,
	},
	{
		name: ImageName.AnimatedGrass,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/AnimatedGrass.png",
		width: 1024,
		height: 512,
	},
	{
		name: ImageName.PlayerIdle,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/idle_final.png",
		width: 1024,
		height: 512,
	},
	{
		name: ImageName.PlayerWalk,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/run_CLEAN.png",
		width: 1024,
		height: 512,
	},
	{
		name: ImageName.PlayerTurn,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/RunTurnAround.png",
		width: 1024,
		height: 512,
	},
	{
		name: ImageName.PlayerJumpFall,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/fallLeft.png",
		width: 2048,
		height: 1024,
	},
	{
		name: ImageName.PlayerFallLoop,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/FallLeftLoop.png",
		width: 1024,
		height: 1024,
	},
	{
		name: ImageName.PlayerLand,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/land_final.png",
		width: 1024,
		height: 1024,
	},
	{
		name: ImageName.PlayerSpawn,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/spawn.png",
		width: 2048,
		height: 2048,
	},
	{
		name: ImageName.PlayerDeath,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/death2.png",
		width: 2048,
		height: 2048,
	},
	{
		name: ImageName.DeathBackground,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/bgEffect2.png",
		width: 530,
		height: 441,
	},
	{
		name: ImageName.GrenadeThrowAir,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/throwGrenadeAir.png",
		width: 1024,
		height: 1024,
	},
	{
		name: ImageName.GrenadeThrowGround,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/throwGrenadeUp2Ground.png",
		width: 1024,
		height: 512,
	},
	{
		name: ImageName.GrenadeThrowUp,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/throwGrenadeUp2.png",
		width: 512,
		height: 512,
	},
	{
		name: ImageName.Grenade,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/grenade3.png",
		width: 256,
		height: 256,
	},
	{
		name: ImageName.Explosion,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/MineExplosion.png",
		width: 2048,
		height: 2048,
	},
	{
		name: ImageName.WaterSplash,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/WaterSplash.png",
		width: 4096,
		height: 2048,
	},
	{
		name: ImageName.MachoSmoke,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/MachoSmoke.png",
		width: 2048,
		height: 2048,
	},
	{
		name: ImageName.WaterFoam,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/WaterWave.png",
		width: 256,
		height: 128,
	},
	{
		name: ImageName.SkyClouds,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/SkyComp_optimized.png",
		width: 4096,
		height: 2048,
	},
	{
		name: ImageName.Ray,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/QuantumTransform.png",
		width: 2048,
		height: 2048,
	},
	{
		name: ImageName.Eat,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/bite.png",
		width: 512,
		height: 1024,
	},
	{
		name: ImageName.Bow,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/BowTransform.png",
		width: 4096,
		height: 2048,
	},
	{
		name: ImageName.LaserAir,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/beamAir.png",
		width: 512,
		height: 2048,
	},
	{
		name: ImageName.LaserGround,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/Beam_ground.png",
		width: 1024,
		height: 1024,
	},
	{
		name: ImageName.LaserHit,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/beamHit.png",
		width: 1024,
		height: 2048,
	},
	{
		name: ImageName.LaserOrb,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/beamOrb.png",
		width: 2048,
		height: 2048,
	},
	{
		name: ImageName.Rock,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/PhysicsBall.png",
		width: 512,
		height: 512,
	},
	{
		name: ImageName.RockThrow,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/MachoThrow3.png",
		width: 1024,
		height: 2048,
	},
	{
		name: ImageName.Boulder0,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/boulder_0000.png",
		width: 255,
		height: 256,
	},
	{
		name: ImageName.Boulder1,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/boulder_0001.png",
		width: 255,
		height: 256,
	},
	{
		name: ImageName.Boulder2,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/boulder_0002.png",
		width: 255,
		height: 256,
	},
	{
		name: ImageName.Boulder3,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/boulder_0003.png",
		width: 255,
		height: 256,
	},
	{
		name: ImageName.Boulder4,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/boulder_0004.png",
		width: 255,
		height: 256,
	},
	{
		name: ImageName.WinnerTriangle,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/Winnertriangle.png",
		width: 4096,
		height: 1410,
	},
	{
		name: ImageName.WinnerBopl,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/WinningScreen1.png",
		width: 4096,
		height: 2048,
	},
	{
		name: ImageName.DrawBopls,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/DrawWinners.png",
		width: 2048,
		height: 4096,
	},
	{
		name: ImageName.ScoreBanner,
		path: "./assets/BOPL_HOLY_GRAIL/Assets/Texture2D/RoundedBanner.png",
		width: 2048,
		height: 2048,
	},
];

/**
 * Sound assets loaded during game initialization, from every group's files
 * and every music track.
 *
 * @type {readonly SoundDefinition[]}
 */
export const soundDefinitions = [
	...Object.entries(soundGroups).flatMap(
		/** Expand each sound group into its numbered assets. */ ([group, count]) =>
			Array.from(
				{ length: count },
				/** Build the definition for one sound variant. */ (_, index) => ({
					name: getSoundName(group, index),
					path: getSoundPath(group, index),
					volume: soundVolumes[group] ?? SOUND_VOLUME,
					loop: LOOPING_SOUND_GROUPS.has(group),
				}),
			),
	),
	...Object.values(MusicName).map(
		/** Build an asset definition for one named track file. */ (name) => ({
			name,
			path: MUSIC_FILES[name],
			volume: MUSIC_VOLUME,
		}),
	),
];
