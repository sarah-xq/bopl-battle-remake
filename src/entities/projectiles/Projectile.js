import GameObject from "../GameObject.js";

/**
 * Base class for anything an ability launches or fires.
 */
export default class Projectile extends GameObject {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The projectile's body.
	 * @param {Player} owner The player who launched it.
	 */
	constructor(game, body, owner) {
		super(game, body);
		this.owner = owner;
	}

	/** Resolves projectile movement after one fixed physics step. */
	afterPhysicsStep() {}

	/**
	 * @returns {boolean} Whether this can fall into the water: the arena then removes it with a splash.
	 */
	canSplash() {
		return !this.shouldCleanUp && !this.isDead;
	}

	/**
	 * @returns {boolean} Whether the arena draws this behind the platforms, as for an arrow stuck in a wall.
	 */
	isBehindPlatforms() {
		return false;
	}

	/**
	 * @returns {boolean} Whether the arena draws this behind the other projectiles, as for an arrow stuck in a grenade.
	 */
	isBehindProjectiles() {
		return false;
	}

	/**
	 * @returns {boolean} Whether an arrow sticks in this as it would in a platform, instead of glancing off.
	 */
	canHoldArrows() {
		return false;
	}

	/** @returns {boolean} Whether an impact can redirect this projectile. */
	canBeKnockedBack() {
		return !this.body.isStatic && !this.shouldCleanUp && !this.isDead;
	}

	/**
	 * Draws effects that must sit above every projectile, like hit bursts.
	 *
	 * @param {CanvasRenderingContext2D} _context Rendering context.
	 * @returns {void}
	 */
	renderOverlay(_context) {}

	/**
	 * @param {GameObject} _other The object this projectile touched.
	 * @param {MatterPair} _pair Matter's details of the collision.
	 * @returns {void}
	 */
	onCollide(_other, _pair) {}
}
