import { PLAYER_MOVE_SPEED } from "@src/entities/Player.js";
import CirclePlatform from "@src/entities/platforms/CirclePlatform.js";
import RoundedRectanglePlatform from "@src/entities/platforms/RoundedRectanglePlatform.js";
import { PlayerStateName } from "@src/enums.js";
import { PHYSICS_STEP } from "@src/objects/Arena.js";
import { paintTrail } from "@src/services/paint.js";
import { matter } from "@src/services/physics.js";
import PlayerState from "./PlayerState.js";

const { Body } = matter;

/** Which way is up when there's no surface to measure from. */
const UP = Object.freeze({ x: 0, y: -1 });

/**
 * Base state for standing or walking on a platform (Idle and Walk). The
 * player clings to the platform's edge: each frame it is pulled toward the
 * surface, kept exactly on it, turned to stand along the surface normal, and
 * moved along the surface instead of left and right. That lets it walk up
 * walls and round corners, and hang upside down underneath.
 * @template [Props=unknown]
 * @extends {PlayerState<Props>}
 */
export default class PlayerGroundedState extends PlayerState {
	/**
	 * Leaves gravity to the world again when the player leaves the ground.
	 *
	 * @returns {void}
	 */
	exit() {
		this.player.gravityDirection = null;
		// Back on the ground, the trail starts afresh instead of joining up.
		this.player.lastTrailPoint = null;
		super.exit();
	}

	/**
	 * Replaces left/right movement with movement along the platform's surface.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	handleHorizontalMovement(dt) {
		const { player } = this;

		// A thrown boulder that fell in the water has gone, so let go of it.
		if (!player.boundPlatform || player.boundPlatform.shouldCleanUp) {
			player.boundPlatform = null;
			player.isOnGround = false;
			player.changeState(PlayerStateName.Fall);
			return;
		}

		const direction = this.getInputDirection();
		if (direction !== 0) {
			player.facingRight = direction > 0;
		}

		this.stickToPlatform(direction);
	}

	/**
	 * Keeps the player on the bound platform's edge, standing along its normal,
	 * and moving along the surface in the given direction.
	 *
	 * @param {number} direction -1 for the player's left, 1 for its right, 0 to stand still.
	 * @returns {void}
	 */
	stickToPlatform(direction) {
		const { player } = this;
		const { body } = player;
		const platform = player.boundPlatform;
		if (!platform) {
			return;
		}
		const normal = this.calculateNormal() ?? UP;
		const anchor = this.getSurfaceAnchor();

		// Sit exactly on the surface: the anchor's distance from the edge, plus the player's radius.
		const distance = this.getAnchorToSurface() + (body.circleRadius ?? 0);
		Body.setPosition(body, {
			x: anchor.x + normal.x * distance,
			y: anchor.y + normal.y * distance,
		});

		// Turn so the player's up matches the normal. Angle 0 is upright, (0, -1).
		Body.setAngle(body, Math.atan2(normal.x, -normal.y));
		Body.setAngularVelocity(body, 0);

		// The player's right, along the surface: the normal turned a quarter clockwise.
		const tangent = { x: -normal.y, y: normal.x };
		const speed = direction * PLAYER_MOVE_SPEED * (PHYSICS_STEP / 1000);
		// Ride along with a free platform, spin included: a player stuck to a
		// rolling boulder is carried round with it, down against the ground.
		// A tethered map platform can be pushed under a player without
		// dragging them along, so it adds nothing.
		const platformBody = platform.body;
		const carried = !platform.anchor;
		const spin = carried ? platformBody.angularVelocity : 0;
		const offset = {
			x: body.position.x - platformBody.position.x,
			y: body.position.y - platformBody.position.y,
		};
		const carry = carried ? platformBody.velocity : { x: 0, y: 0 };
		Body.setVelocity(body, {
			x: carry.x - spin * offset.y + tangent.x * speed,
			y: carry.y + spin * offset.x + tangent.y * speed,
		});

		// Fall toward the surface rather than down the screen.
		player.gravityDirection = { x: -normal.x, y: -normal.y };
		player.surfaceNormal = normal;
		player.surfaceAnchor = anchor;

		// Walking leaves slime along the surface, where the player touches it.
		if (direction !== 0) {
			const surface = this.getAnchorToSurface();
			paintTrail(player, {
				x: anchor.x + normal.x * surface,
				y: anchor.y + normal.y * surface,
			});
		}
	}

	/**
	 * The point inside the bound platform that its edge is measured from: the
	 * nearest point on a rounded rectangle's inner rectangle (tilted with the
	 * platform), or a circle's centre. Anchored platforms use their tether
	 * position, so shifting them does not carry the players standing on them.
	 *
	 * @returns {Point}
	 */
	getSurfaceAnchor() {
		const platform = this.player.boundPlatform;
		const { position } = this.player.body;
		const center = this.getPlatformCenter();

		if (platform instanceof RoundedRectanglePlatform) {
			const local = platform.toLocal(position, center);
			return platform.toWorld(
				platform.innerRectangle.closestPoint(local.x, local.y),
				center,
			);
		}

		return { x: center.x, y: center.y };
	}

	/**
	 * The centre of the bound platform's surface. Anchored platforms stay at
	 * their tether point for riders, even while the platform itself is pushed.
	 *
	 * @returns {Point} Centre in arena pixels.
	 */
	getPlatformCenter() {
		const platform = this.player.boundPlatform;

		if (!platform) {
			return { ...this.player.body.position };
		}

		return platform.anchor ? platform.restPosition : platform.body.position;
	}

	/**
	 * How far the bound platform's edge is from its anchor, in pixels.
	 *
	 * @returns {number}
	 */
	getAnchorToSurface() {
		const platform = this.player.boundPlatform;

		if (platform instanceof RoundedRectanglePlatform) {
			return platform.cornerRadius;
		}

		return platform?.body.circleRadius ?? 0;
	}

	/**
	 * The unit vector pointing straight out of the bound platform's surface at the
	 * player's position. A rounded rectangle is worked out in its own frame,
	 * where its inner rectangle is level, and the normal turned back after, so
	 * tilted platforms work too.
	 *
	 * @returns {Point | null} Null when the player isn't on a platform.
	 */
	calculateNormal() {
		const platform = this.player.boundPlatform;

		if (platform instanceof RoundedRectanglePlatform) {
			const local = this.getLocalNormal(platform);
			return platform.toWorldDirection(local);
		} else if (platform instanceof CirclePlatform) {
			// A circle's normal points straight out from its centre.
			const center = this.getPlatformCenter();
			const { position } = this.player.body;
			const dx = position.x - center.x;
			const dy = position.y - center.y;
			const length = Math.hypot(dx, dy);

			if (length === 0) return { x: 0, y: -1 };

			return { x: dx / length, y: dy / length };
		}

		return null;
	}

	/**
	 * The normal on a rounded rectangle, in the platform's own frame.
	 *
	 * @param {RoundedRectanglePlatform} platform The bound platform.
	 * @returns {Point} A unit vector, unrotated.
	 */
	getLocalNormal(platform) {
		const position = platform.toLocal(
			this.player.body.position,
			this.getPlatformCenter(),
		);
		const { x, y, width, height } = platform.innerRectangle;

		// The point on the inner rectangle nearest the player's centre.
		const closestPointX = Math.min(Math.max(position.x, x), x + width);
		const closestPointY = Math.min(Math.max(position.y, y), y + height);

		// getPoint traces the outline at the player's distance from the inner
		// rectangle: its four sides pushed out by `radius`, joined by a quarter
		// circle round each corner. The player is always somewhere on it.
		const radius = Math.hypot(
			position.x - closestPointX,
			position.y - closestPointY,
		);

		// The player's centre is inside the inner rectangle, so there's no outline.
		if (radius === 0) return { x: 0, y: -1 };

		const arcLength = (Math.PI * radius) / 2;

		/**
		 * A quarter circle around a corner, starting at the given angle.
		 * @param {number} centerX
		 * @param {number} centerY
		 * @param {number} startAngle
		 * @returns {(distance: number) => Point}
		 */
		const arc =
			(centerX, centerY, startAngle) =>
			/** Find a point along one rounded corner at the given distance. */
			(distance) => {
				const angle = startAngle - distance / radius;
				return {
					x: centerX + radius * Math.cos(angle),
					y: centerY + radius * Math.sin(angle),
				};
			};

		// Goes anticlockwise on screen, starting at the top side's right end.
		// That direction makes getCurveUnitNormal point out of the platform.
		/** @type {{ length: number, at: (distance: number) => Point }[]} */
		const segments = [
			{
				length: width,
				/** Find a point along the top edge. */
				at: (distance) => ({ x: x + width - distance, y: y - radius }),
			}, // Top side
			{ length: arcLength, at: arc(x, y, -Math.PI / 2) }, // Top-left corner
			{
				length: height,
				/** Find a point along the left edge. */
				at: (distance) => ({ x: x - radius, y: y + distance }),
			}, // Left side
			{ length: arcLength, at: arc(x, y + height, Math.PI) }, // Bottom-left corner
			{
				length: width,
				/** Find a point along the bottom edge. */
				at: (distance) => ({ x: x + distance, y: y + height + radius }),
			}, // Bottom side
			{ length: arcLength, at: arc(x + width, y + height, Math.PI / 2) }, // Bottom-right corner
			{
				length: height,
				/** Find a point along the right edge. */
				at: (distance) => ({
					x: x + width + radius,
					y: y + height - distance,
				}),
			}, // Right side
			{ length: arcLength, at: arc(x + width, y, 0) }, // Top-right corner
		];

		const perimeter = 2 * (width + height) + 4 * arcLength;
		/** @param {number} t Fraction of the way around the outline. */

		const getPoint = (t) => {
			let distance = t * perimeter;

			for (const segment of segments) {
				if (distance <= segment.length) return segment.at(distance);
				distance -= segment.length;
			}

			return segments[0].at(0);
		};

		// Work out which segment the player is on, and how far along it.
		const isLeft = closestPointX === x;
		const isRight = closestPointX === x + width;
		const isTop = closestPointY === y;
		const isBottom = closestPointY === y + height;

		/**
		 * How far round a corner's arc the player is.
		 * @param {number} centerX
		 * @param {number} centerY
		 * @param {number} startAngle
		 */
		const alongArc = (centerX, centerY, startAngle) => {
			const angle = Math.atan2(position.y - centerY, position.x - centerX);
			let turned = (startAngle - angle) % (2 * Math.PI);
			if (turned < 0) turned += 2 * Math.PI;
			// A hair past the start can wrap round to almost a full turn.
			if (turned > Math.PI) turned = 0;
			return Math.min(turned, Math.PI / 2) * radius;
		};

		let index;
		let distanceAlong;

		if (isTop && isLeft) {
			index = 1;
			distanceAlong = alongArc(x, y, -Math.PI / 2);
		} else if (isBottom && isLeft) {
			index = 3;
			distanceAlong = alongArc(x, y + height, Math.PI);
		} else if (isBottom && isRight) {
			index = 5;
			distanceAlong = alongArc(x + width, y + height, Math.PI / 2);
		} else if (isTop && isRight) {
			index = 7;
			distanceAlong = alongArc(x + width, y, 0);
		} else if (isTop) {
			index = 0;
			distanceAlong = x + width - closestPointX;
		} else if (isLeft) {
			index = 2;
			distanceAlong = closestPointY - y;
		} else if (isBottom) {
			index = 4;
			distanceAlong = closestPointX - x;
		} else {
			index = 6;
			distanceAlong = y + height - closestPointY;
		}

		const distanceBefore = segments
			.slice(0, index)
			.reduce(
				/** Sum the lengths of the perimeter segments. */ (total, segment) =>
					total + segment.length,
				0,
			);

		const t = (distanceBefore + distanceAlong) / perimeter;

		const normal = this.getCurveUnitNormal(getPoint, t);
		return normal.x === 0 && normal.y === 0 ? { x: 0, y: -1 } : normal;
	}

	/**
	 * @param {Point} p1
	 * @param {Point} p2
	 */
	getLineNormal(p1, p2) {
		const dx = p2.x - p1.x;
		const dy = p2.y - p1.y;

		// Returns two possible perpendicular vectors:
		// Left normal:  { x: -dy, y: dx }
		// Right normal: { x: dy, y: -dx }
		return { x: -dy, y: dx };
	}

	/**
	 * Calculates the unit normal at parameter `t` for any 2D parametric curve.
	 * @param {Function} getPoint - Function taking `t` (0 to 1) and returning {x, y}
	 * @param {number} t - Position along the curve
	 */
	getCurveUnitNormal(getPoint, t) {
		const epsilon = 0.0001; // Small step size

		// Clamp t values so we don't step outside [0, 1] bounds
		const t1 = Math.max(0, t - epsilon);
		const t2 = Math.min(1, t + epsilon);

		const p1 = getPoint(t1);
		const p2 = getPoint(t2);

		// Approximate the tangent vector
		const tx = p2.x - p1.x;
		const ty = p2.y - p1.y;

		const length = Math.hypot(tx, ty);
		if (length === 0) return { x: 0, y: 0 };

		// Rotate tangent 90 degrees and normalize
		return {
			x: -ty / length,
			y: tx / length,
		};
	}
}
