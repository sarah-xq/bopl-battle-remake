import { playerSheets } from "@src/config/sprites.js";
import PlayerState from "./PlayerState.js";
import Animation from "@lib/Animation.js";
import { PlayerStateName } from "@src/enums.js";
import Input from "@lib/Input.js";

const SHEET = playerSheets.walk;

/**
 * Moving along a platform. Moves to Idle with no move input, Jump on jump, and Fall when walking off a ledge.
 */
export default class PlayerWalkState extends PlayerState {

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
                this.player.isOnGround = true;
                this.animation.refresh();
                this.player.currentFrame = 0;
            }

            update(dt) {
                super.update(dt);



                if (this.inputDirection === 0) {
                    this.player.stateMachine.change(PlayerStateName.Idle);
                }
            }

            handleHorizontalMovement(dt) {
                super.handleHorizontalMovement(dt);

            }

            calculateNormal() {
                
                
            }

            


            


            
        
}
