import Animation from "@lib/Animation.js";
import Input from "@lib/Input.js";
import { abilitySheets } from "@src/config/sprites.js";
import Beam from "@src/entities/projectiles/Beam.js";
import { SoundName } from "@src/enums.js";
import ThrowState from "./ThrowState.js";

const SHEET = abilitySheets.ray;
const FRAME_INTERVAL = 0.05;

// Frames 0 to 3 turn the blob into the gun, and 4 is the gun, held while aiming.
const AIM_FRAME = 4;
// Frame 5 charges, 6 fires, and 7 to 11 turn the gun back into the blob.
const FIRE_FRAME = 6;
const LAST_FRAME = SHEET.frames.length - 1;

/**
 * Where the tip of the gun's antenna is in each gun frame, in art pixels from
 * the frame's pivot, measured off QuantumTransform.png. The beam leaves from
 * here. Only these frames turn to follow the aim; the rest stay upright.
 *
 * @type {Record<number, Point>}
 */
const MUZZLES = {
	4: { x: 155, y: 22 },
	5: { x: 145, y: -5 },
	6: { x: 148, y: -21 },
};

/**
 * Turns into the ray gun, aims at the cursor while the ability's button is
 * held, and fires a Beam when it's let go, then turns back. The Grow Ray and
 * the Shrink Ray are separate abilities, each with its own copy of this
 * state. Floats in low gravity while aiming (PlayerThrowState applies it).
 *
 * Owner: Caio Nunes (Shrink + Grow Ray).
 * @see src/entities/projectiles/Beam.js
 */
export default class PlayerRayState extends ThrowState {
	/** The mouse button that fires on release. */
	mouseButton = Input.MOUSE.LEFT;

	hasFired = false;

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} player Player that owns this state.
	 * @param {number} mode A BeamMode: grow or shrink.
	 */
	constructor(game, player, mode) {
		super(game, player);
		this.mode = mode;
	}

	/**
	 * @param {ThrowProps} [props] The activated power and its mouse button.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.mouseButton = props?.mouseButton ?? Input.MOUSE.LEFT;
		this.userReleased = false;
		this.hasFired = false;

		this.animation = new Animation(
			range(0, AIM_FRAME),
			FRAME_INTERVAL,
			1,
		);
		this.player.loadSheet(SHEET);
		this.player.currentFrame = 0;
		this.updateAim();
	}

	/**
	 * Aims, fires on release, and finishes once the gun has
	 * turned back into the blob. No walking or jumping while it plays.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		const { input } = this.game;

		if (!this.userReleased) {
			this.updateAim();

			if (!input.isMouseButtonHeld(this.mouseButton)) {
				this.release();
				return;
			}
		}

		if (!this.animation) {
			return;
		}

		this.animation.update(dt);
		this.player.currentFrame = this.animation.getCurrentFrame();

		if (!this.hasFired && this.player.currentFrame >= FIRE_FRAME) {
			this.launchProjectile();
		}

		this.isFinished = this.userReleased && this.animation.isDone();
	}

	/**
	 * Plays the charge, the shot and the turn back, from wherever the
	 * turn into the gun had got to.
	 *
	 * @returns {void}
	 */
	release() {
		this.userReleased = true;
		const from = Math.max(this.player.currentFrame + 1, AIM_FRAME + 1);

		this.animation = new Animation(
			range(from, LAST_FRAME),
			FRAME_INTERVAL,
			1,
		);
		this.player.currentFrame = this.animation.getCurrentFrame();
	}

	/**
	 * Fires the beam from the muzzle along the aim. Ability.activate() has
	 * already started the cooldown.
	 *
	 * @returns {void}
	 */
	launchProjectile() {
		this.hasFired = true;
		const { arena } = this.player;

		if (!arena) {
			return;
		}

		arena.addProjectile(
			Beam.fire(
				this.game,
				this.player,
				this.getMuzzlePosition(),
				this.aim,
				this.mode,
			),
		);
		this.game.sounds.play(SoundName.RayShot);
	}

	/**
	 * Points the aim from the player's centre to the cursor, and faces that way.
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
			this.player.facingRight = this.aim.x >= 0;
		}
	}

	/**
	 * How far to turn the gun so it points along the aim. The gun points
	 * right in the art; mirrored, it points left, so it turns half a turn less.
	 *
	 * @returns {number} Radians.
	 */
	getGunAngle() {
		const angle = Math.atan2(this.aim.y, this.aim.x);

		return this.player.facingRight ? angle : angle - Math.PI;
	}

	/**
	 * Where the antenna tip is in the arena, following the frame, facing,
	 * aim and size exactly as render() draws them.
	 *
	 * @returns {Point} The muzzle, or the player's centre on frames without a gun.
	 */
	getMuzzlePosition() {
		const { player } = this;
		const { position } = player.body;
		const muzzle = MUZZLES[player.currentFrame];

		if (!muzzle) {
			return { x: position.x, y: position.y };
		}

		const flip = player.facingRight ? 1 : -1;
		const localX = muzzle.x * player.renderScale * flip;
		const localY = muzzle.y * player.renderScale;
		const angle = this.getGunAngle();
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);

		return {
			x: position.x + localX * cos - localY * sin,
			y: position.y + localX * sin + localY * cos,
		};
	}

	/**
	 * Draws the player, turned to the aim on the gun frames.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		const { player } = this;

		if (MUZZLES[player.currentFrame]) {
			player.renderFrame(context, this.getGunAngle(), player.facingRight);
		} else {
			player.renderFrame(context);
		}
	}
}

/**
 * @param {number} first First frame index.
 * @param {number} last Last frame index, included.
 * @returns {number[]} Every index from first to last.
 */
function range(first, last) {
	return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}
