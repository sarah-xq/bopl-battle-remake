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
 * Draws the bow while held and fires in the aimed direction on release.
 */
export default class PlayerBowState extends ThrowState {
	charge = 0;

	/**
	 * @param {ThrowProps} [props] The activated power and its ability slot.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.userReleased = false;
		this.charge = 0;
		this.game.sounds.play(SoundName.BowDraw);
		this.updateAim();
		this.animation = new Animation(
			SHEET.frames
				.slice(0, FULL_DRAW_FRAME + 1)
				.map(/** Generate the bow draw frame indices. */ (_, index) => index),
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

		if (
			!this.userReleased &&
			this.player.controls.isAbilityReleased(this.abilitySlot)
		) {
			this.userReleased = true;
			this.launchProjectile();
			this.animation = new Animation(
				SHEET.frames
					.slice(FULL_DRAW_FRAME + 1)
					.map(
						/** Generate the frames that play after releasing the bow. */ (
							_,
							index,
						) => FULL_DRAW_FRAME + 1 + index,
					),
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
			// The kick isn't braked away if the shot comes straight after entering.
			this.player.verticalBrakeTime = 0;
			Body.setVelocity(body, {
				x: body.velocity.x - this.aim.x * AIR_RECOIL_SPEED,
				y: body.velocity.y - this.aim.y * AIR_RECOIL_SPEED,
			});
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
