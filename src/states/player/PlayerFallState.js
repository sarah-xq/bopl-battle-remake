import { playerSheets } from "@src/config/sprites.js";
import PlayerState from "./PlayerState.js";
import Animation from "@lib/Animation.js";
import { PlayerStateName } from "@src/enums.js";
import Input from "@lib/Input.js";


const TURNSHEET = playerSheets.fallStart;
const FALLSHEET = playerSheets.fallLoop;

/**
 * Rising after a jump. Moves to Fall once the apex is reached.
 */
export default class PlayerFallState extends PlayerState {


        /**
                     * @param {GameServices} game Browser and game services.
                     * @param {Player} player Player that owns this state.
                     */
                    constructor(game, player) {
                        super(game, player);
                        this.animation = new Animation(
                            TURNSHEET.frames.map((_, index) => index),
                            0.08,
                            1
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
                        this.player.isOnGround = false;
                        this.player.loadSheet(TURNSHEET);
                        this.animation.refresh();
                        this.player.currentFrame = 0;

                    }
        
                    update(dt) {
                        super.update(dt);

                        console.log("velocity", this.player.body.velocity.y);

                        if (this.animation.isDone()) {
                            this.player.currentFrame = 0;
                            this.animation = new Animation(
                            FALLSHEET.frames.map((_, index ) => index),
                            0.08,
                            1
                            
                            );
                        }

                                              
                        if (this.player.body.velocity.y <= 0) {
                            this.player.isOnGround = true;
                            this.player.stateMachine.change(PlayerStateName.Idle);
                        }
                    }

}
