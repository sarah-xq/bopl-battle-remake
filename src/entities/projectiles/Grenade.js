import Animation from "@lib/Animation.js";
import { DebugSettings } from "@src/config/game.js";
import { effectSheets, projectileSheets } from "@src/config/sprites.js";
import { PlayerStateName, SoundName } from "@src/enums.js";
import { matter, world } from "@src/services/physics.js";
import Projectile from "./Projectile.js";

const { Bodies, Body, Composite } = matter;

/**
 * How wide the grenade's ball is in grenade3.png, in Unity units: 84 pixels
 * at 45 pixels per unit. The fuse cap on top isn't counted.
 */
export const GRENADE_ART_UNITS = 84 / 45;

/**
 * How big the grenade is in the arena, in pixels. A Bopl unit is 20 / 1.03
 * pixels (SCREEN_PIXELS_PER_UNIT), so the 1.87-unit ball comes out about
 * 18 pixels across its radius.
 */
export const GRENADE_RADIUS = 18;

// Seconds from pulling the pin to the explosion. The fuse starts burning as
// soon as the player starts holding the grenade (see PlayerGrenadeState), so
// holding too long blows it up in their hand.
export const FUSE_TIME = 3;

// How far the explosion reaches from the grenade's centre, in pixels.
export const BLAST_RADIUS = 80;

// How hard the blast throws loose bodies, in pixels per physics step, at the
// centre. It fades to nothing at the edge of the blast.
const BLAST_SPEED = 15;

// How fast the grenade spins, in radians per physics step.
const SPIN = 0.3;

const EXPLOSION_SHEET = effectSheets.explosion;
const EXPLOSION_FRAME_TIME = 0.05;

// How wide the fireball is in MineExplosion.png, in pixels, sparks not counted.
// The art is scaled so the fireball fills the blast radius.
const EXPLOSION_ART_WIDTH = 260;
const EXPLOSION_SCALE = (BLAST_RADIUS * 2) / EXPLOSION_ART_WIDTH;

/**
 * A spinning grenade that bounces off platforms, then explodes after a short fuse, eliminating players in the blast radius and sending bodies flying.
 *
 * Owner: Caio Nunes (Grenade).
 * @see src/states/player/PlayerGrenadeState.js
 */
export default class Grenade extends Projectile {
	artBodyUnits = GRENADE_ART_UNITS;

	/** Seconds until it explodes. */
	fuse = FUSE_TIME;

	hasExploded = false;

	/** @returns {boolean} Whether the grenade still has a body to push. */
	canBeKnockedBack() {
		return !this.hasExploded && super.canBeKnockedBack();
	}

	/**
	 * Arrows stick in a grenade as they would in a platform, and fall away
	 * when it goes off. They don't set it off.
	 *
	 * @returns {boolean} Whether the grenade is still there to stick in.
	 */
	canHoldArrows() {
		return this.canBeKnockedBack();
	}

	/** @type {Animation<number> | undefined} */
	explosion;

	/** @returns {boolean} Whether it can still fall into the water: not once it has gone off. */
	canSplash() {
		return super.canSplash() && !this.explosion;
	}

	/**
	 * Builds a grenade's body and throws it.
	 *
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} owner The player throwing it.
	 * @param {Point} position Where it leaves the hand.
	 * @param {Point} velocity Pixels per physics step.
	 * @param {number} [fuse] Seconds left on the fuse; less than FUSE_TIME if it was held.
	 * @returns {Grenade} The thrown grenade.
	 */
	static throw(game, owner, position, velocity, fuse = FUSE_TIME) {
		const body = Bodies.circle(position.x, position.y, GRENADE_RADIUS, {
			restitution: 0.6,
			friction: 0.05,
			frictionAir: 0.005,
		});

		// The grenade leaves the hand overlapping the thrower, so it ignores
		// them until it's clear of them (see update()). Bodies in the same
		// negative group never collide.
		if (owner.body.collisionFilter.group === 0) {
			owner.body.collisionFilter.group = Body.nextGroup(true);
		}
		body.collisionFilter.group = owner.body.collisionFilter.group;

		Body.setVelocity(body, velocity);
		Body.setAngularVelocity(body, velocity.x >= 0 ? SPIN : -SPIN);

		return new Grenade(game, body, owner, fuse);
	}

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The grenade's body, a circle of GRENADE_RADIUS.
	 * @param {Player} owner The player who threw it.
	 * @param {number} [fuse] Seconds until it explodes.
	 */
	constructor(game, body, owner, fuse = FUSE_TIME) {
		super(game, body, owner);
		this.fuse = Math.max(0, fuse);
		this.loadSheet(projectileSheets.grenade);
	}

	/**
	 * Burns the fuse, then plays the explosion until it's done.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.hasExploded) {
			this.explosion?.update(dt);
			this.currentFrame = this.explosion?.getCurrentFrame() ?? 0;

			if (this.explosion?.isDone()) {
				this.shouldCleanUp = true;
			}
			return;
		}

		// A grenade in the water is a dud.
		if (this.didFallOutOfBounds()) {
			this.removeBody();
			return;
		}

		this.armAgainstOwner();

		this.fuse -= dt;
		if (this.fuse <= 0) {
			this.explode();
		}
	}

	/**
	 * Once the grenade has fully left the thrower's body, takes it out of
	 * their collision group, so it can hit them like anyone else. Waiting
	 * until then stops it going off in their hand on the throw.
	 *
	 * @returns {void}
	 */
	armAgainstOwner() {
		const { collisionFilter } = this.body;

		if (collisionFilter.group === 0) {
			return;
		}

		// The owner's widest reach, so it's clear of their sides too.
		const clearance = GRENADE_RADIUS + this.owner.halfWidth;

		if (this.distanceTo(this.owner.body.position, this.body) > clearance) {
			collisionFilter.group = 0;
		}
	}

	/**
	 * Hitting any player sets the grenade off at once, the thrower too once
	 * the grenade has left their hand.
	 *
	 * It burns the fuse out rather than exploding here, because Matter calls
	 * this in the middle of a physics step, and explode() takes bodies out of
	 * the world. update() sets it off right after the step.
	 *
	 * @param {GameObject} other The object the grenade touched.
	 * @param {MatterPair} _pair Matter's details of the collision.
	 * @returns {void}
	 */
	onCollide(other, _pair) {
		const isPlayer = this.owner.arena?.players.includes(
			/** @type {Player} */ (other),
		);

		if (isPlayer && !other.isDead && !this.hasExploded) {
			this.fuse = 0;
		}
	}

	/**
	 * Eliminates every player in the blast, the thrower included, throws every
	 * loose body outward, and starts the explosion effect. The grenade's body
	 * leaves the world, but the grenade stays until the effect is over.
	 *
	 * Nothing blocks the blast: it reaches through platforms, so a thin seam
	 * between two platforms can't save anyone by chance.
	 *
	 * @returns {void}
	 */
	explode() {
		this.hasExploded = true;
		this.game.sounds.play(SoundName.GrenadeExplosion);
		const centre = { ...this.body.position };
		Composite.remove(world, this.body);

		this.owner.arena?.players.forEach(
			/** Eliminate a vulnerable player inside the blast radius. */ (
				player,
			) => {
				// To the player's edge on the side facing the blast.
				const reach =
					BLAST_RADIUS +
					player.getEdgeDistance({
						x: centre.x - player.body.position.x,
						y: centre.y - player.body.position.y,
					});

				if (
					!player.isDead &&
					!player.isInvulnerable &&
					this.distanceTo(centre, player.body) <= reach
				) {
					player.changeState(PlayerStateName.Death);
				}
			},
		);

		// Apply knockback to dynamic bodies, including anchored platforms.
		Composite.allBodies(world).forEach(
			/** Push a nearby body away from the explosion. */ (
				/** @type {MatterBody} */ body,
			) => {
				if (!body.isStatic) {
					this.knockBack(centre, body);
				}
			},
		);

		this.explosion = new Animation(
			EXPLOSION_SHEET.frames.map(
				/** Generate the explosion animation frame indices. */ (_, index) =>
					index,
			),
			EXPLOSION_FRAME_TIME,
			1,
		);
		this.loadSheet(EXPLOSION_SHEET);
		this.currentFrame = 0;
	}

	/**
	 * Pushes a body straight away from the blast, harder the closer it is.
	 *
	 * @param {Point} centre Where the grenade exploded.
	 * @param {MatterBody} body A body that can move.
	 * @returns {void}
	 */
	knockBack(centre, body) {
		const { min, max } = body.bounds;
		const bodyRadius = Math.max(max.x - min.x, max.y - min.y) / 2;
		const distance = this.distanceTo(centre, body);
		const reach = BLAST_RADIUS + bodyRadius;

		if (distance > reach) {
			return;
		}

		// Straight up if the body sits exactly on the grenade.
		const direction =
			distance > 0
				? {
						x: (body.position.x - centre.x) / distance,
						y: (body.position.y - centre.y) / distance,
					}
				: { x: 0, y: -1 };
		const speed = BLAST_SPEED * (1 - distance / reach);

		Body.setVelocity(body, {
			x: body.velocity.x + direction.x * speed,
			y: body.velocity.y + direction.y * speed,
		});
	}

	/**
	 * @param {Point} point A position in the arena.
	 * @param {MatterBody} body A body.
	 * @returns {number} Pixels from the point to the body's centre.
	 */
	distanceTo(point, body) {
		return Math.hypot(body.position.x - point.x, body.position.y - point.y);
	}

	/**
	 * Draws the spinning grenade, or the explosion where it went off.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		if (!this.hasExploded) {
			super.render(context);
			return;
		}

		const frame = this.frames[this.currentFrame];
		const sprite = this.sprites[this.currentFrame];
		const { x, y } = this.body.position;

		if (frame && sprite) {
			context.save();
			context.translate(x, y);
			context.scale(EXPLOSION_SCALE, EXPLOSION_SCALE);
			sprite.render(context, frame.offset.x, frame.offset.y);
			context.restore();
		}

		if (DebugSettings.isEnabled) {
			context.beginPath();
			context.arc(x, y, BLAST_RADIUS, 0, Math.PI * 2);
			context.lineWidth = 2;
			context.strokeStyle = "red";
			context.stroke();
		}
	}
}
