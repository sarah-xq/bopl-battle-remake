// The fixed logical resolution of the game. Bopl Battle is 16:9.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// Set to true for pixel-art games so sprites stay crisp when the canvas scales.
export const PIXEL_ART = false;

// The font used for menus and HUD text until a Bopl-like font is chosen.
export const UI_FONT = "sans-serif";

// Press this key in game to show or hide the debug panel and body outlines.
export const DEBUG_TOGGLE_KEY = "Q";

// Bopl Battle is played by up to this many players at once.
export const MAX_PLAYERS = 4;

// Seconds the round setup counts down before play begins.
export const ROUND_COUNTDOWN = 0;

// Anything whose top edge sinks below this has fallen into the water and is eliminated.
export const WATER_LEVEL = CANVAS_HEIGHT - 40;

/** Switched from a menu. Lasts until the page reloads. */
export const SoundSettings = {
	isMuted: false,
};

/**
 * Debug mode, switched by DEBUG_TOGGLE_KEY. Starts off; set isEnabled to
 * true here to start with it on.
 */
export const DebugSettings = {
	isEnabled: false,
};
