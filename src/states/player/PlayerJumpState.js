import { playerSheets } from "@src/config/sprites.js";
import PlayerState from "./PlayerState.js";
import Animation from "@lib/Animation.js";
import { PlayerStateName } from "@src/enums.js";
import Input from "@lib/Input.js";
import {PHYSICS_STEP } from "@src/objects/Arena.js";
import { matter } from "@src/services/physics.js";

const { Body } = matter;
const SHEET = playerSheets.jump;

/**
 * Rising after a jump. Moves to Fall once the apex is reached.
 */
export default class PlayerJumpState extends PlayerState {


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
                        this.boundCenter = null;
                        this.player.isOnGround = false;
                        this.player.loadSheet(SHEET);
                        this.animation.refresh();
                        this.player.currentFrame = 0;


                       Body.setVelocity(this.player.body, {
                                x: this.player.body.velocity.x,
                                y: this.player.body.velocity.y -= 10,
                                });
                    }
        
                    update(dt) {
                        super.update(dt);
        
                        if (this.player.body.velocity.y >= 0) {
                            this.player.stateMachine.change(PlayerStateName.Fall);
                        }
                       
                    }

}
