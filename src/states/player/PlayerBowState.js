import Animation from "@lib/Animation.js";
import { abilitySheets } from "@src/config/sprites.js";
import ThrowState from "./ThrowState.js";

const SHEET = abilitySheets.bow;
const FRAME_INTERVAL = 0.08;
const FULL_DRAW_FRAME = 10;

/**
 * Plays the bow draw, holds the full-draw pose, and plays the release.
 */
export default class PlayerBowState extends ThrowState {
	/** @type {number | undefined} */
	mouseButton;

	/**
	 * @param {ThrowProps} [props] The activated power and its mouse button.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.mouseButton = props?.mouseButton;
		this.userReleased = false;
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

		if (
			!this.userReleased &&
			(this.mouseButton === undefined ||
				!this.game.input.isMouseButtonHeld(this.mouseButton))
		) {
			this.userReleased = true;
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

		this.animation?.update(dt);
		if (this.animation) {
			this.player.currentFrame = this.animation.getCurrentFrame();
			this.isFinished = this.userReleased && this.animation.isDone();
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
