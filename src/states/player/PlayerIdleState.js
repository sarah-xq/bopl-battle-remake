import Animation from "@lib/Animation.js";
import { playerSheets } from "@src/config/sprites.js";
import PlayerState from "./PlayerState.js";
import { PlayerStateName } from "@src/enums.js";

const SHEET = playerSheets.idle;

/**
 * Standing on a platform with no move input. Moves to Walk on move input, Jump on jump, and Fall when the ground is lost; activates an ability when its button is pressed.
 */
export default class PlayerIdleState extends PlayerState {
	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} player Player that owns this state.
	 */
	constructor(game, player) {
		super(game, player);
		// Every frame of the sheet in order, looping.
		this.animation = new Animation(
			SHEET.frames.map((_, index) => index),
			0.08,
		);
	}

	/**
	 * Puts the idle sheet on the player and plays it from the start.
	 *
	 * @param {unknown} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		this.player.isOnGround = true;
		this.player.loadSheet(SHEET);
		this.animation.refresh();
		this.player.currentFrame = 0;
	}

    update(dt) {
        super.update(dt);

        if (this.inputDirection !== 0) {
            this.player.stateMachine.change(PlayerStateName.Walk);
        }
    }




}
