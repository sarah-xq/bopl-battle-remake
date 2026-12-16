// The fixed logical resolution of the game. Bopl Battle is 16:9.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// Set to true for pixel-art games so sprites stay crisp when the canvas scales.
export const PIXEL_ART = false;

// The font used for menus and HUD text until a Bopl-like font is chosen.
export const UI_FONT = "sans-serif";

// Press this key in game to show or hide the debug panel and body outlines.
export const DEBUG_TOGGLE_KEY = "Q";

// Number of player slots offered by the local lobby.
export const MAX_PLAYERS = 4;

// Seconds the round setup counts down before play begins.
export const ROUND_COUNTDOWN = 0;

// The water's surface, in arena pixels. Anything whose centre sinks below it
// has fallen in and is eliminated.
export const WATER_LEVEL = CANVAS_HEIGHT - 40;

// The arena camera, zoomed out as in Bopl: each arena pixel shows as this
// many screen pixels, so the maps sit smaller on screen with sky and sea
// around them.
export const ARENA_ZOOM = 0.7;
// Where the water's surface shows on screen, and the horizon above it, as in
// Bopl: the sea fills the bottom of the screen up to just below the middle.
export const WATER_SCREEN_Y = CANVAS_HEIGHT * 0.82;
export const HORIZON_SCREEN_Y = CANVAS_HEIGHT * 0.58;

/**
 * The part of the arena the camera shows, in arena pixels. The maps are laid
 * out for a CANVAS_WIDTH-wide arena, which stays centred.
 */
export const ArenaView = Object.freeze({
	left: (CANVAS_WIDTH - CANVAS_WIDTH / ARENA_ZOOM) / 2,
	top: WATER_LEVEL - WATER_SCREEN_Y / ARENA_ZOOM,
	right: (CANVAS_WIDTH + CANVAS_WIDTH / ARENA_ZOOM) / 2,
	bottom: WATER_LEVEL + (CANVAS_HEIGHT - WATER_SCREEN_Y) / ARENA_ZOOM,
});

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
