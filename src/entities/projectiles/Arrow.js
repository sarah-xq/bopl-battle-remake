import { projectileSheets } from "@src/config/sprites.js";
import Platform from "@src/entities/platforms/Platform.js";
import { PlayerStateName, SoundName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import { recolourPlayerImage } from "@src/services/playerColour.js";
import Projectile from "./Projectile.js";

const { Bodies, Body, Vector, Vertices } = matter;

// Launch speeds are in pixels per physics step.
const MIN_SPEED = 10;
const MAX_SPEED = 44;
// How much of a stuck arrow sinks into the platform, as a share of its
// length: about a fifth, hidden behind the platform.
const EMBED_SHARE = 0.22;
const TIP_OFFSET = { x: -41, y: -4 };
// How much of the arrow's velocity a hit passes on to what it hits.
const KNOCKBACK = 0.15;
// A grenade is light, so an arrow knocks it back harder.
const GRENADE_KNOCKBACK = 0.3;

/**
 * Returns the first fraction along the arrow tip's path that touches a
 * convex collider, or Infinity if the path misses.
 * @param {Point} start Previous tip position.
 * @param {Point} end Current tip position.
 * @param {readonly Point[]} vertices Collider vertices in world coordinates.
 * @returns {number} Fraction of the step before impact.
 */
function hitFraction(start, end, vertices) {
	if (Vertices.contains(vertices, start)) {
		return 0;
	}

	const travel = Vector.sub(end, start);
	let closestFraction = Infinity;
	for (let index = 0; index < vertices.length; index += 1) {
		const edgeStart = vertices[index];
		const edgeEnd = vertices[(index + 1) % vertices.length];
		const edge = Vector.sub(edgeEnd, edgeStart);
		const cross = Vector.cross(travel, edge);
		if (cross === 0) {
			continue;
		}

		// A contact lies between both pairs of endpoints.
		const toEdge = Vector.sub(edgeStart, start);
		const travelFraction = Vector.cross(toEdge, edge) / cross;
		const edgeFraction = Vector.cross(toEdge, travel) / cross;
		if (
			travelFraction >= 0 &&
			travelFraction <= 1 &&
			edgeFraction >= 0 &&
			edgeFraction <= 1
		) {
			closestFraction = Math.min(closestFraction, travelFraction);
		}
	}
	return closestFraction;
}

/**
 * Hits players, knocks projectiles off course, and sticks in platforms. It
 * sticks in a grenade too, as if it were a platform, knocking it back
 * without setting it off.
 */
export default class Arrow extends Projectile {
	/** @type {{ target: Platform | Projectile, offset: Point, angle: number } | undefined} */
	embedded;

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} owner The player releasing the bow.
	 * @param {Point} position Where the tip starts in world coordinates.
	 * @param {Point} aim Direction of the shot.
	 * @param {number} charge Draw strength, clamped to [0, 1].
	 * @returns {Arrow} The arrow to add to the arena.
	 */
	static launch(game, owner, position, aim, charge) {
		const length = Math.hypot(aim.x, aim.y);
		const direction =
			length > 0
				? { x: aim.x / length, y: aim.y / length }
				: { x: owner.facingRight ? 1 : -1, y: 0 };
		const power = Math.max(0, Math.min(1, charge));
		const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
		// Matter moves the tip. The sweep handles hits so thin platforms can't be skipped.
		const body = Bodies.circle(position.x, position.y, 1, {
			frictionAir: 0,
			isSensor: true,
			collisionFilter: { mask: 0 },
		});
		Body.setVelocity(body, { x: direction.x * speed, y: direction.y * speed });
		return new Arrow(game, body, owner);
	}

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The body at the arrow tip.
	 * @param {Player} owner The player who launched the arrow.
	 */
	constructor(game, body, owner) {
		super(game, body, owner);
		this.previousTip = { ...body.position };
		// An arrow nocked inside the shooter can hit them once its tip leaves.
		this.canHitOwner = !Vertices.contains(owner.body.vertices, body.position);
		this.loadSheet(projectileSheets.arrow);
		// The art points up. Anchor its tip on the physics body.
		this.frames = [{ ...this.frames[0], offset: TIP_OFFSET }];
		/**
		 * Drawn as big as the arrow nocked in the shooter's bow: the same
		 * screen pixels per Bopl unit as the shooter's art when it's fired,
		 * so a grown or shrunk player fires a matching arrow.
		 */
		this.artScale =
			(owner.renderScale * owner.pixelsPerUnit) / this.pixelsPerUnit;
		this.alignWithVelocity();
	}

	/** @returns {number} Art scale in arena pixels per sprite pixel. */
	get renderScale() {
		return this.artScale;
	}

	/** @returns {number} The arrow's length in arena pixels. */
	getLength() {
		return this.frames[0].height * this.renderScale;
	}

	/** @param {GameSprite} sprite The arrow's sprite. */
	spriteSource(sprite) {
		return recolourPlayerImage(sprite.graphic.image, this.owner.slot.colour);
	}

	/** Rotates the upward-pointing art to follow the arrow's flight. */
	alignWithVelocity() {
		const { x, y } = this.body.velocity;
		if (x !== 0 || y !== 0) {
			Body.setAngle(this.body, Math.atan2(y, x) + Math.PI / 2);
		}
	}

	/** Resolves hits along the tip's path in travel order. */
	afterPhysicsStep() {
		if (this.embedded) {
			this.followTarget();
			return;
		}

		this.alignWithVelocity();
		const start = this.previousTip;
		const end = this.body.position;
		const arena = this.owner.arena;
		const projectiles =
			arena?.projectiles.filter(
				/** Keep other projectiles that the arrow can knock back. */
				(projectile) => projectile !== this && projectile.canBeKnockedBack(),
			) ?? [];
		const targets = arena
			? [...arena.platforms, ...arena.players, ...projectiles]
			: [];
		/** @type {{ target: Platform | Player | Projectile, fraction: number }[]} */
		const hits = [];
		for (const target of targets) {
			if (
				(target === this.owner && !this.canHitOwner) ||
				target.isDead ||
				("isInvulnerable" in target && target.isInvulnerable) ||
				target.shouldCleanUp ||
				// The swept test uses vertices directly and bypasses Matter's filters.
				(target instanceof Platform && target.body.collisionFilter.mask === 0)
			) {
				continue;
			}

			const { body } = target;
			// The parent hull of a compound body can span gaps between its parts.
			const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];
			let closestFraction = Infinity;
			for (const part of parts) {
				const fraction = hitFraction(start, end, part.vertices);
				closestFraction = Math.min(closestFraction, fraction);
			}
			if (closestFraction !== Infinity) {
				hits.push({ target, fraction: closestFraction });
			}
		}

		hits.sort(
			/** Resolve hits in the order the arrow reaches them. */ (a, b) =>
				a.fraction - b.fraction,
		);
		for (const { target, fraction } of hits) {
			if (
				target instanceof Platform ||
				(target instanceof Projectile && target.canHoldArrows())
			) {
				const travel = Vector.sub(end, start);
				const contact = Vector.add(start, Vector.mult(travel, fraction));
				const penetration = Vector.mult(
					Vector.normalise(this.body.velocity),
					this.getLength() * EMBED_SHARE,
				);
				this.embed(target, Vector.add(contact, penetration));
				return;
			}
			if (target instanceof Projectile) {
				this.applyKnockback(target.body);
				this.removeBody();
				return;
			}
			target.changeState(PlayerStateName.Death);
		}

		if (this.didFallOutOfBounds()) {
			this.removeBody();
		} else {
			this.previousTip = { ...end };
			if (!this.canHitOwner) {
				this.canHitOwner = !Vertices.contains(this.owner.body.vertices, end);
			}
		}
	}

	/**
	 * @returns {boolean} Whether the arrow is stuck in a platform, so it's drawn behind it, sunk into the wall.
	 */
	isBehindPlatforms() {
		return this.embedded?.target instanceof Platform;
	}

	/**
	 * @returns {boolean} Whether the arrow is stuck in a projectile, so it's drawn behind it, sunk into it.
	 */
	isBehindProjectiles() {
		return this.embedded?.target instanceof Projectile;
	}

	/**
	 * Pushes what it struck, then stops the arrow and records where it stuck.
	 * @param {Platform | Projectile} target The platform or grenade the tip struck.
	 * @param {Point} position Embedded tip position in world coordinates.
	 */
	embed(target, position) {
		const { body } = target;
		this.applyKnockback(
			body,
			target instanceof Projectile ? GRENADE_KNOCKBACK : KNOCKBACK,
		);
		this.game.sounds.play(SoundName.ArrowImpact);

		this.embedded = {
			target,
			offset: Vector.rotate(Vector.sub(position, body.position), -body.angle),
			angle: this.body.angle - body.angle,
		};
		Body.setVelocity(this.body, { x: 0, y: 0 });
		Body.setStatic(this.body, true);
		Body.setPosition(this.body, position);
	}

	/**
	 * Adds a kick in the direction of flight based on the arrow's speed.
	 * @param {MatterBody} body The body struck by the arrow.
	 * @param {number} [share] How much of the arrow's velocity to pass on.
	 */
	applyKnockback(body, share = KNOCKBACK) {
		if (body.isStatic) {
			return;
		}
		const knockback = Vector.mult(this.body.velocity, share);
		Body.setVelocity(body, Vector.add(body.velocity, knockback));
	}

	/**
	 * Carries the embedded arrow with what it's stuck in, until that's
	 * removed or the grenade goes off.
	 */
	followTarget() {
		if (!this.embedded) {
			return;
		}
		const { target, offset, angle } = this.embedded;
		const isGone =
			target instanceof Projectile
				? !target.canHoldArrows()
				: target.shouldCleanUp;
		if (isGone) {
			this.removeBody();
			return;
		}
		const { body } = target;
		Body.setPosition(
			this.body,
			Vector.add(body.position, Vector.rotate(offset, body.angle)),
		);
		Body.setAngle(this.body, body.angle + angle);
	}
}
