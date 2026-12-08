// Every piece of music, keyed for game.music.play(Track.X).
//
// A track is one file that plays from the start, then repeats from loopStart
// to loopEnd, in seconds. The Bopl soundtrack ships each song as a separate
// "LoopIntro" and "Loop" file, so give the track an `intro` and it plays once
// before the looping file starts.
//
// Battle: { sound: MusicName.Battle, loopStart: 4.2 },

import { MusicName } from "../enums.js";

/** @type {Record<string, MusicTrack>} */
export const Track = {
	Menu: {
		intro: MusicName.FriendshipIntro,
		sound: MusicName.FriendshipLoop,
	},
};
