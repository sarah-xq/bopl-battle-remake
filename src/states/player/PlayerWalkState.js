import { playerSheets } from "@src/config/sprites.js";
import PlayerGroundedState from "./PlayerGroundedState.js";
import Animation from "@lib/Animation.js";
import { PlayerStateName } from "@src/enums.js";

const SHEET = playerSheets.walk;

/**
 * Moving along a platform's surface, clinging to it round corners and up walls. Moves to Idle with no move input and Jump on jump.
 */
export default class PlayerWalkState extends PlayerGroundedState {

        /**
             * @param {GameServices} game Browser and game services.
             * @param {Player} player Player that owns this state.
             */
            constructor(game, player) {
                super(game, player);
                this.animation = new Animation(
                    SHEET.frames.map((_, index) => index),
                    0.08,
                );
            }
        
            /**
             * Puts the walk sheet on the player and plays it from the start.
             *
             * @param {unknown} [props] Transition data.
             * @returns {void}
             */
            enter(props) {
                super.enter(props);
                this.player.loadSheet(SHEET);
                this.animation.refresh();
                this.player.currentFrame = 0;
            }

            update(dt) {
                super.update(dt);

                // A jump or fall may have already taken over this frame.
                if (this.player.stateMachine.currentState !== this) {
                    return;
                }

                if (this.inputDirection === 0) {
                    this.player.stateMachine.change(PlayerStateName.Idle);
                }
            }

            handleHorizontalMovement(dt) {
                super.handleHorizontalMovement(dt);

            }


            
        
}
