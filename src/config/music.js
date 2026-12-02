// Every piece of music, keyed for game.music.play(Track.X).
//
// A track is one file that plays from the start, then repeats from loopStart
// to loopEnd, in seconds. The Bopl soundtrack ships each song as a separate
// "LoopIntro" and "Loop" file, so join the two into one file and set
// loopStart to where the loop begins, e.g.
//
// Battle: { sound: MusicName.Battle, loopStart: 4.2 },

/** @type {Record<string, MusicTrack>} */
export const Track = {};
