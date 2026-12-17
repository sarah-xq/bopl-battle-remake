import Animation from "@lib/Animation.js";
import {
	ArenaView,
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	HORIZON_SCREEN_Y,
	WATER_LEVEL,
} from "@src/config/game.js";
import { scenerySheets } from "@src/config/sprites.js";
import { ImageName, MapType } from "@src/enums.js";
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
// The ice maps' cold sea, darkening towards the bottom of the screen.
const ICE_SEA_COLOURS = [
	{ at: 0, colour: "#1d5a86" },
	{ at: 0.3, colour: "#113f66" },
	{ at: 0.72, colour: "#0a2948" },
	{ at: 1, colour: "#051a30" },
];
// The ice maps' dark sky, from midnight blue at the top to teal at the horizon.
const ICE_SKY_COLOURS = [
	{ at: 0, colour: "#020812" },
	{ at: 0.55, colour: "#061829" },
	{ at: 1, colour: "#0b2c42" },
];
// A soft glow along the horizon.
const HORIZON_GLOW = "rgba(255, 255, 255, 0.55)";
const ICE_HORIZON_GLOW = "rgba(140, 225, 255, 0.18)";
const HORIZON_GLOW_HEIGHT = 6;

// Iceberg clusters cut from the two rows of IceBergs.png and arranged like the
// reference ice background: tall cliffs at the sides, smaller clusters near
// the middle, and open sky for the aurora between them. `frame` is in image
// pixels; `x` and `height` place the cluster in screen pixels; `bottom` is
// how far its base sits below the horizon; `flipped` mirrors it sideways.
const ICEBERG_CLUSTERS = [
	{
		frame: { x: 387, y: 1590, width: 945, height: 400 },
		x: 268,
		height: 150,
		bottom: 6,
		flipped: false,
		alpha: 0.74,
	},
	{
		frame: { x: 2285, y: 1445, width: 1080, height: 548 },
		x: 700,
		height: 140,
		bottom: 6,
		flipped: false,
		alpha: 0.7,
	},
	{
		frame: { x: 3260, y: 1740, width: 615, height: 250 },
		x: 920,
		height: 82,
		bottom: 5,
		flipped: false,
		alpha: 0.66,
	},
	{
		frame: { x: 18, y: 12, width: 905, height: 1082 },
		x: -14,
		height: 285,
		bottom: 8,
		flipped: false,
		alpha: 0.84,
	},
	{
		frame: { x: 18, y: 12, width: 905, height: 1082 },
		x: 1062,
		height: 260,
		bottom: 8,
		flipped: true,
		alpha: 0.86,
	},
];
const ICE_REFLECTION_ALPHA = 0.8;
const ICE_REFLECTION_SQUASH = 0.95;
const ICE_REFLECTION_FADE = 0.35;
const ICE_REFLECTION_SLICES = 22;
const ICE_REFLECTION_RIPPLE = 7;
const ICE_REFLECTION_RIPPLE_BASE = 1.2;
const ICE_REFLECTION_RIPPLE_FREQUENCY = 0.11;
const ICE_REFLECTION_RIPPLE_SPEED = 1.8;

// The aurora from AuroraMask.png. Its brightness becomes alpha for a green
// aurora ribbon, built once on a small canvas and placed in the upper middle
// of the sky; the ribbon sways slowly with screen blending.
const AURORA_CANVAS_WIDTH = 512;
const AURORA_CANVAS_HEIGHT = 144;
const AURORA_RIBBON_WIDTH = 680;
const AURORA_RIBBON_HEIGHT = 190;
const AURORA_CENTRE_X = CANVAS_WIDTH / 2 - 70;
const AURORA_TOP = 76;
const AURORA_ALPHA = 0.56;
const AURORA_SWAY = 18;
const AURORA_SWAY_TIME = 26;
// The part of AuroraMask.png used for the ribbon, as fractions of the mask.
const AURORA_SOURCE = { x: 0.06, y: 0.04, width: 0.54, height: 0.48 };
const AURORA_COLOUR_STOPS = [
	{ at: 0, rgb: [64, 232, 148] },
	{ at: 0.5, rgb: [62, 252, 166] },
	{ at: 1, rgb: [56, 216, 186] },
];

// Stars scattered across the ice sky. Their positions and twinkle phases are
// fixed so they do not jump around from frame to frame.
const STAR_COUNT = 64;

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

	/** @type {MapTypeName} */
	type;

	icebergsImage;
	auroraImage;

	/** @type {HTMLCanvasElement | undefined} */
	auroraCanvas;

	/** @type {{ x: number, y: number, radius: number, phase: number }[]} */
	stars = [];

	/** @type {readonly { at: number, colour: string }[]} */
	seaColours = SEA_COLOURS;

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapTypeName} [type=MapType.Grass] The map's visual type.
	 */
	constructor(game, type = MapType.Grass) {
		this.type = type;
		this.foamImage = game.images.get(FOAM.image)?.image;
		this.skyImage = game.images.get(SKY.image)?.image;
		this.icebergsImage = game.images.get(ImageName.Icebergs)?.image;
		this.auroraImage = game.images.get(ImageName.AuroraMask)?.image;

		if (type === MapType.Ice) {
			this.seaColours = ICE_SEA_COLOURS;
			this.stars = createStars();
		}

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
		if (this.type === MapType.Ice) {
			this.renderIceBackdrop(context);
			return;
		}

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

		this.renderHorizonGlow(context, HORIZON_GLOW);
	}

	/**
	 * Draws the ice map's dark gradient sky, stars, aurora, icebergs and cold
	 * sea, all in screen pixels.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderIceBackdrop(context) {
		const sky = context.createLinearGradient(0, 0, 0, HORIZON_SCREEN_Y);
		ICE_SKY_COLOURS.forEach(({ at, colour }) => {
			sky.addColorStop(at, colour);
		});
		context.fillStyle = sky;
		context.fillRect(0, 0, CANVAS_WIDTH, HORIZON_SCREEN_Y);

		this.renderStars(context);
		this.renderAurora(context);

		// Icebergs stand on the horizon, then the sea is drawn over their feet.
		this.drawIcebergClusters(context);
		context.fillStyle = createSeaGradient(
			context,
			HORIZON_SCREEN_Y,
			CANVAS_HEIGHT,
			ICE_SEA_COLOURS,
		);
		context.fillRect(
			0,
			HORIZON_SCREEN_Y,
			CANVAS_WIDTH,
			CANVAS_HEIGHT - HORIZON_SCREEN_Y,
		);
		this.renderIcebergReflection(context);
		this.renderHorizonGlow(context, ICE_HORIZON_GLOW);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderStars(context) {
		if (this.stars.length === 0) {
			return;
		}

		context.save();
		context.fillStyle = "#dff3ff";

		this.stars.forEach(({ x, y, radius, phase }) => {
			const twinkle = 0.5 + Math.sin(this.time * 0.9 + phase) * 0.5;
			context.globalAlpha = 0.3 + twinkle * 0.55;
			context.beginPath();
			context.arc(x, y, radius, 0, Math.PI * 2);
			context.fill();
		});

		context.restore();
	}

	/**
	 * Draws the aurora ribbon over the ice sky, using AuroraMask.png as the
	 * ribbon's shape and a green-to-blue gradient for its colour. If the mask
	 * cannot be read, as when the page is opened straight from a file, the
	 * original mask is screen-blended instead.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderAurora(context) {
		const image = this.auroraImage;

		if (!image?.naturalWidth) {
			return;
		}

		const time = this.time / AURORA_SWAY_TIME;
		const sway = Math.sin(time * Math.PI * 2) * AURORA_SWAY;
		const pulse = 0.92 + Math.sin(this.time * 0.35) * 0.08;
		const ribbon = this.getAuroraCanvas() ?? image;
		const x = AURORA_CENTRE_X - AURORA_RIBBON_WIDTH / 2 + sway;

		context.save();
		context.beginPath();
		context.rect(0, 0, CANVAS_WIDTH, HORIZON_SCREEN_Y);
		context.clip();
		context.globalCompositeOperation = "screen";
		context.globalAlpha = AURORA_ALPHA * pulse;
		context.drawImage(
			ribbon,
			x,
			AURORA_TOP,
			AURORA_RIBBON_WIDTH,
			AURORA_RIBBON_HEIGHT,
		);
		context.restore();
	}

	/**
	 * Builds the green aurora ribbon from AuroraMask.png: the mask's brightness
	 * becomes alpha, soft edges and fine vertical rays shape the ribbon, and
	 * the mask is cut to the curved band in its upper part. Built once and
	 * cached.
	 *
	 * @returns {HTMLCanvasElement | undefined} The ribbon, or undefined if the browser blocks reading the mask.
	 */
	getAuroraCanvas() {
		if (this.auroraCanvas) {
			return this.auroraCanvas;
		}

		const image = this.auroraImage;

		if (!image?.naturalWidth) {
			return undefined;
		}

		const canvas = document.createElement("canvas");
		canvas.width = AURORA_CANVAS_WIDTH;
		canvas.height = AURORA_CANVAS_HEIGHT;
		const context = canvas.getContext("2d");

		if (!context) {
			return undefined;
		}

		try {
			context.drawImage(image, 0, 0, canvas.width, canvas.height);
			const source = context.getImageData(0, 0, canvas.width, canvas.height);
			const ribbon = context.createImageData(canvas.width, canvas.height);
			const src = source.data;
			const dst = ribbon.data;

			for (let y = 0; y < canvas.height; y += 1) {
				const v = y / (canvas.height - 1);
				const edgeV = smoothstep(0, 0.45, v) * (1 - smoothstep(0.8, 1, v));
				const sy = Math.floor(
					(AURORA_SOURCE.y + AURORA_SOURCE.height * v) * (canvas.height - 1),
				);

				for (let x = 0; x < canvas.width; x += 1) {
					const u = x / (canvas.width - 1);
					const sx = Math.floor(
						(AURORA_SOURCE.x + AURORA_SOURCE.width * u) * (canvas.width - 1),
					);
					const sourceIndex = (sy * canvas.width + sx) * 4;
					const brightness =
						Math.max(
							src[sourceIndex],
							src[sourceIndex + 1],
							src[sourceIndex + 2],
						) / 255;
					const edgeU = smoothstep(0, 0.16, u) * (1 - smoothstep(0.84, 1, u));
					const ray =
						0.88 +
						0.12 *
							Math.sin(u * 120 + Math.sin(u * 37) * 2.4) *
							(0.6 + 0.4 * Math.sin(u * 53 + 1.7));
					const alpha = brightness ** 1.3 * edgeU * edgeV * ray;

					if (alpha <= 0.002) {
						continue;
					}

					const colour = auroraColour(u);
					const index = (y * canvas.width + x) * 4;
					dst[index] = colour[0];
					dst[index + 1] = colour[1];
					dst[index + 2] = colour[2];
					dst[index + 3] = Math.round(clamp01(alpha) * 255);
				}
			}

			context.putImageData(ribbon, 0, 0);
			this.auroraCanvas = canvas;
			return canvas;
		} catch {
			return undefined;
		}
	}

	/**
	 * Draws the iceberg clusters standing on the horizon.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	drawIcebergClusters(context) {
		const image = this.icebergsImage;

		if (!image?.naturalWidth) {
			return;
		}

		for (const cluster of ICEBERG_CLUSTERS) {
			const { frame, x, height, bottom, flipped, alpha } = cluster;
			const width = (height * frame.width) / frame.height;
			const top = HORIZON_SCREEN_Y - height + bottom;

			context.save();
			context.globalAlpha *= alpha;
			context.translate(x + width / 2, 0);
			if (flipped) {
				context.scale(-1, 1);
			}
			context.drawImage(
				image,
				frame.x,
				frame.y,
				frame.width,
				frame.height,
				-width / 2,
				top,
				width,
				height,
			);
			context.restore();
		}
	}

	/**
	 * Draws rippling reflections of the iceberg clusters below the horizon,
	 * broken into thin horizontal slices so each slice shifts a little with
	 * the water.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderIcebergReflection(context) {
		const image = this.icebergsImage;

		if (!image?.naturalWidth) {
			return;
		}

		context.save();
		context.beginPath();
		context.rect(
			0,
			HORIZON_SCREEN_Y,
			CANVAS_WIDTH,
			CANVAS_HEIGHT - HORIZON_SCREEN_Y,
		);
		context.clip();

		for (const cluster of ICEBERG_CLUSTERS) {
			const { frame, x, height, bottom, flipped, alpha } = cluster;
			const width = (height * frame.width) / frame.height;
			const reflectedHeight = height * ICE_REFLECTION_SQUASH;
			const top = HORIZON_SCREEN_Y - bottom;

			for (let slice = 0; slice < ICE_REFLECTION_SLICES; slice += 1) {
				const v0 = slice / ICE_REFLECTION_SLICES;
				const v1 = (slice + 1) / ICE_REFLECTION_SLICES;
				const destY = top + (1 - v1) * reflectedHeight;
				const destHeight = (v1 - v0) * reflectedHeight + 1;
				const depth = 1 - (v0 + v1) / 2;
				const ripple =
					Math.sin(
						(destY + height) * ICE_REFLECTION_RIPPLE_FREQUENCY +
							this.time * ICE_REFLECTION_RIPPLE_SPEED +
							x * 0.01,
					) *
					(ICE_REFLECTION_RIPPLE_BASE + depth * ICE_REFLECTION_RIPPLE);

				context.save();
				context.globalAlpha =
					alpha * ICE_REFLECTION_ALPHA * (1 - depth * ICE_REFLECTION_FADE);
				context.translate(x + width / 2 + ripple, 0);
				if (flipped) {
					context.scale(-1, 1);
				}
				context.drawImage(
					image,
					frame.x,
					frame.y + v0 * frame.height,
					frame.width,
					(v1 - v0) * frame.height + 1,
					-width / 2,
					destY,
					width,
					destHeight,
				);
				context.restore();
			}
		}

		context.restore();
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {string} colour The glow's colour.
	 * @returns {void}
	 */
	renderHorizonGlow(context, colour) {
		const glow = context.createLinearGradient(
			0,
			HORIZON_SCREEN_Y - HORIZON_GLOW_HEIGHT,
			0,
			HORIZON_SCREEN_Y + HORIZON_GLOW_HEIGHT,
		);
		glow.addColorStop(0, "rgba(255, 255, 255, 0)");
		glow.addColorStop(0.5, colour);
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
			this.seaColours,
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
 * @param {readonly { at: number, colour: string }[]} [colours=SEA_COLOURS] Colour stops from top to bottom.
 * @returns {CanvasGradient} The sea's colours between the two.
 */
function createSeaGradient(context, top, bottom, colours = SEA_COLOURS) {
	const gradient = context.createLinearGradient(0, top, 0, bottom);
	colours.forEach(
		/** Draw one coloured spot in the water. */ ({ at, colour }) => {
			gradient.addColorStop(at, colour);
		},
	);
	return gradient;
}

/**
 * @param {number} value A number to hold between 0 and 1.
 * @returns {number} The clamped value.
 */
function clamp01(value) {
	return Math.min(1, Math.max(0, value));
}

/**
 * @param {number} t Position along the aurora ribbon, from 0 to 1.
 * @returns {number[]} Red, green and blue values along the ribbon.
 */
function auroraColour(t) {
	for (let index = 1; index < AURORA_COLOUR_STOPS.length; index += 1) {
		const next = AURORA_COLOUR_STOPS[index];
		const previous = AURORA_COLOUR_STOPS[index - 1];

		if (t <= next.at) {
			const local = (t - previous.at) / (next.at - previous.at);
			return [
				Math.round(previous.rgb[0] + (next.rgb[0] - previous.rgb[0]) * local),
				Math.round(previous.rgb[1] + (next.rgb[1] - previous.rgb[1]) * local),
				Math.round(previous.rgb[2] + (next.rgb[2] - previous.rgb[2]) * local),
			];
		}
	}

	return AURORA_COLOUR_STOPS[AURORA_COLOUR_STOPS.length - 1].rgb;
}

/**
 * @param {number} edge0 Start of the fade, from 0 to 1.
 * @param {number} edge1 End of the fade, from 0 to 1.
 * @param {number} value The value to fade.
 * @returns {number} 0 before edge0, 1 after edge1, smooth between.
 */
function smoothstep(edge0, edge1, value) {
	const t = clamp01((value - edge0) / (edge1 - edge0));
	return t * t * (3 - 2 * t);
}

/**
 * @returns {{ x: number, y: number, radius: number, phase: number }[]} Fixed star positions for the ice sky.
 */
function createStars() {
	let seed = 1234567;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};

	return Array.from({ length: STAR_COUNT }, () => ({
		x: random() * CANVAS_WIDTH,
		y: random() * HORIZON_SCREEN_Y * 0.82,
		radius: 0.5 + random() * 1.1,
		phase: random() * Math.PI * 2,
	}));
}
