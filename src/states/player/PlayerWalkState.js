import { playerSheets } from "@src/config/sprites.js";
import PlayerState from "./PlayerState.js";
import Animation from "@lib/Animation.js";
import { PlayerStateName } from "@src/enums.js";
import Input from "@lib/Input.js";
import PLAER_RADIUS, { PLAYER_RADIUS } from "@src/entities/Player.js";
import RoundedRectanglePlatform from "@src/entities/platforms/RoundedRectanglePlatform.js";
import CirclePlatform from "@src/entities/platforms/CirclePlatform.js";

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

                if (this.player.boundPlatform instanceof RoundedRectanglePlatform) {
                    const { position } = this.player.body;
                    const { x, y, width, height } = this.player.boundPlatform.innerRectangle;

                    // The point on the inner rectangle nearest the player's centre.
                    const closestPointX = Math.min(Math.max(position.x, x), x + width);
                    const closestPointY = Math.min(Math.max(position.y, y), y + height);

                    // getPoint traces the outline at the player's distance from the inner
                    // rectangle: its four sides pushed out by `radius`, joined by a quarter
                    // circle round each corner. The player is always somewhere on it.
                    const radius = Math.hypot(position.x - closestPointX, position.y - closestPointY);

                    // The player's centre is inside the inner rectangle, so there's no outline.
                    if (radius === 0) return { x: 0, y: -1 };

                    const arcLength = (Math.PI * radius) / 2;

                    // A quarter circle round (centerX, centerY), starting at startAngle.
                    const arc = (centerX, centerY, startAngle) => (distance) => {
                        const angle = startAngle - distance / radius;
                        return {
                            x: centerX + radius * Math.cos(angle),
                            y: centerY + radius * Math.sin(angle),
                        };
                    };

                    // Goes anticlockwise on screen, starting at the top side's right end.
                    // That direction makes getCurveUnitNormal point out of the platform.
                    const segments = [
                        { length: width, at: (distance) => ({ x: x + width - distance, y: y - radius }) }, // Top side
                        { length: arcLength, at: arc(x, y, -Math.PI / 2) }, // Top-left corner
                        { length: height, at: (distance) => ({ x: x - radius, y: y + distance }) }, // Left side
                        { length: arcLength, at: arc(x, y + height, Math.PI) }, // Bottom-left corner
                        { length: width, at: (distance) => ({ x: x + distance, y: y + height + radius }) }, // Bottom side
                        { length: arcLength, at: arc(x + width, y + height, Math.PI / 2) }, // Bottom-right corner
                        { length: height, at: (distance) => ({ x: x + width + radius, y: y + height - distance }) }, // Right side
                        { length: arcLength, at: arc(x + width, y, 0) }, // Top-right corner
                    ];

                    const perimeter = 2 * (width + height) + 4 * arcLength;

                    const getPoint = (t) => {
                        let distance = t * perimeter;

                        for (const segment of segments) {
                            if (distance <= segment.length) return segment.at(distance);
                            distance -= segment.length;
                        }

                        return segments[0].at(0);
                    };

                    // Work out which segment the player is on, and how far along it.
                    const isLeft = closestPointX === x;
                    const isRight = closestPointX === x + width;
                    const isTop = closestPointY === y;
                    const isBottom = closestPointY === y + height;

                    // How far round a corner's arc the player is.
                    const alongArc = (centerX, centerY, startAngle) => {
                        const angle = Math.atan2(position.y - centerY, position.x - centerX);
                        let turned = (startAngle - angle) % (2 * Math.PI);
                        if (turned < 0) turned += 2 * Math.PI;
                        // A hair past the start can wrap round to almost a full turn.
                        if (turned > Math.PI) turned = 0;
                        return Math.min(turned, Math.PI / 2) * radius;
                    };

                    let index;
                    let distanceAlong;

                    if (isTop && isLeft) {
                        index = 1;
                        distanceAlong = alongArc(x, y, -Math.PI / 2);
                    } else if (isBottom && isLeft) {
                        index = 3;
                        distanceAlong = alongArc(x, y + height, Math.PI);
                    } else if (isBottom && isRight) {
                        index = 5;
                        distanceAlong = alongArc(x + width, y + height, Math.PI / 2);
                    } else if (isTop && isRight) {
                        index = 7;
                        distanceAlong = alongArc(x + width, y, 0);
                    } else if (isTop) {
                        index = 0;
                        distanceAlong = x + width - closestPointX;
                    } else if (isLeft) {
                        index = 2;
                        distanceAlong = closestPointY - y;
                    } else if (isBottom) {
                        index = 4;
                        distanceAlong = closestPointX - x;
                    } else {
                        index = 6;
                        distanceAlong = y + height - closestPointY;
                    }

                    const distanceBefore = segments
                        .slice(0, index)
                        .reduce((total, segment) => total + segment.length, 0);

                    const t = (distanceBefore + distanceAlong) / perimeter;

                    return this.getCurveUnitNormal(getPoint, t);
                }

                else if (this.player.boundPlatform instanceof CirclePlatform) {
                    

                }          
                
            }

            getLineNormal(p1, p2) {
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;

                // Returns two possible perpendicular vectors:
                // Left normal:  { x: -dy, y: dx }
                // Right normal: { x: dy, y: -dx }
                return { x: -dy, y: dx }; 
            }


            /**
             * Calculates the unit normal at parameter `t` for any 2D parametric curve.
             * @param {Function} getPoint - Function taking `t` (0 to 1) and returning {x, y}
             * @param {number} t - Position along the curve
             */
            getCurveUnitNormal(getPoint, t) {
                const epsilon = 0.0001; // Small step size
                
                // Clamp t values so we don't step outside [0, 1] bounds
                const t1 = Math.max(0, t - epsilon);
                const t2 = Math.min(1, t + epsilon);

                const p1 = getPoint(t1);
                const p2 = getPoint(t2);

                // Approximate the tangent vector
                const tx = p2.x - p1.x;
                const ty = p2.y - p1.y;

                const length = Math.hypot(tx, ty);
                if (length === 0) return { x: 0, y: 0 };

                // Rotate tangent 90 degrees and normalize
                return {
                    x: -ty / length,
                    y: tx / length
                };
            }

            
        
}
