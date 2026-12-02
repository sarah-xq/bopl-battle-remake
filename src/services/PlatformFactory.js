import CirclePlatform from "@src/entities/platforms/CirclePlatform.js";
import RectanglePlatform from "@src/entities/platforms/RectanglePlatform.js";
import RoundedSquarePlatform from "@src/entities/platforms/RoundedSquarePlatform.js";
import SquarePlatform from "@src/entities/platforms/SquarePlatform.js";

/**
 * The platform class for each shape a map can use.
 *
 * @type {Readonly<Record<PlatformShapeName, new (game: GameServices, definition: MapPlatform) => Platform>>}
 */
const platformClasses = {
	circle: CirclePlatform,
	square: SquarePlatform,
	rectangle: RectanglePlatform,
	"rounded-square": RoundedSquarePlatform,
};

/**
 * Builds the right kind of platform for a map entry.
 *
 * @param {GameServices} game Browser and game services.
 * @param {MapPlatform} definition The platform, from the map data.
 * @returns {Platform} The new platform, already in the world.
 */
export const createPlatform = (game, definition) =>
	new platformClasses[definition.shape](game, definition);
