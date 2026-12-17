import Animation from "@lib/Animation.js";
import { abilitySheets, projectileSheets } from "@src/config/sprites.js";
import Grenade, {
	FUSE_TIME,
	GRENADE_ART_UNITS,
	GRENADE_RADIUS,
} from "@src/entities/projectiles/Grenade.js";
import { SoundName } from "@src/enums.js";
import { loadSprites } from "@src/frames.js";
import ThrowState from "./ThrowState.js";

const SHEET_GRENADE = projectileSheets.grenade;
const FRAME_INTERVAL = 0.08;
// How long the wind-up plays before holding on its last frame.
const WIND_UP_TIME = 0.16;
// How fast the grenade leaves the hand, in pixels per physics step: a tap
// throws it at the least, and holding builds up to the most.
const MIN_THROW_SPEED = 5;
const MAX_THROW_SPEED = 13;
// Seconds of holding to reach the most speed.
const CHARGE_TIME = 0.9;

// The aim dash: a little orange pin lying along the throw, starting just in
// front of the player, pointed at that end and round at the far end. It grows with the charge, from the least
// length to the most, and stops growing once the throw is at full speed.
const DASH_MIN_LENGTH = 16;
const DASH_MAX_LENGTH = 64;
const DASH_RADIUS = 4.5;
// Pixels between the player's edge and the dash's point.
const DASH_GAP = 4;
const DASH_COLOUR = { r: 255, g: 140, b: 30 };
const DASH_EDGE_COLOUR = { r: 150, g: 60, b: 0 };

// Draws the held grenade at the size the thrown one will be, so it doesn't
// change size when the real one spawns. Same sum as GameObject.renderScale.
const HELD_SCALE =
	(GRENADE_RADIUS * 2) / (GRENADE_ART_UNITS * SHEET_GRENADE.pixelsPerUnit);

/**
 * The throw animations, and where the grenade sits in each frame until it's
 * thrown. Hand points are pixels from the frame's top-left corner, measured
 * off the art: the grenade's centre goes on the little arm. The throw art has
 * no grenade of its own.
 *
 * Both sheets are drawn throwing to the left: the face looks left and the
 * grenade is held behind, on the right. Every other sheet faces right, so
 * these are drawn mirrored from the player's facing (see isArtMirrored()).
 *
 * @type {Record<"ground" | "air", { sheet: SpriteSheet, launchFrame: number, hands: Point[] }>}
 */
const THROWS = {
	ground: {
		sheet: abilitySheets.grenadeThrowGround,
		// Frame 4 is both arms flying up: the grenade has left the hand.
		launchFrame: 4,
		hands: [
			{ x: 176, y: 104 },
			{ x: 186, y: 78 },
			{ x: 188, y: 66 },
			{ x: 186, y: 80 },
		],
	},
	air: {
		sheet: abilitySheets.grenadeThrowAir,
		// Frame 3 is the spin, seen from behind: the grenade has left the hand.
		launchFrame: 3,
		hands: [
			{ x: 146, y: 14 },
			{ x: 176, y: 28 },
			{ x: 196, y: 44 },
		],
	},
};

/**
 * Winds up, holds the grenade while the button is held, and throws it on
 * release. The grenade is only drawn in the hand until it's thrown; the real
 * Grenade spawns at the hand when it leaves.
 */
export default class PlayerGrenadeState extends ThrowState {
	/** @type {typeof THROWS.ground | undefined} */
	throwArt;

	hasLaunched = false;

	/** How long the throw has been held, from 0 to 1 (full speed). */
	charge = 0;

	/** Seconds left on the fuse, burning from the moment the hold starts. */
	fuse = FUSE_TIME;

	/** @type {GameSprite | undefined} */
	heldSprite;

	/**
	 * Picks the ground or air throw and plays its wind-up.
	 *
	 * @param {Pick<ThrowProps, "abilitySlot">} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.hasLaunched = false;
		this.charge = 0;
		this.fuse = FUSE_TIME;

		this.heldSprite ??= loadSprites(
			this.game.images.get(SHEET_GRENADE.image),
			SHEET_GRENADE.frames,
		)[0];

		this.throwArt = this.player.isOnGround ? THROWS.ground : THROWS.air;
		const { sheet } = this.throwArt;

		this.animation = new Animation(
			sheet.frames.map(
				/** Generate the grenade preparation frame indices. */ (_, index) =>
					index,
			),
			FRAME_INTERVAL,
			1,
		);
		this.player.loadSheet(sheet);
		this.player.currentFrame = 0;
		this.updateAim();

		// Hold the wind-up pose, unless the button was already let go.
		this.timer.after(
			WIND_UP_TIME,
			/** Pause the wind-up animation if the button is still held. */ () => {
				if (!this.userReleased) {
					this.animation?.pause();
				}
			},
		);
	}

	/**
	 * @returns {boolean} Whether the grenade is still in the hand with the button held. One that went off in the hand isn't held any more.
	 */
	isHeld() {
		return !this.userReleased && !this.hasLaunched;
	}

	/**
	 * Leaving early, like the platform vanishing mid-hold, still throws the
	 * grenade, so it's never stuck in the hand.
	 *
	 * @returns {void}
	 */
	exit() {
		if (!this.hasLaunched) {
			this.launchProjectile();
		}

		super.exit();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		super.update(dt);

		if (!this.hasLaunched) {
			this.fuse -= dt;

			// Held too long: it goes off in the player's hand.
			if (this.fuse <= 0) {
				this.cookOff();
				return;
			}
		}

		if (!this.userReleased && !this.hasLaunched) {
			this.charge = Math.min(1, this.charge + dt / CHARGE_TIME);
		}

		if (this.hasLaunched || !this.throwArt) {
			return;
		}

		this.updateAim();
		if (this.player.currentFrame >= this.throwArt.launchFrame) {
			this.launchProjectile();
		}
	}

	/**
	 * Aims with the mouse or the right stick, and turns the player to face
	 * the side they're aiming at, so the throw art doesn't face away from it.
	 * The side is the player's own left or right, which on a wall or ceiling
	 * isn't the screen's.
	 *
	 * @returns {void}
	 */
	updateAim() {
		super.updateAim();
		const { angle } = this.player.body;
		const towardsRight =
			this.aim.x * Math.cos(angle) + this.aim.y * Math.sin(angle);

		if (towardsRight !== 0) {
			this.player.facingRight = towardsRight > 0;
		}
	}

	/**
	 * The throw art faces left, so it's mirrored when the player faces right.
	 *
	 * @returns {boolean} Whether to draw the throw art flipped.
	 */
	isArtMirrored() {
		return this.player.facingRight;
	}

	/**
	 * Throws a real Grenade from the hand in the aimed direction, carrying the
	 * player's own speed and whatever is left of the fuse. The held one stops
	 * being drawn here.
	 *
	 * @returns {void}
	 */
	launchProjectile() {
		this.hasLaunched = true;
		const { arena } = this.player;

		if (!arena) {
			return;
		}

		this.updateAim();
		this.game.sounds.play(SoundName.GrenadeThrow);
		arena.addProjectile(
			Grenade.throw(
				this.game,
				this.player,
				this.getHandPosition(),
				this.getLaunchVelocity(),
				this.fuse,
			),
		);
	}

	/**
	 * The fuse ran out in the player's hand: the grenade drops where it is,
	 * with nothing left on the fuse, and blows up on the next update, taking
	 * the player with it.
	 *
	 * @returns {void}
	 */
	cookOff() {
		this.hasLaunched = true;
		const { arena, body } = this.player;

		arena?.addProjectile(
			Grenade.throw(
				this.game,
				this.player,
				this.getHandPosition(),
				{ ...body.velocity },
				0,
			),
		);
	}

	/**
	 * The grenade's initial velocity: faster the longer the throw was held,
	 * plus the player's own momentum.
	 *
	 * @returns {Point} Pixels per physics step.
	 */
	getLaunchVelocity() {
		const { velocity } = this.player.body;
		const speed =
			MIN_THROW_SPEED + (MAX_THROW_SPEED - MIN_THROW_SPEED) * this.charge;

		return {
			x: velocity.x + this.aim.x * speed,
			y: velocity.y + this.aim.y * speed,
		};
	}

	/**
	 * Where the held grenade's centre is in the arena, following the player's
	 * frame, facing, rotation and size exactly as renderFrame() draws them.
	 *
	 * @returns {Point} The hand's position, or the player's centre if this frame has no hand point.
	 */
	getHandPosition() {
		const { player } = this;
		const { position, angle } = player.body;
		const frameIndex = player.currentFrame;
		const hand = this.throwArt?.hands[frameIndex];
		const frame = this.throwArt?.sheet.frames[frameIndex];

		if (!hand || !frame) {
			return { x: position.x, y: position.y };
		}

		const flip = this.isArtMirrored() ? -1 : 1;
		const scale = player.renderScale;
		// From the pivot (the body's centre) to the hand, before rotating.
		const localX = (hand.x + frame.offset.x) * scale * flip;
		const localY = (hand.y + frame.offset.y) * scale;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);

		return {
			x: position.x + localX * cos - localY * sin,
			y: position.y + localX * sin + localY * cos,
		};
	}

	/**
	 * Draws the player, the aim indicator, and the grenade in their hand.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.player.renderFrame(
			context,
			this.player.body.angle,
			!this.isArtMirrored(),
		);
		this.renderAimVector(context);
		this.renderHeldGrenade(context);
	}

	/**
	 * Shows which way the grenade will leave the hand, and how hard, until
	 * it's thrown: an orange pin coming out of the front of the player,
	 * pointed at their end and round at the far end, fading in from the point. It grows as the throw charges and stops
	 * at full speed.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderAimVector(context) {
		if (this.hasLaunched) {
			return;
		}

		const { x, y } = this.getLaunchVelocity();
		if (x === 0 && y === 0) {
			return;
		}

		const length =
			DASH_MIN_LENGTH + (DASH_MAX_LENGTH - DASH_MIN_LENGTH) * this.charge;
		// The round end's centre, and where the sides leave it: the two lines
		// from the point that just touch the circle.
		const centre = length - DASH_RADIUS;
		const turn = Math.acos(DASH_RADIUS / centre);
		// Starts just past the player's edge, on the side it's thrown to.
		const { position } = this.player.body;
		const speed = Math.hypot(x, y);
		const start = this.player.getEdgeDistance({ x, y }) + DASH_GAP;

		context.save();
		context.translate(
			position.x + (x / speed) * start,
			position.y + (y / speed) * start,
		);
		context.rotate(Math.atan2(y, x));

		context.beginPath();
		context.moveTo(0, 0);
		// Clockwise from the upper side, round the far end, to the lower side.
		context.arc(centre, 0, DASH_RADIUS, Math.PI + turn, Math.PI - turn);
		context.closePath();

		context.fillStyle = fadeIn(context, length, DASH_COLOUR);
		context.fill();
		context.lineWidth = 1.5;
		context.strokeStyle = fadeIn(context, length, DASH_EDGE_COLOUR);
		context.stroke();
		context.restore();
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderHeldGrenade(context) {
		if (
			this.hasLaunched ||
			!this.heldSprite ||
			!this.throwArt?.hands[this.player.currentFrame]
		) {
			return;
		}

		const { x, y } = this.getHandPosition();
		const { offset } = SHEET_GRENADE.frames[0];

		context.save();
		context.translate(x, y);
		context.rotate(this.player.body.angle);
		context.scale(HELD_SCALE, HELD_SCALE);
		this.heldSprite.render(context, offset.x, offset.y);
		context.restore();
	}
}

/**
 * A colour that's clear at the dash's point and solid by its far end.
 *
 * @param {CanvasRenderingContext2D} context Rendering context, turned along the dash.
 * @param {number} length The dash's length, in pixels.
 * @param {ParticleColour} colour The solid colour.
 * @returns {CanvasGradient} The fade.
 */
function fadeIn(context, length, { r, g, b }) {
	const gradient = context.createLinearGradient(0, 0, length, 0);
	gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
	gradient.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 1)`);
	gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 1)`);
	return gradient;
}
