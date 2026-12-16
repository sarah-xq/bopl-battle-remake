import { ARENA_ZOOM, ArenaView } from "@src/config/game.js";

/**
 * Switches the context from screen pixels to arena pixels, so the arena is
 * drawn zoomed out with ArenaView filling the screen. Call between save()
 * and restore().
 *
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @returns {void}
 */
export function applyArenaCamera(context) {
	context.scale(ARENA_ZOOM, ARENA_ZOOM);
	context.translate(-ArenaView.left, -ArenaView.top);
}

/**
 * @param {Point} point A point on the screen, like the mouse.
 * @returns {Point} The same point in the arena.
 */
export function screenToArena(point) {
	return {
		x: point.x / ARENA_ZOOM + ArenaView.left,
		y: point.y / ARENA_ZOOM + ArenaView.top,
	};
}

/**
 * @param {number} y A height on the screen.
 * @returns {number} The same height in the arena.
 */
export function screenToArenaY(y) {
	return y / ARENA_ZOOM + ArenaView.top;
}
