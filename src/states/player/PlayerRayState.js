import Animation from "@lib/Animation.js";
import Input from "@lib/Input.js";
import { abilitySheets } from "@src/config/sprites.js";
import Beam, { BEAM_COLOURS, BeamMode } from "@src/entities/projectiles/Beam.js";
import { AbilityType } from "@src/enums.js";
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

// The dashed aim guide: how long it is, in pixels, and its dash pattern.
const GUIDE_LENGTH = 110;
const GUIDE_DASH = [8, 8];

// The + or - badge over the player's head, showing which way the ray works.
const BADGE_RADIUS = 9;
const BADGE_GAP = 12;

/**
 * Turns into the ray gun, aims at the cursor while the ability's button is
 * held, and fires a Beam when it's let go, then turns back. W picks grow and
 * S picks shrink while aiming; the choice is kept for the next shot. Floats
 * in low gravity while aiming (PlayerThrowState applies it).
 *
 * Owner: Caio Nunes (Shrink + Grow Ray).
 * @see src/entities/projectiles/Beam.js
 */
export default class PlayerRayState extends ThrowState {
	/** A BeamMode. Starts on grow, then remembers the last choice. */
	mode = BeamMode.Grow;

	/** The mouse button that fires on release. */
	mouseButton = Input.MOUSE.LEFT;

	hasFired = false;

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
	 * Aims, switches mode, fires on release, and finishes once the gun has
	 * turned back into the blob. No walking or jumping while it plays.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		const { input } = this.game;

		if (!this.userReleased) {
			this.updateAim();
			this.updateMode();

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
	 * W for grow, S for shrink.
	 *
	 * @returns {void}
	 */
	updateMode() {
		const { input } = this.game;

		if (input.isKeyPressed(Input.KEYS.W)) {
			this.mode = BeamMode.Grow;
		} else if (input.isKeyPressed(Input.KEYS.S)) {
			this.mode = BeamMode.Shrink;
		}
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
	 * Fires the beam from the muzzle along the aim, and starts the ray's
	 * cooldown.
	 *
	 * @returns {void}
	 */
	launchProjectile() {
		this.hasFired = true;
		const { arena, abilities } = this.player;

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

		const ability = abilities.find(({ type }) => type === AbilityType.Ray);
		if (ability) {
			ability.cooldownRemaining = ability.definition.cooldown;
		}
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
	 * Draws the player, turned to the aim on the gun frames, and the aim guide
	 * and mode badge until it fires.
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

		if (!this.hasFired) {
			this.renderAimGuide(context);
			this.renderModeBadge(context);
		}
	}

	/**
	 * A dashed line from the muzzle along the aim, in the mode's colour.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderAimGuide(context) {
		if (!MUZZLES[this.player.currentFrame]) {
			return;
		}

		const start = this.getMuzzlePosition();

		context.save();
		context.globalAlpha = 0.7;
		context.strokeStyle = BEAM_COLOURS[this.mode];
		context.lineWidth = 2;
		context.setLineDash(GUIDE_DASH);
		context.beginPath();
		context.moveTo(start.x, start.y);
		context.lineTo(
			start.x + this.aim.x * GUIDE_LENGTH,
			start.y + this.aim.y * GUIDE_LENGTH,
		);
		context.stroke();
		context.restore();
	}

	/**
	 * A small + (grow) or - (shrink) in the mode's colour over the player.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	renderModeBadge(context) {
		const { body } = this.player;
		const radius = body.circleRadius ?? 0;
		const x = body.position.x;
		const y = body.position.y - radius - BADGE_GAP - BADGE_RADIUS;
		const arm = BADGE_RADIUS * 0.55;

		context.save();
		context.fillStyle = BEAM_COLOURS[this.mode];
		context.strokeStyle = "#1a1a1a";
		context.lineWidth = 2;
		context.beginPath();
		context.arc(x, y, BADGE_RADIUS, 0, Math.PI * 2);
		context.fill();
		context.stroke();

		context.lineWidth = 3;
		context.beginPath();
		context.moveTo(x - arm, y);
		context.lineTo(x + arm, y);
		if (this.mode === BeamMode.Grow) {
			context.moveTo(x, y - arm);
			context.lineTo(x, y + arm);
		}
		context.stroke();
		context.restore();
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
