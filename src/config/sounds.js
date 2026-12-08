// Sounds are grouped by event, and one file from the group plays at random.
// Each file is its group's name and a number from 1, like "grenade-explosion-2.ogg",
// and lives in assets/sounds/. Copy the files you need out of
// assets/BOPL_HOLY_GRAIL/Assets/AudioClip/ and rename them to fit.

// Most groups are .ogg, like the Bopl files. List any exceptions here.
/** @type {readonly string[]} */
const wavGroups = [];

/**
 * How many files each group has, e.g. `"grenade-explosion": 2`.
 *
 * @type {Record<string, number>}
 */
export const soundGroups = {
	"bonus-2": 1,
	"collect-5": 1,
	"fast-low-whoosh": 1,
	"menu-tap": 1,
	"retro-confirm": 1,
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
 * @returns {string} Where the file is.
 */
export const getSoundPath = (group, index) => {
	const extension = wavGroups.includes(group) ? "wav" : "ogg";

	return `./assets/sounds/${getSoundName(group, index)}.${extension}`;
};
