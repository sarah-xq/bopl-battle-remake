import { abilitySheets, playerSheets } from "@src/config/sprites.js";
import PlayerState from "./PlayerState.js";
import Animation from "@lib/Animation.js";
import { PlayerStateName } from "@src/enums.js";
import Input from "@lib/Input.js";
import {PHYSICS_STEP } from "@src/objects/Arena.js";
import { matter } from "@src/services/physics.js";
import ThrowState from "./ThrowState.js";

const { Body } = matter;
const SHEET_GRENADE_AIR = abilitySheets.grenadeThrowAir;
const SHEET_GRENADE_GROUND = abilitySheets.grenadeThrowGround;

// How fast a jump leaves the surface, in pixels per physics step.
const JUMP_SPEED = 10;

/**
 * Rising after a jump, straight out from whatever surface the player was on.
 * Moves to Fall once the apex is reached, or Idle on landing on a platform.
 */
export default class PlayerGrenadeState extends ThrowState {
    hasPausedAnimation = false;


        /**
                     * @param {GameServices} game Browser and game services.
                     * @param {Player} player Player that owns this state.
                     */
                    constructor(game, player) {
                        super(game, player);
                        
                      
                    }
                
                    /**
                     * Puts the walk sheet on the player and plays it from the start.
                     *
                     * @param {unknown} [props] Transition data.
                     * @returns {void}
                     */
                    enter(props) {
                        super.enter(props);

                        if (this.player.isOnGround) {
                            this.animation = new Animation(
                                            SHEET_GRENADE_GROUND.frames.map((_, index) => index),
                                            0.08,
                                            1
                                        );

           
                            this.player.loadSheet(SHEET_GRENADE_GROUND);
                     }


                        else {

                             this.animation = new Animation(
                                            SHEET_GRENADE_AIR.frames.map((_, index) => index),
                                            0.08,
                                            1
                                        );

           
                            this.player.loadSheet(SHEET_GRENADE_AIR);
                            
              

                        }

                        this.animation.refresh();
                        this.player.currentFrame = 0;

                        this.timer.after(0.16, () => {
                            this.animation?.pause();
                        });
      

                
                    }

                    exit() {
                        super.exit();
                    }

        
                    update(dt) {
                        super.update(dt);

                       

                        
                    }

                    lauchProjectile() {
                        
                    }



}
