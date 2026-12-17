import Animation from "@lib/Animation.js";
import {
	ArenaView,
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	HORIZON_SCREEN_Y,
	WATER_LEVEL,
} from "@src/config/game.js";
import { scenerySheets } from "@src/config/sprites.js";
import { screenToArenaY } from "@src/services/camera.js";

const FOAM = scenerySheets.foam;
const SKY = scenerySheets.sky;

// The sea, from the horizon down to the bottom of the screen: pale where it
// meets the sky, a deeper blue up close. The water the players fall into is
// the near part of the same sea.
const SEA_COLOURS = [
	{ at: 0, colour: "#8fd4f6" },
	{ at: 0.35, colour: "#4fb3ee" },
	{ at: 1, colour: "#2b8fe0" },
];
// A soft glow along the horizon.
const HORIZON_GLOW = "rgba(255, 255, 255, 0.55)";
const HORIZON_GLOW_HEIGHT = 6;

// How strongly the clouds, and the platforms and players, show reflected in
// the sea.
const CLOUD_REFLECTION_ALPHA = 0.3;
const ARENA_REFLECTION_ALPHA = 0.4;
// Cloud reflections are squashed a little, as on water seen from the side.
const CLOUD_REFLECTION_SQUASH = 0.55;

// The water's surface rolls gently, so things sink into moving water.
const RIPPLE_HEIGHT = 1.5;
const RIPPLE_LENGTH = 70;
// Radians per second the ripples move along.
const RIPPLE_SPEED = 1.6;

// Flecks of foam drifting along the near water.
const FOAM_COUNT = 14;
const FOAM_SCALE = 1;
const FOAM_FRAME_INTERVAL = 0.14;
// Arena pixels per second the foam drifts to the right.
const FOAM_DRIFT = 12;

// The cloud banks sit on the horizon, as big as in Bopl, and sway slowly:
// how far, in screen pixels, and how long a sway takes, in seconds.
const CLOUD_SCALE = 0.27;
const CLOUD_SWAY = 14;
const CLOUD_SWAY_TIME = 40;

// The little cubes floating in the sky, in screen pixels: which piece of the
// sky sheet, where, and how big. They bob gently up and down.
const CUBES = [
	{ piece: SKY.cubes[0], x: 470, y: 60, scale: 0.14 },
	{ piece: SKY.cubes[1], x: 820, y: 150, scale: 0.1 },
	{ piece: SKY.cubes[2], x: 1110, y: 40, scale: 0.12 },
	{ piece: SKY.cubes[3], x: 260, y: 210, scale: 0.18 },
];
const CUBE_BOB = 5;
const CUBE_BOB_TIME = 6;

/**
 * The arena's scenery, as in Bopl: sky above the horizon with cloud banks
 * and floating cubes, and the sea below it, drawn in screen pixels behind
 * everything. Up close, the same sea is the water the players fall into,
 * drawn in arena pixels in front of everything, with the platforms and
 * players reflected in it.
 */
export default class Scenery {
	/** Seconds since the arena started, to move the water and clouds. */
	time = 0;

	/**
	 * @param {GameServices} game Browser and game services.
	 */
	constructor(game) {
		this.foamImage = game.images.get(FOAM.image)?.image;
		this.skyImage = game.images.get(SKY.image)?.image;

		// Spread the foam along the water at different depths, each partway
		// through its animation so they don't all pulse together.
		const width = ArenaView.right - ArenaView.left;
		const depth = ArenaView.bottom - WATER_LEVEL;
		this.foam = Array.from(
			{ length: FOAM_COUNT },
			/** Create one drifting water fleck. */ (_, index) => {
				const animation = new Animation(
					FOAM.frames.map(
						/** Generate the fleck animation frame indices. */ (_, frame) =>
							frame,
					),
					FOAM_FRAME_INTERVAL,
				);
				animation.setCurrentFrame((index * 3) % FOAM.frames.length);

				return {
					x: ArenaView.left + ((index + 0.5) / FOAM_COUNT) * width,
					y: WATER_LEVEL + depth * (0.2 + ((index * 7) % 4) * 0.2),
					animation,
				};
			},
		);
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.time += dt;

		const span =
			ArenaView.right - ArenaView.left + FOAM.frames[0].width * FOAM_SCALE;
		this.foam.forEach(
			/** Advance one fleck's movement and animation. */ (fleck) => {
				fleck.animation.update(dt);
				fleck.x =
					ArenaView.left +
					((fleck.x - ArenaView.left + FOAM_DRIFT * dt) % span);
			},
		);
	}

	/**
	 * Draws the sky, the far sea and the clouds, in screen pixels.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {Graphic | undefined} sky The map's sky picture.
	 * @returns {void}
	 */
	renderBackdrop(context, sky) {
		// The sky fills the screen above the horizon, its pale lower edge
		// meeting the sea.
		if (sky) {
			const scale = Math.max(
				CANVAS_WIDTH / sky.width,
				HORIZON_SCREEN_Y / sky.height,
			);
			const width = sky.width * scale;
			const height = sky.height * scale;
			sky.render(
				context,
				(CANVAS_WIDTH - width) / 2,
				HORIZON_SCREEN_Y - height,
				width,
				height,
			);
		}

		// The sea, all the way down: the near water is drawn on top of it
		// later in the same colours, so the two meet without a seam.
		context.fillStyle = createSeaGradient(
			context,
			HORIZON_SCREEN_Y,
			CANVAS_HEIGHT,
		);
		context.fillRect(
			0,
			HORIZON_SCREEN_Y,
			CANVAS_WIDTH,
			CANVAS_HEIGHT - HORIZON_SCREEN_Y,
		);

		if (this.skyImage?.naturalWidth) {
			this.renderClouds(context, true);
			this.renderCubes(context);
			this.renderClouds(context, false);
		}

		const glow = context.createLinearGradient(
			0,
			HORIZON_SCREEN_Y - HORIZON_GLOW_HEIGHT,
			0,
			HORIZON_SCREEN_Y + HORIZON_GLOW_HEIGHT,
		);
		glow.addColorStop(0, "rgba(255, 255, 255, 0)");
		glow.addColorStop(0.5, HORIZON_GLOW);
		glow.addColorStop(1, "rgba(255, 255, 255, 0)");
		context.fillStyle = glow;
		context.fillRect(
			0,
			HORIZON_SCREEN_Y - HORIZON_GLOW_HEIGHT,
			CANVAS_WIDTH,
			HORIZON_GLOW_HEIGHT * 2,
		);
	}

	/**
	 * Draws the two cloud banks sitting on the horizon, one on each side, or
	 * their reflections in the sea below it.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {boolean} reflected Whether to draw the reflections.
	 * @returns {void}
	 */
	renderClouds(context, reflected) {
		const sway =
			Math.sin((this.time / CLOUD_SWAY_TIME) * Math.PI * 2) * CLOUD_SWAY;
		const [left, right] = SKY.clouds;
		const rightWidth = right.width * CLOUD_SCALE;

		context.save();
		if (reflected) {
			context.globalAlpha *= CLOUD_REFLECTION_ALPHA;
			context.translate(0, HORIZON_SCREEN_Y);
			context.scale(1, -CLOUD_REFLECTION_SQUASH);
			context.translate(0, -HORIZON_SCREEN_Y);
		}
		this.renderCloud(context, left, -120 + sway);
		this.renderCloud(context, right, CANVAS_WIDTH - rightWidth + 90 - sway);
		context.restore();
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {AnchoredFrame} frame The cloud bank to draw.
	 * @param {number} x Its left edge, in screen pixels.
	 * @returns {void}
	 */
	renderCloud(context, frame, x) {
		if (!this.skyImage) {
			return;
		}

		const height = frame.height * CLOUD_SCALE;

		context.drawImage(
			this.skyImage,
			frame.x,
			frame.y,
			frame.width,
			frame.height,
			x,
			HORIZON_SCREEN_Y - height,
			frame.width * CLOUD_SCALE,
			height,
		);
	}

	/**
	 * Draws the little cubes floating in the sky.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderCubes(context) {
		const image = this.skyImage;

		if (!image) {
			return;
		}

		CUBES.forEach(
			/** Draw one bobbing cube from the scenery sheet. */ (
				{ piece, x, y, scale },
				index,
			) => {
				const bob =
					Math.sin((this.time / CUBE_BOB_TIME) * Math.PI * 2 + index * 1.7) *
					CUBE_BOB;

				context.drawImage(
					image,
					piece.x,
					piece.y,
					piece.width,
					piece.height,
					x,
					y + bob,
					piece.width * scale,
					piece.height * scale,
				);
			},
		);
	}

	/**
	 * Draws the near water over everything below its surface, in arena
	 * pixels, so whatever falls in sinks out of sight, with the arena
	 * reflected in it.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context, already in arena pixels.
	 * @param {() => void} renderArena Draws the platforms and players, for the reflection.
	 * @returns {void}
	 */
	renderWater(context, renderArena) {
		const { left, right, bottom } = ArenaView;
		const phase = this.time * RIPPLE_SPEED;
		/** @param {number} x Distance along the water. */
		const surfaceAt = (x) =>
			WATER_LEVEL +
			Math.sin((x / RIPPLE_LENGTH) * Math.PI * 2 + phase) * RIPPLE_HEIGHT;
		/** Trace the water surface used to clip its layers. */
		const traceSurface = () => {
			for (let x = left; x <= right + 8; x += 8) {
				context.lineTo(x, surfaceAt(x));
			}
		};

		context.save();

		// The water, in the same colours as the far sea behind it.
		context.beginPath();
		context.moveTo(left, bottom);
		traceSurface();
		context.lineTo(right + 8, bottom);
		context.closePath();
		context.fillStyle = createSeaGradient(
			context,
			screenToArenaY(HORIZON_SCREEN_Y),
			bottom,
		);
		context.fill();

		// The platforms and players, upside down in the water.
		context.save();
		context.clip();
		context.globalAlpha *= ARENA_REFLECTION_ALPHA;
		context.translate(0, WATER_LEVEL * 2);
		context.scale(1, -1);
		renderArena();
		context.restore();

		this.renderFoam(context);
		context.restore();
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderFoam(context) {
		const image = this.foamImage;

		if (!image?.naturalWidth) {
			return;
		}

		this.foam.forEach(
			/** Draw one animated fleck at its current position. */ ({
				x,
				y,
				animation,
			}) => {
				const frame = FOAM.frames[animation.getCurrentFrame()];
				const width = frame.width * FOAM_SCALE;
				const height = frame.height * FOAM_SCALE;

				context.drawImage(
					image,
					frame.x,
					frame.y,
					frame.width,
					frame.height,
					x - width,
					y - height / 2,
					width,
					height,
				);
			},
		);
	}
}

/**
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {number} top Where the horizon is, in the context's pixels.
 * @param {number} bottom Where the bottom of the screen is, in the context's pixels.
 * @returns {CanvasGradient} The sea's colours between the two.
 */
function createSeaGradient(context, top, bottom) {
	const gradient = context.createLinearGradient(0, top, 0, bottom);
	SEA_COLOURS.forEach(
		/** Draw one coloured spot in the water. */ ({ at, colour }) => {
			gradient.addColorStop(at, colour);
		},
	);
	return gradient;
}
