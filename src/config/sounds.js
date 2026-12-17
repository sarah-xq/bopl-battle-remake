// Sounds are grouped by event, and one file from the group plays at random.
// The files come straight from the extracted Bopl audio folder instead of
// being copied into a separate sounds directory.

/**
 * How many files each group has, e.g. `"grenade-explosion": 2`.
 *
 * @type {Record<string, number>}
 */
export const soundGroups = {
	accept: 1,
	"accept-reverse": 1,
	"beam-chargeup": 1,
	"beam-loop-low": 1,
	bite: 1,
	"bonus-2": 1,
	"bow-shot": 1,
	"bow-draw": 1,
	"collect-5": 1,
	death: 1,
	"fast-low-whoosh": 1,
	"grenade-explosion": 1,
	"grenade-throw": 1,
	"arrow-impact": 1,
	jump: 1,
	land: 1,
	"menu-click-loud": 1,
	"menu-tap": 1,
	"retro-confirm": 1,
	"rock-transform": 1,
	spawn: 1,
	"ray-shot": 1,
	"ray-reload": 1,
	"ray-hit": 1,
	"water-splash": 1,
	"rock-pickup": 1,
	swallow: 1,
};

/**
 * Groups played quieter or louder than the usual sound volume, from 0 to 1.
 *
 * @type {Record<string, number>}
 */
export const soundVolumes = {
	// The ray gun's reload is just a click in the background.
	"ray-reload": 0.12,
};

/** The original Bopl file behind each sound name. */
/** @type {Record<string, string>} */
const soundFiles = {
	"accept-1": "Accept.ogg",
	"accept-reverse-1": "Accept_reverse.ogg",
	"beam-chargeup-1": "beamChargeup_LOWPASS.ogg",
	"beam-loop-low-1": "beamLoopLOW.ogg",
	"bonus-2-1": "Bonus 2.ogg",
	"bow-shot-1": "bow shot.ogg",
	"bow-draw-1": "bow prepare load.ogg",
	"collect-5-1": "Collect 5.ogg",
	"death-1": "Squirt Splatter.ogg",
	"fast-low-whoosh-1": "Fast Low Whoosh_4.ogg",
	"grenade-explosion-1": "Sci Fi Grenade 2_louder.ogg",
	"grenade-throw-1": "throw2_loud.ogg",
	"arrow-impact-1": "Arrow.ogg",
	"jump-1": "Bubble 1.ogg",
	"land-1": "bubble4Edit.ogg",
	"menu-click-loud-1": "menuClick_1_loud.ogg",
	"menu-tap-1": "Menu Tap.ogg",
	"retro-confirm-1": "Retro Confirm Button.ogg",
	"bite-1": "Single_bite.ogg",
	"rock-transform-1": "Barrier Bounce SFX.ogg",
	"spawn-1": "Plop Appear Pop Up.ogg",
	"ray-shot-1": "SCIFIWeapon5.ogg",
	"ray-reload-1": "Sci Fi Pistol Reload 1.ogg",
	"ray-hit-1": "Warp Zap 4.ogg",
	"water-splash-1": "Small Water Splash.ogg",
	"rock-pickup-1": "Rock Impact and Debris 1.ogg",
	"swallow-1": "Swallow_1.ogg",
};

/**
 * @param {string} group Sound group.
 * @param {number} index Position in the group, from 0.
 * @returns {string} The name a file in the group loads under.
 */
export const getSoundName = (group, index) => `${group}-${index + 1}`;

/**
 * @param {string} group Sound group.
 * @param {number} index Position in the group, from 0.
 * @returns {string} Where the original Bopl file is.
 */
export const getSoundPath = (group, index) => {
	const file = soundFiles[getSoundName(group, index)];

	if (!file) {
		throw new Error(`No source file for sound group: ${group}`);
	}

	return `./assets/BOPL_HOLY_GRAIL/Assets/AudioClip/${file}`;
};
