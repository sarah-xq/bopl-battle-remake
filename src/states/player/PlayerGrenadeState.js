import Animation from "@lib/Animation.js";
import { abilitySheets, projectileSheets } from "@src/config/sprites.js";
import Grenade, {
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
// How fast the grenade leaves the hand, in pixels per physics step.
const THROW_SPEED = 12;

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

	/** @type {GameSprite | undefined} */
	heldSprite;

	/**
	 * Picks the ground or air throw and plays its wind-up.
	 *
	 * @param {Pick<ThrowProps, "mouseButton">} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.userReleased = false;
		this.hasLaunched = false;

		this.heldSprite ??= loadSprites(
			this.game.images.get(SHEET_GRENADE.image),
			SHEET_GRENADE.frames,
		)[0];

		this.throwArt = this.player.isOnGround ? THROWS.ground : THROWS.air;
		const { sheet } = this.throwArt;

		this.animation = new Animation(
			sheet.frames.map((_, index) => index),
			FRAME_INTERVAL,
			1,
		);
		this.player.loadSheet(sheet);
		this.player.currentFrame = 0;

		// Hold the wind-up pose, unless the button was already let go.
		this.timer.after(WIND_UP_TIME, () => {
			if (!this.userReleased) {
				this.animation?.pause();
			}
		});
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

		if (
			!this.hasLaunched &&
			this.throwArt &&
			this.player.currentFrame >= this.throwArt.launchFrame
		) {
			this.launchProjectile();
		}
	}

	/**
	 * Throws a real Grenade from the hand toward the cursor, carrying the
	 * player's own speed. The held one stops being drawn here.
	 *
	 * @returns {void}
	 */
	launchProjectile() {
		this.hasLaunched = true;
		const { arena, body } = this.player;

		if (!arena) {
			return;
		}

		this.updateAim();
		const velocity = {
			x: body.velocity.x + this.aim.x * THROW_SPEED,
			y: body.velocity.y + this.aim.y * THROW_SPEED,
		};

		this.game.sounds.play(SoundName.GrenadeThrow);
		arena.addProjectile(
			Grenade.throw(this.game, this.player, this.getHandPosition(), velocity),
		);
	}

	/**
	 * Points the aim from the player's centre to the cursor.
	 *
	 * @returns {void}
	 */
	updateAim() {
		const cursor = this.game.input.getMousePosition();
		const { x, y } = this.player.body.position;
		const dx = cursor.x - x;
		const dy = cursor.y - y;
		const length = Math.hypot(dx, dy);

		if (length > 0) {
			this.aim = { x: dx / length, y: dy / length };
		}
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

		const flip = player.facingRight ? 1 : -1;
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
	 * Draws the player, then the grenade in their hand until it's thrown.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		super.render(context);
		this.renderHeldGrenade(context);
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
