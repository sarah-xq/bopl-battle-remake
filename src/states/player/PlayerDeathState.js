import Animation from "@lib/Animation.js";
import { playerSheets } from "@src/config/sprites.js";
import { SoundName } from "@src/enums.js";
import { splatterPaint } from "@src/services/paint.js";
import PlayerState from "./PlayerState.js";

const SHEET = playerSheets.death;
// Seconds per splat frame: the 19 frames play in just under a second.
const FRAME_INTERVAL = 0.05;

/**
 * Hit or out of bounds. The body leaves the world at once, so nothing else
 * touches it, and the splat plays once where the player died. The eliminated
 * player feeds the RoundEnd check.
 */
export default class PlayerDeathState extends PlayerState {
	/**
	 * @param {{ eaten?: boolean, drowned?: boolean } | undefined} props Set
	 * `eaten` when a bigger player ate this one: it vanishes into them. Set
	 * `drowned` when the player fell into the water: the arena plays a splash
	 * instead. Either way there's no splat, sound or paint.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.player.die();

		if (props?.eaten || props?.drowned) {
			this.animation = undefined;
			return;
		}

		this.game.sounds.play(SoundName.Death);

		this.animation = new Animation(
			SHEET.frames.map(
				/** Generate the death splat animation frame indices. */ (_, index) =>
					index,
			),
			FRAME_INTERVAL,
			1,
		);
		this.player.loadSheet(SHEET);
		this.player.currentFrame = 0;

		// After loading the death sheet, so the splatter is scaled from it.
		splatterPaint(this.player);
	}

	/**
	 * Only plays the splat. A dead player takes no input, so it skips
	 * PlayerState's movement and ability handling.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (!this.animation) {
			return;
		}

		this.animation.update(dt);
		this.player.currentFrame = this.animation.getCurrentFrame();
	}

	/**
	 * Draws the splat until it finishes, then nothing.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		// No animation means the player was eaten or drowned, so there's nothing to draw.
		if (!this.animation || this.animation.isDone()) {
			return;
		}

		this.player.renderFrame(context);
	}
}
