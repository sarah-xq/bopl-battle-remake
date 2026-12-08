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
                        this.turnAnimation = new Animation(
                            TURNSHEET.frames.map((_, index) => index),
                            0.08,
                            1
                        );
                        this.loopAnimation = new Animation(
                            FALLSHEET.frames.map((_, index) => index),
                            0.08,
                            0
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
                        this.player.loadSheet(TURNSHEET);
                        // Start every fall on the turn animation; last fall may have left the loop one here.
                        this.animation = this.turnAnimation;
                        this.animation.refresh();
                        this.player.currentFrame = 0;

                    }
        
                    update(dt) {
                        super.update(dt);
                        if (this.player.stateMachine.currentState !== this) {
                            return;
                        }
                        if (this.animation === this.turnAnimation && this.animation.isDone()) {
                            this.player.loadSheet(FALLSHEET);
                            this.animation = this.loopAnimation;
                            this.animation.refresh();
                            this.player.currentFrame = 0;
                        }
                                            
                        // Player.onCollide lands the player when a collision starts. One
                        // already resting on a platform never gets that, so check directly.
                        if (!this.player.isOnGround) {
                            const platform = this.player.findTouchingPlatform();
                            if (platform) {
                                this.player.land(platform);
                            }
                        }

                        if (this.player.isOnGround) {
                            this.player.stateMachine.change(PlayerStateName.Idle);
                        }
                    }

}
