import { playerSheets } from "@src/config/sprites.js";
import PlayerState from "./PlayerState.js";
import Animation from "@lib/Animation.js";
import { PlayerStateName, SoundName } from "@src/enums.js";
import Input from "@lib/Input.js";
import {PHYSICS_STEP } from "@src/objects/Arena.js";
import { matter } from "@src/services/physics.js";

const { Body } = matter;
const SHEET = playerSheets.jump;
// How fast a jump leaves the surface, in pixels per physics step.
const JUMP_SPEED = 10;

/**
 * Rising after a jump, straight out from whatever surface the player was on.
 * Moves to Fall once the apex is reached, or Idle on landing on a platform.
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
                        this.game.sounds.play(SoundName.Jump);


                        // Jump away from the surface, which is up the wall when clinging to one.
                        const normal = this.player.surfaceNormal ?? { x: 0, y: -1 };
                        const { velocity } = this.player.body;

                        Body.setVelocity(this.player.body, {
                            x: velocity.x + normal.x * JUMP_SPEED,
                            y: velocity.y + normal.y * JUMP_SPEED,
                        });
                    }
        
                    update(dt) {
                        super.update(dt);
                        if (this.player.stateMachine.currentState !== this) {
                            return;
                        }

                        // Hit a platform on the way up.
                        if (this.player.isOnGround) {
                            this.player.stateMachine.change(PlayerStateName.Idle);
                            return;
                        }

                        if (this.player.body.velocity.y >= 0) {
                            this.player.stateMachine.change(PlayerStateName.Fall);
                        }
                       
                    }

}
