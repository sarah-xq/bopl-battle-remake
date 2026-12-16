import { getRandomNumber, getRandomPositiveNumber } from "@lib/Random.js";
import { ImageName } from "@src/enums.js";

// The death splatter: bgEffect2.png. The art is 30 pixels per unit, so
// reading it at 45 draws it at two thirds of Bopl's own size next to the
// player. Higher is smaller.
const SPLATTER_PIXELS_PER_UNIT = 45;
// How opaque the splatter is, so the platform shows through a little.
const SPLATTER_ALPHA = 0.75;

// The walking trail: a blob every TRAIL_SPACING pixels walked, its size a
// multiple of the player's radius, give or take a little.
const TRAIL_SPACING = 6;
const TRAIL_RADIUS = 0.75;
const TRAIL_JITTER = 0.15;

/**
 * Presses the death splatter onto every platform it overlaps, like a mould:
 * the image is centred where the player died, at a random turn, and each
 * platform it covers keeps the part on it. The part over the air is dropped.
 *
 * @param {Player} player The player who just died, with the death sheet loaded.
 * @returns {void}
 */
export const splatterPaint = (player) => {
	const splatter = player.game.images.get(ImageName.DeathBackground);

	if (!splatter) {
		return;
	}

	// renderScale times pixels per unit is how many screen pixels a unit is.
	const scale =
		(player.renderScale * (player.pixelsPerUnit ?? 0)) /
		SPLATTER_PIXELS_PER_UNIT;
	const width = splatter.width * scale;
	const height = splatter.height * scale;
	const angle = getRandomPositiveNumber(0, Math.PI * 2);
	const centre = { ...player.body.position };
	// Covers the image at any turn.
	const reach = Math.hypot(width, height) / 2;

	(player.arena?.platforms ?? []).forEach((platform) => {
		const { min, max } = platform.body.bounds;
		const overlaps =
			centre.x + reach >= min.x &&
			centre.x - reach <= max.x &&
			centre.y + reach >= min.y &&
			centre.y - reach <= max.y;

		if (overlaps) {
			platform.stampPaint(
				ImageName.DeathBackground,
				centre,
				width,
				height,
				angle,
				SPLATTER_ALPHA,
				player.slot.colour,
			);
		}
	});
};

/**
 * Leaves a trail of slime under a walking player, a blob every few pixels.
 * The blob is centred on the surface, so the half inside the platform shows
 * as a stripe along its edge.
 *
 * @param {Player} player A player walking on a platform.
 * @param {Point} contact Where the player touches the surface.
 * @returns {void}
 */
export const paintTrail = (player, contact) => {
	const last = player.lastTrailPoint;

	if (
		last &&
		Math.hypot(contact.x - last.x, contact.y - last.y) < TRAIL_SPACING
	) {
		return;
	}

	const size = (player.body.circleRadius ?? 0) * TRAIL_RADIUS;
	player.boundPlatform?.addPaint(
		contact,
		// getRandomNumber picks the sign itself: up to TRAIL_JITTER either way.
		size * (1 + getRandomNumber(0, TRAIL_JITTER)),
		player.slot.colour,
	);
	player.lastTrailPoint = { x: contact.x, y: contact.y };
};
