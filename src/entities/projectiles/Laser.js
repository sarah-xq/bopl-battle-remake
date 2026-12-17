import { WATER_LEVEL } from "@src/config/game.js";
import { effectSheets } from "@src/config/sprites.js";
import Platform from "@src/entities/platforms/Platform.js";
import { ImageName, PlayerStateName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import Grenade from "./Grenade.js";
import Projectile from "./Projectile.js";

const { Bodies, Body, Vector, Vertices } = matter;

/** Width of the beam in pixels at normal player size. */
export const BASE_BEAM_WIDTH = 24;

// How far from the owner's centre the beam starts by default, so it leaves past the art.
const EMITTER_OFFSET = 32;
// How far the beam can travel before it reflects, in pixels.
const MAX_RANGE = 900;
// How far a reflected beam travels, in pixels: far enough to leave the arena.
const REFLECTED_RANGE = 100000;
// How many times the beam can reflect off the water before it stops.
const MAX_BOUNCES = 1;
// Let the firing pose render before a water reflection can kill the shooter.
const OWNER_REFLECTION_GRACE_FRAMES = 2;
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

// How far a merged beam travels, in pixels: far enough to leave the arena.
const COMBINED_RANGE = 100000;
// Each merged beam adds this fraction to the combined beam's width and push.
const COMBINE_WIDTH_BONUS = 0.5;
// Beams crossing at more than 90 degrees (a dot below this) clash instead of merge.
const INTERFERENCE_DOT = 0;
// Smallest sine used when pulling clashing beams back to their edges.
const CLASH_ANGLE_EPSILON = 1e-6;

// How hard the beam pushes an anchored platform along the beam, at normal player size.
const PLATFORM_PUSH_FORCE = 1.44;
// How hard the beam accelerates a loose body along the beam, per unit of mass.
// Kept near gravity's scale so light bodies are not flung away in one frame.
const LOOSE_PUSH_ACCELERATION = 0.0002;
// Rock-form players are light, but need a strong shove when they block a beam.
const ROCK_PUSH_ACCELERATION = 0.004;
const BEAM_GLOW_COLOUR = "rgba(255, 225, 80, 0.35)";
const BEAM_GLOW_EXTRA = 10;
const BEAM_COLOUR = "#ffe04a";
const COMBINED_GLOW_COLOUR = "rgba(120, 235, 255, 0.45)";
const COMBINED_BEAM_COLOUR = "#8ff0ff";
const CORE_COLOUR = "#ffffff";
const CORE_RATIO = 0.62;

// Animated bursts from beamOrb.png at the front and beamHit.png at the end.
const ORB_FRAMES = effectSheets.laserOrb.frames;
const HIT_FRAMES = effectSheets.laserHit.frames;
const FRAME_INTERVAL = 0.06;
const ORB_SIZE = 64;
const HIT_SIZE = 80;
// How thick the coloured rim around a burst's white inside is, in sheet pixels.
const BURST_RIM = 6;
// Alpha above this counts as part of a burst frame's shape.
const BURST_ALPHA_THRESHOLD = 32;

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
 * @property {boolean} [reflected] Whether the piece comes after a water reflection.
 * @property {{ player: Player, direction: Point }} [rockHit] The rock-form player stopping the piece.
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
 * Measures how long a path of segments is.
 *
 * @param {LaserSegment[]} segments The path to measure.
 * @returns {number} Total length in pixels.
 */
function pathLength(segments) {
	let total = 0;

	for (const segment of segments) {
		total += Math.hypot(
			segment.end.x - segment.start.x,
			segment.end.y - segment.start.y,
		);
	}

	return total;
}

/**
 * Keeps only the part of a path before a distance from its start.
 *
 * @param {LaserSegment[]} segments The path to cut.
 * @param {number} maxDistance How far along the path to keep, in pixels.
 * @returns {LaserSegment[]} The shortened path.
 */
function clipSegments(segments, maxDistance) {
	/** @type {LaserSegment[]} */
	const clipped = [];
	let travelled = 0;

	for (const segment of segments) {
		const dx = segment.end.x - segment.start.x;
		const dy = segment.end.y - segment.start.y;
		const length = Math.hypot(dx, dy);

		if (travelled + length <= maxDistance + EDGE_EPSILON) {
			clipped.push(segment);
			travelled += length;
			continue;
		}

		const allowed = maxDistance - travelled;
		if (allowed > MIN_HIT_DISTANCE && length > 0) {
			const ratio = Math.max(0, Math.min(1, allowed / length));
			clipped.push({
				start: segment.start,
				end: {
					x: segment.start.x + dx * ratio,
					y: segment.start.y + dy * ratio,
				},
				reflected: segment.reflected,
			});
		}
		break;
	}

	return clipped;
}

/**
 * Finds where two segments cross. Collinear opposing segments clash where they
 * overlap.
 *
 * @param {Point} aStart Where the first segment starts.
 * @param {Point} aEnd Where the first segment ends.
 * @param {Point} bStart Where the second segment starts.
 * @param {Point} bEnd Where the second segment ends.
 * @returns {{ point: Point, t: number } | null} Where the first segment is cut, and how far along it, or null.
 */
function segmentIntersection(aStart, aEnd, bStart, bEnd) {
	const rX = aEnd.x - aStart.x;
	const rY = aEnd.y - aStart.y;
	const sX = bEnd.x - bStart.x;
	const sY = bEnd.y - bStart.y;
	const rLength = Math.hypot(rX, rY);
	const denominator = rX * sY - rY * sX;
	const toBX = bStart.x - aStart.x;
	const toBY = bStart.y - aStart.y;

	if (Math.abs(denominator) < PARALLEL_EPSILON) {
		if (rLength === 0) {
			return null;
		}

		const perpendicular = Math.abs(rX * toBY - rY * toBX) / rLength;
		if (perpendicular > MIN_HIT_DISTANCE) {
			return null;
		}

		const bStartT = (toBX * rX + toBY * rY) / (rLength * rLength);
		const bEndT =
			((bEnd.x - aStart.x) * rX + (bEnd.y - aStart.y) * rY) /
			(rLength * rLength);
		const overlapStart = Math.max(0, Math.min(bStartT, bEndT));
		const overlapEnd = Math.min(1, Math.max(bStartT, bEndT));

		if (overlapStart > overlapEnd + EDGE_EPSILON) {
			return null;
		}

		const t = Math.max(0, Math.min(1, overlapStart));
		return {
			point: { x: aStart.x + rX * t, y: aStart.y + rY * t },
			t,
		};
	}

	const t = (toBX * sY - toBY * sX) / denominator;
	const u = (toBX * rY - toBY * rX) / denominator;

	if (
		t < -EDGE_EPSILON ||
		t > 1 + EDGE_EPSILON ||
		u < -EDGE_EPSILON ||
		u > 1 + EDGE_EPSILON
	) {
		return null;
	}

	const clampedT = Math.max(0, Math.min(1, t));

	return {
		point: {
			x: aStart.x + rX * clampedT,
			y: aStart.y + rY * clampedT,
		},
		t: clampedT,
	};
}

/**
 * Picks the hex colour of a player's beam, falling back to the beam colour.
 *
 * @param {Player} player The player who owns a beam.
 * @returns {string} A hex colour.
 */
function playerBeamColour(player) {
	const colour = player.slot?.colour;

	return typeof colour === "string" && colour.startsWith("#")
		? colour
		: BEAM_COLOUR;
}

/**
 * Finds how far a clashing beam must stop before its centreline reaches the
 * crossing, so the two beams' edges touch instead of sliding through each
 * other.
 *
 * @param {Laser} first The beam being checked.
 * @param {Laser} second The beam it clashes with.
 * @param {Point} direction Unit travel direction of the first beam.
 * @param {Point} otherDirection Unit travel direction of the second beam.
 * @returns {number} Distance to pull back along the first beam, in pixels.
 */
function clashPullback(first, second, direction, otherDirection) {
	const radius = (first.beamWidth + second.beamWidth) / 2;
	const sine = Math.abs(
		direction.x * otherDirection.y - direction.y * otherDirection.x,
	);

	if (sine < CLASH_ANGLE_EPSILON) {
		return radius;
	}

	return radius / sine;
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
 * Splits a hex colour into its red, green and blue parts.
 *
 * @param {string} colour A hex colour like "#ffe04a".
 * @returns {[number, number, number]} The colour's channels, from 0 to 255.
 */
function hexToRgb(colour) {
	const value = Number.parseInt(colour.slice(1), 16);

	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/**
 * Adds an alpha value to a hex colour.
 *
 * @param {string} colour A hex colour like "#ffe04a".
 * @param {number} alpha Opacity from 0 to 1.
 * @returns {string} An rgba colour string.
 */
function colourWithAlpha(colour, alpha) {
	const [red, green, blue] = hexToRgb(colour);

	return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/**
 * Makes a tinted copy of a burst frame, cached by colour and frame. The whole
 * burst shape is filled white, with a rim in the given colour, so the inside
 * stays white on every frame.
 *
 * @param {CanvasImageSource} image The loaded burst sheet.
 * @param {AnchoredFrame} frame The part of the sheet to tint.
 * @param {string} colour Rim colour.
 * @returns {HTMLCanvasElement} The tinted copy.
 */
function tintedFrame(image, frame, colour) {
	const key = `${colour}:${frame.x},${frame.y},${frame.width},${frame.height}`;
	const cached = tintedFrames.get(key);

	if (cached) {
		return cached;
	}

	const { width, height } = frame;
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d");

	if (context) {
		context.drawImage(
			image,
			frame.x,
			frame.y,
			width,
			height,
			0,
			0,
			width,
			height,
		);
		const imageData = context.getImageData(0, 0, width, height);
		const pixels = imageData.data;
		const total = width * height;
		const solid = new Uint8Array(total);

		for (let index = 0; index < total; index += 1) {
			if (pixels[index * 4 + 3] > BURST_ALPHA_THRESHOLD) {
				solid[index] = 1;
			}
		}

		// Flood fill the transparent background outside the burst from the
		// frame's edges, so holes inside the burst stay part of its shape.
		const exterior = new Uint8Array(total);
		/** @type {number[]} */
		const queue = [];

		/** @param {number} index Pixel index to add to the outside. */
		const enqueue = (index) => {
			if (!solid[index] && !exterior[index]) {
				exterior[index] = 1;
				queue.push(index);
			}
		};

		for (let x = 0; x < width; x += 1) {
			enqueue(x);
			enqueue((height - 1) * width + x);
		}
		for (let y = 0; y < height; y += 1) {
			enqueue(y * width);
			enqueue(y * width + width - 1);
		}
		for (let head = 0; head < queue.length; head += 1) {
			const index = queue[head];
			const x = index % width;
			const y = (index - x) / width;

			if (x > 0) {
				enqueue(index - 1);
			}
			if (x < width - 1) {
				enqueue(index + 1);
			}
			if (y > 0) {
				enqueue(index - width);
			}
			if (y < height - 1) {
				enqueue(index + width);
			}
		}

		// Measure each shape pixel's depth from the outside; deep pixels are
		// the inside and turn white, shallow ones form the coloured rim.
		const depth = new Int32Array(total).fill(-1);
		/** @type {number[]} */
		const edgeQueue = [];

		for (let index = 0; index < total; index += 1) {
			if (exterior[index]) {
				depth[index] = 0;
				edgeQueue.push(index);
			}
		}
		for (let head = 0; head < edgeQueue.length; head += 1) {
			const index = edgeQueue[head];
			const x = index % width;
			const y = (index - x) / width;
			const nextDepth = depth[index] + 1;

			if (x > 0 && depth[index - 1] === -1) {
				depth[index - 1] = nextDepth;
				edgeQueue.push(index - 1);
			}
			if (x < width - 1 && depth[index + 1] === -1) {
				depth[index + 1] = nextDepth;
				edgeQueue.push(index + 1);
			}
			if (y > 0 && depth[index - width] === -1) {
				depth[index - width] = nextDepth;
				edgeQueue.push(index - width);
			}
			if (y < height - 1 && depth[index + width] === -1) {
				depth[index + width] = nextDepth;
				edgeQueue.push(index + width);
			}
		}

		const [red, green, blue] = hexToRgb(colour);

		for (let index = 0; index < total; index += 1) {
			if (exterior[index]) {
				continue;
			}

			const pixel = index * 4;
			if (pixels[pixel + 3] <= BURST_ALPHA_THRESHOLD) {
				pixels[pixel + 3] = 255;
			}

			if (depth[index] > BURST_RIM) {
				pixels[pixel] = 255;
				pixels[pixel + 1] = 255;
				pixels[pixel + 2] = 255;
			} else {
				pixels[pixel] = red;
				pixels[pixel + 1] = green;
				pixels[pixel + 2] = blue;
			}
		}

		context.putImageData(imageData, 0, 0);
	}

	tintedFrames.set(key, canvas);

	return canvas;
}

/**
 * A continuous beam whose thickness scales with its owner's size. It shows an
 * animated orb at its front while charging and reflects off the water. It
 * eliminates players and detonates grenades it touches. Platforms and players
 * in rock form stop the beam and get pushed. A platform hit also leaves a black
 * track.
 *
 * Owner: Sarah Soucy (Death Laser).
 * @see src/states/player/PlayerDeathLaserState.js
 */
export default class Laser extends Projectile {
	/** Straight pieces of the beam, from the player to its end. @type {LaserSegment[]} */
	segments = [];

	/** Straight pieces before beam interactions, for other beams to inspect. @type {LaserSegment[]} */
	baseSegments = [];

	/** Water bounce points, with the incoming beam's direction. @type {{ point: Point, direction: Point }[]} */
	bouncePoints = [];

	/** Where another beam stopped this beam by clashing. @type {Point | null} */
	interferenceNode = null;

	/** Where another beam stopped this beam by merging, if it did. @type {Point | null} */
	mergePoint = null;

	/** Where the other beam stops when the two beams collide. @type {Point | null} */
	collisionOtherPoint = null;

	/** Whether this beam draws the collision bursts for both beams. */
	collisionLeader = false;

	/** Direction the other colliding beam was travelling. */
	collisionOtherDirection = { x: 1, y: 0 };

	/** Colour of the other colliding beam. */
	collisionOtherColour = BEAM_COLOUR;

	/** Combined beam this beam leads after merging, if any. @type {LaserSegment | null} */
	combinedSegment = null;

	/** How much wider and stronger the combined beam is than a normal beam. */
	combinedStrength = 1;

	/** Unit direction the beam leaves its owner. */
	aim = { x: 1, y: 0 };

	/** Unit direction of the beam's last piece, for the end burst. */
	endDirection = { x: 1, y: 0 };

	/** Where the beam leaves its owner, for the front orb. */
	origin = { x: 0, y: 0 };

	/** Whether the beam is still charging at its front. */
	isCharging = false;

	/** Firing updates left before the beam can hit its owner after a reflection. */
	ownerGraceFrames = OWNER_REFLECTION_GRACE_FRAMES;

	/** Seconds since the beam was fired, for its pulse and frame animation. */
	elapsed = 0;

	/** How wide the beam is drawn, in pixels. */
	beamWidth = BASE_BEAM_WIDTH;

	/** The beam's colour, taken from its owner's colour. */
	beamColour = BEAM_COLOUR;

	/** The soft glow colour around the beam. */
	beamGlowColour = BEAM_GLOW_COLOUR;

	/** How far from the owner's centre the beam starts, in pixels at normal size. */
	emitterOffset = EMITTER_OFFSET;

	/** Platform the beam stops on, if it hit one. @type {Platform | undefined} */
	hitPlatform;

	/** Platform currently receiving this beam's black track. @type {Platform | undefined} */
	trackPlatform;

	/**
	 * Builds a beam at its owner. Its tiny sensor body has no collisions; the
	 * beam traces its own collisions.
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
		this.beamColour = playerBeamColour(owner);
		this.beamGlowColour = colourWithAlpha(this.beamColour, 0.35);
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
	 * Advances the animation, rebuilds the beam, and applies its effects.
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
		if (!this.isCharging && this.ownerGraceFrames > 0) {
			this.ownerGraceFrames -= 1;
		}
		this.pushTouchedObjects();
		this.paintTrack();
	}

	/**
	 * Traces the beam from the owner along its aim. It stops at the first
	 * platform or rock-form player it hits and reflects once when it reaches
	 * the water. While charging, it only records the front point.
	 *
	 * @returns {void}
	 */
	refresh() {
		const position = this.owner.body.position;

		Body.setPosition(this.body, { x: position.x, y: position.y });
		this.beamWidth = BASE_BEAM_WIDTH * this.owner.sizeScale;
		this.hitPlatform = undefined;
		this.interferenceNode = null;
		this.mergePoint = null;
		this.collisionOtherPoint = null;
		this.collisionLeader = false;
		this.combinedSegment = null;
		this.combinedStrength = 1;
		this.bouncePoints = [];

		const emitterDistance = this.emitterOffset * this.owner.sizeScale;
		let start = {
			x: position.x + this.aim.x * emitterDistance,
			y: position.y + this.aim.y * emitterDistance,
		};
		this.origin = start;

		if (this.isCharging) {
			this.segments = [];
			this.baseSegments = [];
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
			const reflected = bounce > 0;
			const rockHit = this.castRock(
				start,
				direction,
				remaining,
				this.beamWidth,
				reflected,
			);
			const stopsAtRock =
				rockHit && (!platformHit || rockHit.distance < platformHit.distance);
			const solidHit = stopsAtRock ? rockHit : platformHit;

			if (waterHit && (!solidHit || waterHit.distance < solidHit.distance)) {
				segments.push({
					start,
					end: waterHit.point,
					reflected,
				});
				remaining -= waterHit.distance;

				if (bounce === MAX_BOUNCES || remaining <= MIN_HIT_DISTANCE) {
					this.endDirection = direction;
					break;
				}

				const incoming = direction;
				direction = reflect(direction, waterHit.normal);
				// The reflected beam goes on with no length cap.
				remaining = REFLECTED_RANGE;
				this.bouncePoints.push({ point: waterHit.point, direction: incoming });
				start = Vector.add(
					waterHit.point,
					Vector.mult(direction, SURFACE_OFFSET),
				);
				this.endDirection = direction;
				continue;
			}

			segments.push({
				start,
				end:
					solidHit?.point ??
					Vector.add(start, Vector.mult(direction, remaining)),
				reflected,
				rockHit: stopsAtRock
					? { player: rockHit.player, direction }
					: undefined,
			});
			this.endDirection = direction;
			this.hitPlatform = stopsAtRock ? undefined : platformHit?.platform;
			break;
		}

		this.baseSegments = segments;
		this.segments = segments;
		this.applyBeamInteractions();
	}

	/**
	 * Finds where another firing beam first crosses this beam. A crossing at 90
	 * degrees or less merges both beams into one combined beam that continues
	 * between them. A crossing of more than 90 degrees makes both beams clash
	 * and stop at the crossing.
	 *
	 * @returns {void}
	 */
	applyBeamInteractions() {
		/** @type {Laser[]} */
		const otherLasers = [];

		for (const projectile of this.owner.arena?.projectiles ?? []) {
			if (
				projectile !== this &&
				projectile instanceof Laser &&
				!projectile.isCharging &&
				!projectile.shouldCleanUp &&
				!projectile.isDead &&
				projectile.baseSegments.length > 0
			) {
				otherLasers.push(projectile);
			}
		}

		/** @type {{ point: Point, distance: number, direction: Point, otherDirection: Point, reflected: boolean, other: Laser, merge: boolean } | null} */
		let nearest = null;

		for (const other of otherLasers) {
			const crossing = this.findCrossing(other);
			if (crossing && (!nearest || crossing.distance < nearest.distance)) {
				nearest = { ...crossing, other };
			}
		}

		if (!nearest) {
			return;
		}

		if (nearest.distance < pathLength(this.baseSegments) - MIN_HIT_DISTANCE) {
			this.hitPlatform = undefined;
		}

		// Clashing beams stop back from the crossing so their thick ends meet
		// edge to edge instead of sliding through each other.
		const pullback = nearest.merge
			? 0
			: clashPullback(
					this,
					nearest.other,
					nearest.direction,
					nearest.otherDirection,
				);
		const stopDistance = Math.max(0, nearest.distance - pullback);

		this.segments = clipSegments(this.baseSegments, stopDistance);
		const last = this.segments[this.segments.length - 1];
		if (last) {
			this.endDirection = segmentDirection(last);
		}

		this.collisionLeader = this.body.id < nearest.other.body.id;
		this.collisionOtherDirection = nearest.otherDirection;
		this.collisionOtherColour = playerBeamColour(nearest.other.owner);
		this.collisionOtherPoint = Vector.sub(
			nearest.point,
			Vector.mult(nearest.otherDirection, pullback),
		);

		if (!nearest.merge) {
			this.interferenceNode = last?.end ?? nearest.point;
			return;
		}

		const combinedDirection = Vector.normalise(
			Vector.add(nearest.direction, nearest.otherDirection),
		);
		this.mergePoint = last?.end ?? nearest.point;
		this.collisionOtherPoint = this.mergePoint;

		// Only the lower-id beam leads the combined beam, so it is drawn and
		// pushes objects once.
		if (this.body.id < nearest.other.body.id) {
			this.combinedStrength = 1 + COMBINE_WIDTH_BONUS;
			const rockHit = this.castRock(
				nearest.point,
				combinedDirection,
				COMBINED_RANGE,
				this.beamWidth * this.combinedStrength,
				nearest.reflected,
			);
			this.combinedSegment = {
				start: nearest.point,
				end:
					rockHit?.point ??
					Vector.add(
						nearest.point,
						Vector.mult(combinedDirection, COMBINED_RANGE),
					),
				reflected: nearest.reflected,
				rockHit: rockHit
					? { player: rockHit.player, direction: combinedDirection }
					: undefined,
			};
		}
	}

	/**
	 * Finds the first place another beam crosses this beam along its path.
	 *
	 * @param {Laser} other The other beam.
	 * @returns {{ point: Point, distance: number, direction: Point, otherDirection: Point, reflected: boolean, merge: boolean } | null} The crossing and how far along this beam it is, or null.
	 */
	findCrossing(other) {
		let travelled = 0;
		/** @type {{ point: Point, distance: number, direction: Point, otherDirection: Point, reflected: boolean, merge: boolean } | null} */
		let nearest = null;

		for (const segment of this.baseSegments) {
			const direction = segmentDirection(segment);
			const length = Math.hypot(
				segment.end.x - segment.start.x,
				segment.end.y - segment.start.y,
			);

			if (length === 0) {
				continue;
			}

			for (const otherSegment of other.baseSegments) {
				const crossing = segmentIntersection(
					segment.start,
					segment.end,
					otherSegment.start,
					otherSegment.end,
				);
				if (!crossing) {
					continue;
				}

				const distance = travelled + crossing.t * length;
				if (nearest && distance >= nearest.distance) {
					continue;
				}

				const otherDirection = segmentDirection(otherSegment);
				nearest = {
					point: crossing.point,
					distance,
					direction,
					otherDirection,
					reflected: Boolean(segment.reflected),
					merge: Vector.dot(direction, otherDirection) >= INTERFERENCE_DOT,
				};
			}

			travelled += length;
		}

		return nearest;
	}

	/**
	 * Eliminates vulnerable players whose bodies touch the beam. After the
	 * firing grace period, a water reflection can also kill the owner.
	 *
	 * @returns {void}
	 */
	killTouchedPlayers() {
		if (this.isCharging || this.segments.length === 0) {
			return;
		}

		const players = this.owner.arena?.players ?? [];

		for (const player of players) {
			if (player.isDead || player.isInvulnerable || player.shouldCleanUp) {
				continue;
			}

			const radius = player.body.circleRadius ?? 0;
			const touching =
				player === this.owner
					? this.ownerGraceFrames === 0 &&
						this.touchingReflection(player.body.position, radius)
					: this.touchingAny(player.body.position, radius);

			if (touching) {
				player.changeState(PlayerStateName.Death);
			}
		}
	}

	/**
	 * Whether a point touches the part of this beam after a water reflection.
	 *
	 * @param {Point} point Point to test.
	 * @param {number} targetRadius The target's own radius, in pixels.
	 * @returns {boolean} Whether the reflected beam touches the point.
	 */
	touchingReflection(point, targetRadius) {
		const radius = this.beamWidth / 2 + targetRadius;
		const hit = this.segments.some(
			/** Find a reflected segment that reaches the target. */ (segment) =>
				segment.reflected &&
				distanceToSegment(point, segment.start, segment.end) <= radius,
		);

		if (hit) {
			return true;
		}

		const combined = this.combinedSegment;
		if (!combined?.reflected) {
			return false;
		}

		const combinedRadius =
			(this.beamWidth * this.combinedStrength) / 2 + targetRadius;
		return (
			distanceToSegment(point, combined.start, combined.end) <= combinedRadius
		);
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
	 * Whether a point is within a beam path or its combined beam.
	 *
	 * @param {Point} point Point to test.
	 * @param {number} targetRadius The target's own radius, in pixels.
	 * @returns {boolean} Whether any beam touches the point.
	 */
	touchingAny(point, targetRadius) {
		if (this.touchingSegment(point, this.beamWidth / 2 + targetRadius)) {
			return true;
		}

		const combined = this.combinedSegment;
		if (!combined) {
			return false;
		}

		const radius = (this.beamWidth * this.combinedStrength) / 2 + targetRadius;
		return distanceToSegment(point, combined.start, combined.end) <= radius;
	}

	/**
	 * Finds how the beam pushes a point, checking its own path first and then
	 * its combined beam, which pushes harder.
	 *
	 * @param {Point} point Point to test.
	 * @param {number} targetRadius The target's own radius, in pixels.
	 * @returns {{ direction: Point, factor: number } | null} Push direction and strength, or null if nothing touches.
	 */
	pushFor(point, targetRadius) {
		const segment = this.touchingSegment(
			point,
			this.beamWidth / 2 + targetRadius,
		);
		if (segment) {
			return {
				direction: segmentDirection(segment),
				factor: this.beamWidth / BASE_BEAM_WIDTH,
			};
		}

		const combined = this.combinedSegment;
		if (combined) {
			const radius =
				(this.beamWidth * this.combinedStrength) / 2 + targetRadius;
			if (distanceToSegment(point, combined.start, combined.end) <= radius) {
				return {
					direction: segmentDirection(combined),
					factor: (this.beamWidth / BASE_BEAM_WIDTH) * this.combinedStrength,
				};
			}
		}

		return null;
	}

	/**
	 * Pushes every movable object the beam touches along the beam's direction.
	 * The force always goes through the body's centre of mass, so the angle
	 * where the beam meets the object does not change the push. Players killed
	 * by the beam are skipped. Rock-form players blocking a beam get a stronger
	 * push, and live grenades explode on contact.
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
		const pushed = new Set();

		if (this.hitPlatform && !this.hitPlatform.shouldCleanUp) {
			const segment = this.segments[this.segments.length - 1];
			const direction = segment ? segmentDirection(segment) : this.aim;

			if (direction.x !== 0 || direction.y !== 0) {
				this.pushObject(this.hitPlatform, direction, sizeFactor);
				pushed.add(this.hitPlatform);
			}
		}

		const last = this.segments[this.segments.length - 1];
		for (const segment of [last, this.combinedSegment]) {
			const hit = segment?.rockHit;
			if (
				!hit ||
				hit.player.isDead ||
				hit.player.shouldCleanUp ||
				pushed.has(hit.player)
			) {
				continue;
			}

			const strength =
				segment === this.combinedSegment ? this.combinedStrength : 1;
			this.pushObject(
				hit.player,
				hit.direction,
				sizeFactor * strength,
				ROCK_PUSH_ACCELERATION,
			);
			pushed.add(hit.player);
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

			const push = this.pushFor(
				player.body.position,
				player.body.circleRadius ?? 0,
			);

			if (push) {
				this.pushObject(player, push.direction, push.factor);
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

			if (projectile instanceof Grenade) {
				const { position, circleRadius } = projectile.body;
				if (this.touchingAny(position, circleRadius ?? 0)) {
					projectile.explode();
					pushed.add(projectile);
				}
				continue;
			}

			const push = this.pushFor(
				projectile.body.position,
				bodyRadius(projectile.body),
			);

			if (push) {
				this.pushObject(projectile, push.direction, push.factor);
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
	 * @param {number} [acceleration=LOOSE_PUSH_ACCELERATION] Acceleration for an untethered object.
	 * @returns {void}
	 */
	pushObject(
		object,
		direction,
		sizeFactor,
		acceleration = LOOSE_PUSH_ACCELERATION,
	) {
		const { body } = object;

		if (body.isStatic || body.mass <= 0) {
			return;
		}

		const anchored = object instanceof Platform && Boolean(object.anchor);
		const strength = anchored
			? PLATFORM_PUSH_FORCE * sizeFactor
			: body.mass * acceleration * sizeFactor;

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
	 * Finds the first rock-form player touching the beam's rounded end.
	 *
	 * @param {Point} start Where the ray starts.
	 * @param {Point} direction Unit direction of the ray.
	 * @param {number} maxDistance How far the ray can reach.
	 * @param {number} width The beam's width, in pixels.
	 * @param {boolean} [reflected=false] Whether the beam can hit its owner.
	 * @returns {{ player: Player, point: Point, distance: number } | null} The nearest rock hit.
	 */
	castRock(start, direction, maxDistance, width, reflected = false) {
		/** @type {{ player: Player, point: Point, distance: number } | null} */
		let closest = null;

		for (const player of this.owner.arena?.players ?? []) {
			if (
				(!reflected && player === this.owner) ||
				!player.isInvulnerable ||
				player.isDead ||
				player.shouldCleanUp
			) {
				continue;
			}

			const center = player.body.position;
			const radius = (player.body.circleRadius ?? 0) + width / 2;
			if (Math.hypot(start.x - center.x, start.y - center.y) <= radius) {
				return { player, point: start, distance: 0 };
			}

			const hit = rayCircle(start, direction, maxDistance, center, radius);
			if (hit && (!closest || hit.distance < closest.distance)) {
				closest = { player, point: hit.point, distance: hit.distance };
			}
		}

		return closest;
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
				this.beamColour,
			);
			return;
		}

		if (this.segments.length === 0) {
			return;
		}

		const segments = this.segments;

		this.strokeBeam(context, this.beamGlowColour, width + BEAM_GLOW_EXTRA);
		this.strokeBeam(context, this.beamColour, width);
		this.strokeBeam(context, CORE_COLOUR, width * CORE_RATIO);

		const combined = this.combinedSegment;
		if (combined) {
			const combinedWidth = width * this.combinedStrength;
			this.strokeBeam(
				context,
				COMBINED_GLOW_COLOUR,
				combinedWidth + BEAM_GLOW_EXTRA,
				[combined],
			);
			this.strokeBeam(context, COMBINED_BEAM_COLOUR, combinedWidth, [combined]);
			this.strokeBeam(context, CORE_COLOUR, combinedWidth * CORE_RATIO, [
				combined,
			]);
		}

		this.renderBurst(
			context,
			ImageName.LaserOrb,
			ORB_FRAMES,
			segments[0].start,
			this.aim,
			ORB_SIZE,
			width,
			this.beamColour,
		);
	}

	/**
	 * Draws the hit bursts on top of every beam: water bounces, clashes,
	 * merges, and the burst where the beam ends.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderOverlay(context) {
		if (this.isCharging || this.segments.length === 0) {
			return;
		}

		const pulse = 1 + Math.sin(this.elapsed * PULSE_SPEED) * PULSE_AMOUNT;
		const width = this.beamWidth * pulse;

		this.renderBounceFlare(context, width);

		// A beam stopped by another beam draws the same hit burst as a beam
		// that hits a platform: at its end, facing the way it was travelling.
		const stopPoint = this.interferenceNode ?? this.mergePoint;
		const stoppedByBeam = Boolean(stopPoint);
		const last = this.segments[this.segments.length - 1];
		const endsInAir =
			!stoppedByBeam &&
			!this.hitPlatform &&
			!last.rockHit &&
			this.bouncePoints.length > 0;

		if (stoppedByBeam && stopPoint && this.collisionLeader) {
			// Draw both hit bursts on the same animation frame, each facing the
			// way its own beam was travelling, like a platform hit.
			this.renderBurst(
				context,
				ImageName.LaserHit,
				HIT_FRAMES,
				stopPoint,
				this.endDirection,
				HIT_SIZE,
				width,
				this.beamColour,
			);
			this.renderBurst(
				context,
				ImageName.LaserHit,
				HIT_FRAMES,
				this.collisionOtherPoint ?? stopPoint,
				this.collisionOtherDirection,
				HIT_SIZE,
				width,
				this.collisionOtherColour,
			);
		} else if (!stoppedByBeam && !endsInAir) {
			this.renderBurst(
				context,
				ImageName.LaserHit,
				HIT_FRAMES,
				last.end,
				this.endDirection,
				HIT_SIZE,
				width,
				this.beamColour,
			);
		}

		const combined = this.combinedSegment;
		if (combined?.rockHit) {
			this.renderBurst(
				context,
				ImageName.LaserHit,
				HIT_FRAMES,
				combined.end,
				combined.rockHit.direction,
				HIT_SIZE,
				width * this.combinedStrength,
				COMBINED_BEAM_COLOUR,
			);
		}
	}

	/**
	 * Strokes the beam's whole path in one colour and width.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {string} colour Stroke colour.
	 * @param {number} lineWidth Stroke width in pixels.
	 * @param {readonly LaserSegment[]} [segments] The pieces to draw. Defaults to this beam's own path.
	 * @returns {void}
	 */
	strokeBeam(context, colour, lineWidth, segments = this.segments) {
		context.save();
		context.strokeStyle = colour;
		context.lineWidth = lineWidth;
		context.lineCap = "round";
		context.lineJoin = "round";
		context.beginPath();

		segments.forEach(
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
		for (const bounce of this.bouncePoints) {
			const { point } = bounce;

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
			context.fillStyle = this.beamGlowColour;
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

			this.renderBurst(
				context,
				ImageName.LaserHit,
				HIT_FRAMES,
				point,
				bounce.direction,
				HIT_SIZE,
				width,
				this.beamColour,
			);
		}
	}

	/**
	 * Draws an animated burst from a sheet, turned to follow a direction, with
	 * its inside filled white and a coloured rim.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {string} imageName An ImageName for the burst sheet.
	 * @param {readonly AnchoredFrame[]} frames Frames to animate through.
	 * @param {Point} point Where the burst is centred.
	 * @param {Point} direction Direction the burst points in.
	 * @param {number} size Burst size in pixels at normal beam width.
	 * @param {number} width Beam width in pixels.
	 * @param {string} [burstColour=BEAM_COLOUR] Colour of the outer burst.
	 * @returns {void}
	 */
	renderBurst(
		context,
		imageName,
		frames,
		point,
		direction,
		size,
		width,
		burstColour = BEAM_COLOUR,
	) {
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
		const burst = tintedFrame(image, frame, burstColour);

		context.save();
		context.translate(point.x, point.y);
		context.rotate(Math.atan2(direction.y, direction.x));
		context.drawImage(
			burst,
			(-frame.width * scale) / 2,
			(-frame.height * scale) / 2,
			frame.width * scale,
			frame.height * scale,
		);
		context.restore();
	}
}
