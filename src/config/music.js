// Every piece of music, keyed for game.music.play(Track.X).
//
// A track is one file that plays from the start, then repeats from loopStart
// to loopEnd, in seconds. The Bopl soundtrack ships each song as a separate
// "LoopIntro" and "Loop" file, so give the track an `intro` and it plays once
// before the looping file starts.
//
import { MusicName } from "../enums.js";

/** @type {Record<string, MusicTrack>} */
export const Track = {
	Menu: {
		intro: MusicName.FriendshipIntro,
		sound: MusicName.FriendshipLoop,
	},
	TheBopl: {
		intro: MusicName.TheBoplIntro,
		// The intro ends with about ten seconds of near-silence after its
		// reverb tail. Start the loop where the audible tail fades out.
		introEnd: 14.5,
		sound: MusicName.TheBoplLoop,
	},
	PumpItUp: {
		intro: MusicName.PumpItUpIntro,
		sound: MusicName.PumpItUpLoop,
	},
	LightningCruiser: {
		intro: MusicName.LightningCruiserIntro,
		sound: MusicName.LightningCruiserLoop,
	},
	DontGetHit: {
		intro: MusicName.DontGetHitIntro,
		sound: MusicName.DontGetHitLoop,
	},
	BattleBlobs: {
		intro: MusicName.BattleBlobsIntro,
		sound: MusicName.BattleBlobsLoop,
	},
};

/** The primary tracks that can play during a match. */
/** @type {readonly MusicTrack[]} */
export const ROUND_TRACKS = [
	Track.TheBopl,
	Track.PumpItUp,
	Track.LightningCruiser,
	Track.DontGetHit,
	Track.BattleBlobs,
];

/**
 * Picks a random round track, avoiding the one that just played so the music
 * changes when a switch is due.
 *
 * @param {MusicTrack} [previous] Track that was playing before the switch.
 * @returns {MusicTrack} The next track.
 */
export const pickRoundTrack = (previous) => {
	const choices = ROUND_TRACKS.filter((track) => track !== previous);

	return choices[Math.floor(Math.random() * choices.length)];
};
