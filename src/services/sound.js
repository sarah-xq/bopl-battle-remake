import { getRandomPositiveInteger } from "@lib/Random.js";
import { SoundSettings } from "@src/config/game.js";
import { getSoundName, soundGroups } from "@src/config/sounds.js";

/**
 * Plays one random sound from a group.
 *
 * @param {GameServices} game Browser and game services.
 * @param {string} group Sound group from config/sounds.js.
 * @returns {void}
 */
export const playSound = (game, group) => {
	if (SoundSettings.isMuted) {
		return;
	}

	const index = getRandomPositiveInteger(0, soundGroups[group] - 1);

	game.sounds.play(getSoundName(group, index));
};
