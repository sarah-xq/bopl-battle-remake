import { projectileSheets } from "@src/config/sprites.js";
import Projectile from "./Projectile.js";

/**
 * How wide the grenade's ball is in grenade3.png, in Unity units: 84 pixels
 * at 45 pixels per unit. The fuse cap on top isn't counted.
 */
export const GRENADE_ART_UNITS = 84 / 45;

/**
 * How big the grenade is in the arena, in pixels: its art's own size next to
 * the player's. The player's art is drawn at a radius of 20 pixels for its
 * 2.06-unit body (PLAYER_ART_RADIUS and PLAYER_BODY_UNITS), so a unit is
 * 20 / 1.03 pixels and the 1.87-unit ball comes out about 18 pixels across
 * its radius. Written out rather than imported from Player.js, which would
 * be a circular import.
 */
export const GRENADE_RADIUS = 18;

/**
 * A spinning grenade that bounces off platforms, then explodes after a short fuse, eliminating players in the blast radius and sending bodies flying.
 *
 * Owner: Caio Nunes (Grenade).
 * @see src/states/player/PlayerGrenadeState.js
 */
export default class Grenade extends Projectile {
	artBodyUnits = GRENADE_ART_UNITS;

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The grenade's body, a circle of GRENADE_RADIUS.
	 * @param {Player} owner The player who threw it.
	 */
	constructor(game, body, owner) {
		super(game, body, owner);
		this.loadSheet(projectileSheets.grenade);
	}
}
