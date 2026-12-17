import { getRandomPositiveNumber } from "@lib/Random.js";
import { ImageName } from "@src/enums.js";

// The death splatter: bgEffect2.png. The art is 30 pixels per unit, so
// reading it at 45 draws it at two thirds of Bopl's own size next to the
// player. Higher is smaller.
const SPLATTER_PIXELS_PER_UNIT = 45;
// How opaque the splatter is, so the platform shows through a little.
const SPLATTER_ALPHA = 0.75;

// The walking trail colours in the platform's gel layer (Platform.revealGel)
// round the player's feet, every TRAIL_SPACING pixels walked, out to
// TRAIL_REACH times the player's radius either side.
const TRAIL_SPACING = 4;
const TRAIL_REACH = 1.1;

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

	(player.arena?.platforms ?? []).forEach(
		/** Apply the splatter to one overlapping platform. */ (platform) => {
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
		},
	);
};

/**
 * Leaves a trail of slime under a walking player by colouring in the gel
 * layer already laid along the platform's edge. Walking the same stretch
 * twice adds nothing; someone else walking it repaints it in their colour.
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

	player.boundPlatform?.revealGel(
		contact,
		(player.body.circleRadius ?? 0) * TRAIL_REACH,
		player.slot.colour,
	);
	player.lastTrailPoint = { x: contact.x, y: contact.y };
};
