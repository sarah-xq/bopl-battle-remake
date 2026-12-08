import CirclePlatform from "@src/entities/platforms/CirclePlatform.js";
import RoundedRectanglePlatform from "@src/entities/platforms/RoundedRectanglePlatform.js";

/**
 * The platform class for each shape a map can use.
 *
 * @type {Readonly<Record<PlatformShapeName, new (game: GameServices, definition: MapPlatform) => Platform>>}
 */
const platformClasses = {
	circle: CirclePlatform,
	"rounded-rectangle": RoundedRectanglePlatform,
};

/**
 * Builds the right kind of platform for a map entry.
 *
 * @param {GameServices} game Browser and game services.
 * @param {MapPlatform} definition The platform, from the map data.
 * @returns {Platform} The new platform, already in the world.
 */
export const createPlatform = (game, definition) => {
	const platform = new platformClasses[definition.shape](game, definition);
	platform.anchorToMap();
	return platform;
};
