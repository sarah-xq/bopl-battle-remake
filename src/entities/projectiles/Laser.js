import { WATER_LEVEL } from "@src/config/game.js";
import { effectSheets } from "@src/config/sprites.js";
import Platform from "@src/entities/platforms/Platform.js";
import { ImageName, PlayerStateName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import Projectile from "./Projectile.js";

const { Bodies, Body, Vector, Vertices } = matter;

/** Width of the beam in pixels at normal player size. */
export const BASE_BEAM_WIDTH = 24;

// How far from the owner's centre the beam starts by default, so it leaves past the art.
const EMITTER_OFFSET = 32;
// How far the beam can travel in total, in pixels.
const MAX_RANGE = 900;
// How many times the beam can reflect off the water before it stops.
const MAX_BOUNCES = 1;
// How far past the water surface the reflected ray starts, so it clears it.
const SURFACE_OFFSET = 0.25;
const MIN_HIT_DISTANCE = 0.001;
const PARALLEL_EPSILON = 1e-9;
const EDGE_EPSILON = 1e-9;

// The water is flat, so its surface normal always points straight up.
const WATER_NORMAL = { x: 0, y: -1 };

// How much the beam's width pulses while firing.
const PULSE_SPEED = 22;
const PULSE_AMOUNT = 0.08;

// How hard the beam pushes an anchored platform along the beam, at normal player size.
const PLATFORM_PUSH_FORCE = 1.44;
// How hard the beam accelerates a loose body along the beam, per unit of mass.
// Kept near gravity's scale so light bodies are not flung away in one frame.
const LOOSE_PUSH_ACCELERATION = 0.0002;
const BEAM_GLOW_COLOUR = "rgba(255, 225, 80, 0.35)";
const BEAM_GLOW_EXTRA = 10;
const BEAM_COLOUR = "#ffe04a";
const CORE_COLOUR = "#ffffff";
const CORE_RATIO = 0.62;

// Animated bursts from beamOrb.png at the front and beamHit.png at the end.
const ORB_FRAMES = effectSheets.laserOrb.frames;
const HIT_FRAMES = effectSheets.laserHit.frames;
const FRAME_INTERVAL = 0.06;
const ORB_SIZE = 64;
const HIT_SIZE = 80;
const BURST_CORE_RATIO = 0.58;

// Tinted copies of burst frames, so each colour is built once.
const tintedFrames = new Map();

/**
 * Where a ray meets a surface, before its platform is attached.
 *
 * @typedef {object} RayHit
 * @property {Point} point Where the ray touched the surface.
 * @property {Point} normal Unit normal facing into the incoming ray.
 * @property {number} distance How far the hit is from the ray start.
 */

/**
 * Where a beam ray hit a platform.
 *
 * @typedef {RayHit & { platform: Platform }} PlatformHit
 */

/**
 * One straight piece of the beam.
 *
 * @typedef {object} LaserSegment
 * @property {Point} start Where the piece starts.
 * @property {Point} end Where the piece ends.
 */

/**
 * Keeps a direction a unit vector. A zero direction falls back to the owner's facing.
 *
 * @param {Point} direction The wanted direction.
 * @param {number} fallbackX Facing to use when the direction is zero.
 * @returns {Point} A unit direction.
 */
function unitDirection(direction, fallbackX) {
	const length = Math.hypot(direction.x, direction.y);

	if (length === 0) {
		return { x: fallbackX >= 0 ? 1 : -1, y: 0 };
	}

	return { x: direction.x / length, y: direction.y / length };
}

/**
 * Casts a ray against a circle.
 *
 * @param {Point} start Where the ray starts.
 * @param {Point} direction Unit direction of the ray.
 * @param {number} maxDistance How far the ray can reach.
 * @param {Point} center Circle's centre.
 * @param {number} radius Circle's radius.
 * @returns {RayHit | null} The nearest hit, or null if the ray misses or starts inside.
 */
function rayCircle(start, direction, maxDistance, center, radius) {
	const toCenterX = center.x - start.x;
	const toCenterY = center.y - start.y;
	const projection = toCenterX * direction.x + toCenterY * direction.y;

	if (projection < 0) {
		return null;
	}

	const startToCenterSquared = toCenterX * toCenterX + toCenterY * toCenterY;
	const radiusSquared = radius * radius;

	if (startToCenterSquared <= radiusSquared) {
		return null;
	}

	const closestSquared = startToCenterSquared - projection * projection;
	if (closestSquared > radiusSquared) {
		return null;
	}

	const distance = projection - Math.sqrt(radiusSquared - closestSquared);
	if (distance <= MIN_HIT_DISTANCE || distance > maxDistance) {
		return null;
	}

	const point = Vector.add(start, Vector.mult(direction, distance));
	let normal = Vector.normalise(Vector.sub(point, center));

	if (Vector.dot(direction, normal) > 0) {
		normal = Vector.neg(normal);
	}

	return { point, normal, distance };
}

/**
 * Casts a ray against a convex polygon, such as a platform's vertices.
 *
 * @param {Point} start Where the ray starts.
 * @param {Point} direction Unit direction of the ray.
 * @param {number} maxDistance How far the ray can reach.
 * @param {readonly Point[]} vertices Polygon's vertices, in order.
 * @returns {RayHit | null} The nearest hit, or null if the ray misses or starts inside.
 */
function rayPolygon(start, direction, maxDistance, vertices) {
	if (Vertices.contains(vertices, start)) {
		return null;
	}

	/** @type {RayHit | null} */
	let closest = null;

	for (let index = 0; index < vertices.length; index += 1) {
		const edgeStart = vertices[index];
		const edgeEnd = vertices[(index + 1) % vertices.length];
		const edge = Vector.sub(edgeEnd, edgeStart);
		const cross = Vector.cross(direction, edge);

		if (Math.abs(cross) < PARALLEL_EPSILON) {
			continue;
		}

		const toEdge = Vector.sub(edgeStart, start);
		const distance = Vector.cross(toEdge, edge) / cross;
		const alongEdge = Vector.cross(toEdge, direction) / cross;

		if (distance <= MIN_HIT_DISTANCE || distance > maxDistance) {
			continue;
		}
		if (alongEdge < -EDGE_EPSILON || alongEdge > 1 + EDGE_EPSILON) {
			continue;
		}
		if (closest !== null && distance >= closest.distance) {
			continue;
		}

		let normal = Vector.normalise({ x: -edge.y, y: edge.x });
		if (Vector.dot(direction, normal) > 0) {
			normal = Vector.neg(normal);
		}

		closest = {
			point: Vector.add(start, Vector.mult(direction, distance)),
			normal,
			distance,
		};
	}

	return closest;
}

/**
 * Finds where a ray from above meets the flat water surface.
 *
 * @param {Point} start Where the ray starts.
 * @param {Point} direction Unit direction of the ray.
 * @param {number} maxDistance How far the ray can reach.
 * @returns {RayHit | null} The nearest water hit, or null if the ray misses.
 */
function rayWater(start, direction, maxDistance) {
	if (direction.y <= 0) {
		return null;
	}

	const distance = (WATER_LEVEL - start.y) / direction.y;
	if (distance <= MIN_HIT_DISTANCE || distance > maxDistance) {
		return null;
	}

	return {
		point: {
			x: start.x + direction.x * distance,
			y: WATER_LEVEL,
		},
		normal: WATER_NORMAL,
		distance,
	};
}

/**
 * Reflects a direction off a surface: R = D - 2(D . N)N.
 *
 * @param {Point} direction Unit incoming direction.
 * @param {Point} normal Unit surface normal.
 * @returns {Point} Unit reflected direction.
 */
function reflect(direction, normal) {
	const dot = Vector.dot(direction, normal);

	return Vector.normalise({
		x: direction.x - 2 * dot * normal.x,
		y: direction.y - 2 * dot * normal.y,
	});
}

/**
 * Finds how far a point is from a line segment.
 *
 * @param {Point} point The point to measure from.
 * @param {Point} start Where the segment starts.
 * @param {Point} end Where the segment ends.
 * @returns {number} Distance in pixels.
 */
function distanceToSegment(point, start, end) {
	const dx = end.x - start.x;
	const dy = end.y - start.y;
	const lengthSquared = dx * dx + dy * dy;

	if (lengthSquared === 0) {
		return Math.hypot(point.x - start.x, point.y - start.y);
	}

	const raw =
		((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared;
	const along = Math.max(0, Math.min(1, raw));
	const closestX = start.x + dx * along;
	const closestY = start.y + dy * along;

	return Math.hypot(point.x - closestX, point.y - closestY);
}

/**
 * Finds the unit direction a beam segment travels in.
 *
 * @param {LaserSegment} segment The segment to measure.
 * @returns {Point} Unit direction, or zero for a zero-length segment.
 */
function segmentDirection(segment) {
	const dx = segment.end.x - segment.start.x;
	const dy = segment.end.y - segment.start.y;
	const length = Math.hypot(dx, dy);

	if (length === 0) {
		return { x: 0, y: 0 };
	}

	return { x: dx / length, y: dy / length };
}

/**
 * Finds a body's reach from its centre for beam touch checks.
 *
 * @param {MatterBody} body The body to measure.
 * @returns {number} Radius in pixels.
 */
function bodyRadius(body) {
	if (body.circleRadius) {
		return body.circleRadius;
	}

	const { min, max } = body.bounds;
	return Math.max(max.x - min.x, max.y - min.y) / 2;
}

/**
 * Makes a tinted copy of a burst frame, cached by colour and frame.
 *
 * @param {CanvasImageSource} image The loaded burst sheet.
 * @param {AnchoredFrame} frame The part of the sheet to tint.
 * @param {string} colour Fill colour.
 * @returns {HTMLCanvasElement} The tinted copy.
 */
function tintedFrame(image, frame, colour) {
	const key = `${colour}:${frame.x},${frame.y},${frame.width},${frame.height}`;
	const cached = tintedFrames.get(key);

	if (cached) {
		return cached;
	}

	const canvas = document.createElement("canvas");
	canvas.width = frame.width;
	canvas.height = frame.height;
	const context = canvas.getContext("2d");

	if (context) {
		context.drawImage(
			image,
			frame.x,
			frame.y,
			frame.width,
			frame.height,
			0,
			0,
			frame.width,
			frame.height,
		);
		context.globalCompositeOperation = "source-in";
		context.fillStyle = colour;
		context.fillRect(0, 0, frame.width, frame.height);
	}

	tintedFrames.set(key, canvas);

	return canvas;
}

/**
 * A continuous beam whose thickness scales with its owner's size. It shows an
 * animated orb at its front while charging, stops when it hits a platform,
 * reflects off the water, and eliminates other players it touches. It pushes
 * objects along the beam at their centre of mass and leaves a black track on a
 * platform it hits.
 *
 * Owner: Sarah Soucy (Death Laser).
 * @see src/states/player/PlayerDeathLaserState.js
 */
export default class Laser extends Projectile {
	/** Straight pieces of the beam, from the player to its end. @type {LaserSegment[]} */
	segments = [];

	/** Unit direction the beam leaves its owner. */
	aim = { x: 1, y: 0 };

	/** Unit direction of the beam's last piece, for the end burst. */
	endDirection = { x: 1, y: 0 };

	/** Where the beam leaves its owner, for the front orb. */
	origin = { x: 0, y: 0 };

	/** Whether the beam is still charging at its front. */
	isCharging = false;

	/** Seconds since the beam was fired, for its pulse and frame animation. */
	elapsed = 0;

	/** How wide the beam is drawn, in pixels. */
	beamWidth = BASE_BEAM_WIDTH;

	/** How far from the owner's centre the beam starts, in pixels at normal size. */
	emitterOffset = EMITTER_OFFSET;

	/** Platform the beam stops on, if it hit one. @type {Platform | undefined} */
	hitPlatform;

	/** Platform currently receiving this beam's black track. @type {Platform | undefined} */
	trackPlatform;

	/**
	 * Builds a beam at its owner. Its tiny sensor body has no collisions; the
	 * beam finds platforms and the water surface with its own raycast.
	 *
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} owner Player firing the beam.
	 * @param {Point} aim Direction the beam starts in.
	 * @param {boolean} [charging=false] Whether the beam starts in its charge-up.
	 * @param {number} [emitterOffset=EMITTER_OFFSET] How far from the owner's centre the beam starts.
	 */
	constructor(
		game,
		owner,
		aim,
		charging = false,
		emitterOffset = EMITTER_OFFSET,
	) {
		const { position } = owner.body;
		const body = Bodies.circle(position.x, position.y, 1, {
			isStatic: true,
			isSensor: true,
			collisionFilter: { mask: 0 },
		});

		super(game, body, owner);
		this.aim = unitDirection(aim, owner.facingRight ? 1 : -1);
		this.isCharging = charging;
		this.emitterOffset = emitterOffset;
		this.refresh();
	}

	/**
	 * Turns the beam toward a new direction. The raycast runs on the next update.
	 *
	 * @param {Point} aim Direction to point the beam in.
	 * @returns {void}
	 */
	setAim(aim) {
		this.aim = unitDirection(aim, this.aim.x >= 0 ? 1 : -1);
	}

	/**
	 * Ends the charge-up and lets the beam out.
	 *
	 * @returns {void}
	 */
	startFiring() {
		if (!this.isCharging) {
			return;
		}

		this.isCharging = false;
		this.refresh();
	}

	/**
	 * Advances the pulse and animation, rebuilds the beam against the platforms
	 * and water surface, and eliminates other players the beam touches.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.shouldCleanUp) {
			return;
		}

		this.elapsed += dt;
		this.refresh();
		this.killTouchedPlayers();
		this.pushTouchedObjects();
		this.paintTrack();
	}

	/**
	 * Traces the beam from the owner along its aim. It stops at the first
	 * platform it hits and reflects once when it reaches the water. While
	 * charging, it only records the front point and clears the beam.
	 *
	 * @returns {void}
	 */
	refresh() {
		const position = this.owner.body.position;

		Body.setPosition(this.body, { x: position.x, y: position.y });
		this.beamWidth = BASE_BEAM_WIDTH * this.owner.sizeScale;
		this.hitPlatform = undefined;

		const emitterDistance = this.emitterOffset * this.owner.sizeScale;
		let start = {
			x: position.x + this.aim.x * emitterDistance,
			y: position.y + this.aim.y * emitterDistance,
		};
		this.origin = start;

		if (this.isCharging) {
			this.segments = [];
			this.endDirection = this.aim;
			return;
		}

		const platforms = (this.owner.arena?.platforms ?? []).filter(
			/** Trace only against platforms that are still active. */
			(platform) => !platform.shouldCleanUp,
		);
		let direction = this.aim;
		let remaining = MAX_RANGE;

		/** @type {LaserSegment[]} */
		const segments = [];

		for (let bounce = 0; bounce <= MAX_BOUNCES; bounce += 1) {
			const platformHit = this.castRay(start, direction, remaining, platforms);
			const waterHit = rayWater(start, direction, remaining);

			if (
				waterHit &&
				(!platformHit || waterHit.distance < platformHit.distance)
			) {
				segments.push({ start, end: waterHit.point });
				remaining -= waterHit.distance;

				if (bounce === MAX_BOUNCES || remaining <= MIN_HIT_DISTANCE) {
					this.endDirection = direction;
					break;
				}

				direction = reflect(direction, waterHit.normal);
				start = Vector.add(
					waterHit.point,
					Vector.mult(direction, SURFACE_OFFSET),
				);
				this.endDirection = direction;
				continue;
			}

			if (platformHit) {
				segments.push({ start, end: platformHit.point });
				this.endDirection = direction;
				this.hitPlatform = platformHit.platform;
				break;
			}

			segments.push({
				start,
				end: Vector.add(start, Vector.mult(direction, remaining)),
			});
			this.endDirection = direction;
			break;
		}

		this.segments = segments;
	}

	/**
	 * Eliminates every other living player whose body touches the beam. The
	 * owner and invulnerable players are not hurt.
	 *
	 * @returns {void}
	 */
	killTouchedPlayers() {
		if (this.isCharging || this.segments.length === 0) {
			return;
		}

		const players = this.owner.arena?.players ?? [];
		const beamRadius = this.beamWidth / 2;

		for (const player of players) {
			if (
				player === this.owner ||
				player.isDead ||
				player.isInvulnerable ||
				player.shouldCleanUp
			) {
				continue;
			}

			const radius = beamRadius + (player.body.circleRadius ?? 0);

			if (this.touchingSegment(player.body.position, radius)) {
				player.changeState(PlayerStateName.Death);
			}
		}
	}

	/**
	 * Finds the first beam segment a point lies within.
	 *
	 * @param {Point} point Point to test.
	 * @param {number} radius Distance from the segment that counts as touching.
	 * @returns {LaserSegment | null} The touching segment, or null if none touches.
	 */
	touchingSegment(point, radius) {
		return (
			this.segments.find(
				/** Find a segment that reaches the target's collision radius. */
				(segment) =>
					distanceToSegment(point, segment.start, segment.end) <= radius,
			) ?? null
		);
	}

	/**
	 * Pushes every movable object the beam touches along the beam's direction.
	 * The force always goes through the body's centre of mass, so the angle
	 * where the beam meets the object does not change the push. Players killed
	 * by the beam are skipped; invulnerable players and loose objects still get
	 * pushed.
	 *
	 * @returns {void}
	 */
	pushTouchedObjects() {
		if (this.isCharging || this.segments.length === 0) {
			return;
		}

		const arena = this.owner.arena;
		if (!arena) {
			return;
		}

		const sizeFactor = this.beamWidth / BASE_BEAM_WIDTH;
		const beamRadius = this.beamWidth / 2;
		const pushed = new Set();

		if (this.hitPlatform && !this.hitPlatform.shouldCleanUp) {
			const segment = this.segments[this.segments.length - 1];
			const direction = segment ? segmentDirection(segment) : this.aim;

			if (direction.x !== 0 || direction.y !== 0) {
				this.pushObject(this.hitPlatform, direction, sizeFactor);
				pushed.add(this.hitPlatform);
			}
		}

		for (const player of arena.players) {
			if (
				player === this.owner ||
				player.isDead ||
				player.shouldCleanUp ||
				player.body.isStatic ||
				pushed.has(player)
			) {
				continue;
			}

			const radius = beamRadius + (player.body.circleRadius ?? 0);
			const segment = this.touchingSegment(player.body.position, radius);

			if (segment) {
				this.pushObject(player, segmentDirection(segment), sizeFactor);
				pushed.add(player);
			}
		}

		for (const projectile of arena.projectiles) {
			if (
				projectile === this ||
				!projectile.canBeKnockedBack() ||
				pushed.has(projectile)
			) {
				continue;
			}

			const radius = beamRadius + bodyRadius(projectile.body);
			const segment = this.touchingSegment(projectile.body.position, radius);

			if (segment) {
				this.pushObject(projectile, segmentDirection(segment), sizeFactor);
				pushed.add(projectile);
			}
		}
	}

	/**
	 * Applies a push force at an object's centre of mass, along the beam.
	 * Anchored platforms need a fixed force to shift against their tether;
	 * loose bodies use a mass-scaled force so their push stays controlled.
	 *
	 * @param {GameObject} object The object to push.
	 * @param {Point} direction Unit direction of the beam.
	 * @param {number} sizeFactor How much bigger the beam is than normal.
	 * @returns {void}
	 */
	pushObject(object, direction, sizeFactor) {
		const { body } = object;

		if (body.isStatic || body.mass <= 0) {
			return;
		}

		const anchored = object instanceof Platform && Boolean(object.anchor);
		const strength = anchored
			? PLATFORM_PUSH_FORCE * sizeFactor
			: body.mass * LOOSE_PUSH_ACCELERATION * sizeFactor;

		object.push({
			x: direction.x * strength,
			y: direction.y * strength,
		});
	}

	/**
	 * Paints a constant-width black track on the platform the beam hits. The
	 * track moves with the platform and stays after the beam ends.
	 *
	 * @returns {void}
	 */
	paintTrack() {
		const platform = this.hitPlatform;
		const segment = this.segments[this.segments.length - 1];

		if (this.isCharging || !platform || !segment || platform.shouldCleanUp) {
			if (this.trackPlatform) {
				this.trackPlatform.endTrack(this);
				this.trackPlatform = undefined;
			}
			return;
		}

		if (this.trackPlatform !== platform) {
			this.trackPlatform?.endTrack(this);
			this.trackPlatform = platform;
		}

		platform.paintTrack(this, segment.end, this.beamWidth);
	}

	/**
	 * Finds the nearest platform surface along a ray.
	 *
	 * @param {Point} start Where the ray starts.
	 * @param {Point} direction Unit direction of the ray.
	 * @param {number} maxDistance How far the ray can reach.
	 * @param {readonly Platform[]} platforms Platforms the beam can hit.
	 * @returns {PlatformHit | null} The nearest hit, or null if the ray hits nothing.
	 */
	castRay(start, direction, maxDistance, platforms) {
		/** @type {PlatformHit | null} */
		let closest = null;

		for (const platform of platforms) {
			const { body } = platform;
			const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];

			for (const part of parts) {
				const radius = part.circleRadius ?? 0;
				const hit =
					radius > 0
						? rayCircle(start, direction, maxDistance, part.position, radius)
						: rayPolygon(start, direction, maxDistance, part.vertices);

				if (hit && (!closest || hit.distance < closest.distance)) {
					closest = { ...hit, platform };
				}
			}
		}

		return closest;
	}

	/**
	 * Draws the pulsing yellow beam with a white core, a small splash at the
	 * water bounce, an animated burst at the end, and an animated orb at the
	 * front. While charging, it draws only the front orb.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		const pulse = 1 + Math.sin(this.elapsed * PULSE_SPEED) * PULSE_AMOUNT;
		const width = this.beamWidth * pulse;

		if (this.isCharging) {
			this.renderBurst(
				context,
				ImageName.LaserOrb,
				ORB_FRAMES,
				this.origin,
				this.aim,
				ORB_SIZE,
				width,
			);
			return;
		}

		if (this.segments.length === 0) {
			return;
		}

		const segments = this.segments;

		this.strokeBeam(context, BEAM_GLOW_COLOUR, width + BEAM_GLOW_EXTRA);
		this.strokeBeam(context, BEAM_COLOUR, width);
		this.strokeBeam(context, CORE_COLOUR, width * CORE_RATIO);
		this.renderBounceFlare(context, width);
		this.renderBurst(
			context,
			ImageName.LaserHit,
			HIT_FRAMES,
			segments[segments.length - 1].end,
			this.endDirection,
			HIT_SIZE,
			width,
		);
		this.renderBurst(
			context,
			ImageName.LaserOrb,
			ORB_FRAMES,
			segments[0].start,
			this.aim,
			ORB_SIZE,
			width,
		);
	}

	/**
	 * Strokes the beam's whole path in one colour and width.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {string} colour Stroke colour.
	 * @param {number} lineWidth Stroke width in pixels.
	 * @returns {void}
	 */
	strokeBeam(context, colour, lineWidth) {
		context.save();
		context.strokeStyle = colour;
		context.lineWidth = lineWidth;
		context.lineCap = "round";
		context.lineJoin = "round";
		context.beginPath();

		this.segments.forEach(
			/** Draw one beam segment in path order. */ (segment, index) => {
				if (index === 0) {
					context.moveTo(segment.start.x, segment.start.y);
				}
				context.lineTo(segment.end.x, segment.end.y);
			},
		);

		context.stroke();
		context.restore();
	}

	/**
	 * Draws a small glow on the water surface where the beam reflects.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {number} width Beam width in pixels.
	 * @returns {void}
	 */
	renderBounceFlare(context, width) {
		if (this.segments.length < 2) {
			return;
		}

		const point = this.segments[0].end;

		context.save();
		context.beginPath();
		context.ellipse(
			point.x,
			point.y,
			width * 1.4,
			width * 0.55,
			0,
			0,
			Math.PI * 2,
		);
		context.fillStyle = BEAM_GLOW_COLOUR;
		context.fill();

		context.beginPath();
		context.ellipse(
			point.x,
			point.y,
			width * 0.8,
			width * 0.32,
			0,
			0,
			Math.PI * 2,
		);
		context.fillStyle = CORE_COLOUR;
		context.fill();
		context.restore();
	}

	/**
	 * Draws an animated burst from a sheet, turned to follow a direction, with
	 * a white core inside the yellow burst.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {string} imageName An ImageName for the burst sheet.
	 * @param {readonly AnchoredFrame[]} frames Frames to animate through.
	 * @param {Point} point Where the burst is centred.
	 * @param {Point} direction Direction the burst points in.
	 * @param {number} size Burst size in pixels at normal beam width.
	 * @param {number} width Beam width in pixels.
	 * @returns {void}
	 */
	renderBurst(context, imageName, frames, point, direction, size, width) {
		const graphic = this.game.images.get(imageName);
		const image = graphic?.image;

		if (!image?.naturalWidth || !image.complete) {
			return;
		}

		const frame =
			frames[Math.floor(this.elapsed / FRAME_INTERVAL) % frames.length];
		if (!frame) {
			return;
		}

		const scale =
			(size * (width / BASE_BEAM_WIDTH)) / Math.max(frame.width, frame.height);
		const gold = tintedFrame(image, frame, BEAM_COLOUR);
		const core = tintedFrame(image, frame, CORE_COLOUR);
		const coreScale = scale * BURST_CORE_RATIO;

		context.save();
		context.translate(point.x, point.y);
		context.rotate(Math.atan2(direction.y, direction.x));
		context.drawImage(
			gold,
			(-frame.width * scale) / 2,
			(-frame.height * scale) / 2,
			frame.width * scale,
			frame.height * scale,
		);
		context.drawImage(
			core,
			(-frame.width * coreScale) / 2,
			(-frame.height * coreScale) / 2,
			frame.width * coreScale,
			frame.height * coreScale,
		);
		context.restore();
	}
}
