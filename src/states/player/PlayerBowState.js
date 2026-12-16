import Animation from "@lib/Animation.js";
import { abilitySheets } from "@src/config/sprites.js";
import Arrow from "@src/entities/projectiles/Arrow.js";
import { SoundName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import ThrowState from "./ThrowState.js";

const { Body } = matter;
const SHEET = abilitySheets.bow;
const FRAME_INTERVAL = 0.08;
const FULL_DRAW_FRAME = 10;
const DRAW_TIME = FULL_DRAW_FRAME * FRAME_INTERVAL;
const AIR_RECOIL_SPEED = 2;

/**
 * Draws the bow while held and fires toward the cursor on release.
 */
export default class PlayerBowState extends ThrowState {
	/** @type {number | undefined} */
	mouseButton;

	charge = 0;

	/**
	 * @param {ThrowProps} [props] The activated power and its mouse button.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.mouseButton = props?.mouseButton;
		this.userReleased = false;
		this.charge = 0;
		this.game.sounds.play(SoundName.BowDraw);
		this.updateAim();
		this.animation = new Animation(
			SHEET.frames.slice(0, FULL_DRAW_FRAME + 1).map((_, index) => index),
			FRAME_INTERVAL,
			1,
		);
		this.player.loadSheet(SHEET);
		this.player.currentFrame = this.animation.getCurrentFrame();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.updateAim();

		const isHeld =
			this.mouseButton !== undefined &&
			this.game.input.isMouseButtonHeld(this.mouseButton);
		if (!this.userReleased && !isHeld) {
			this.userReleased = true;
			if (this.mouseButton !== undefined) {
				this.launchProjectile();
			}
			this.animation = new Animation(
				SHEET.frames
					.slice(FULL_DRAW_FRAME + 1)
					.map((_, index) => FULL_DRAW_FRAME + 1 + index),
				FRAME_INTERVAL,
				1,
			);
			this.player.currentFrame = this.animation.getCurrentFrame();
			return;
		}

		if (!this.userReleased) {
			this.charge = Math.min(1, this.charge + dt / DRAW_TIME);
		}

		this.animation?.update(dt);
		if (this.animation) {
			this.player.currentFrame = this.animation.getCurrentFrame();
			this.isFinished = this.userReleased && this.animation.isDone();
		}
	}

	/** Fires from the player's centre and kicks an airborne player backward. */
	launchProjectile() {
		const { arena, body, isOnGround } = this.player;
		if (!arena) {
			return;
		}

		this.game.sounds.play(SoundName.BowShot);
		arena.addProjectile(
			Arrow.launch(
				this.game,
				this.player,
				body.position,
				this.aim,
				this.charge,
			),
		);
		if (!isOnGround) {
			Body.setVelocity(body, {
				x: body.velocity.x - this.aim.x * AIR_RECOIL_SPEED,
				y: body.velocity.y - this.aim.y * AIR_RECOIL_SPEED,
			});
		}
	}

	/** Updates the aim direction from the player's centre to the cursor. */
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
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		// The bow points up in the sprite sheet.
		const angle = Math.atan2(this.aim.y, this.aim.x) + Math.PI / 2;
		this.player.renderFrame(context, angle, true);
	}
}
