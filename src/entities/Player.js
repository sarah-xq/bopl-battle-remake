import StateMachine from "@lib/StateMachine.js";
import { abilityDefinitions } from "@src/config/abilities.js";
import { PlayerStateName, SoundName } from "@src/enums.js";
import Ability from "@src/objects/Ability.js";
import { engine, matter } from "@src/services/physics.js";
import PlayerDeathLaserState from "@src/states/player/PlayerDeathLaserState.js";
import PlayerDeathState from "@src/states/player/PlayerDeathState.js";
import PlayerFallState from "@src/states/player/PlayerFallState.js";
import PlayerIdleState from "@src/states/player/PlayerIdleState.js";
import PlayerJumpState from "@src/states/player/PlayerJumpState.js";
import PlayerRockState from "@src/states/player/PlayerRockState.js";
import PlayerRockThrowState from "@src/states/player/PlayerRockThrowState.js";
import PlayerThrowState from "@src/states/player/PlayerThrowState.js";
import PlayerWalkState from "@src/states/player/PlayerWalkState.js";
import { PLAYER_BODY_UNITS } from "@src/config/sprites.js";
import GameObject from "./GameObject.js";
import Platform from "./platforms/Platform.js";
import Rectangle from "@src/objects/Rectangle.js";

const { Bodies, Query } = matter;

// How close, in pixels, the player's edge must be to a platform to count as
// standing on it when no new collision says so.
const CONTACT_TOLERANCE = 2;

// The physics body. Smaller than the art, so the art sinks a little into
// whatever the player stands on instead of floating on top of it.
export const PLAYER_RADIUS = 14;
// How big the art is drawn, as the radius of the body it was sized for.
const PLAYER_ART_RADIUS = 20;
export const PLAYER_MOVE_SPEED = 200;

/**
 * One blob in the arena. Its state machine decides what it's doing, and it
 * carries the abilities its player picked in AbilitySelectState.
 */
export default class Player extends GameObject {
	/** Size tier for the Shrink + Grow Ray: 0 is normal, below shrunk, above grown. */
	sizeTier = 0;

	isOnGround = false;

	/**
	 * The arena this player is in, so its abilities can add projectiles.
	 * Set by Arena.spawnPlayers().
	 *
	 * @type {Arena | undefined}
	 */
	arena;

	 /** @type {Platform | null} */
	boundPlatform = null;

	/**
	 * Which way gravity pulls this player, as a unit vector, while it clings to
	 * a platform. Null leaves it to the world's gravity.
	 *
	 * @type {Point | null}
	 */
	gravityDirection = null;

	/** @type {Point | null} Unit vector straight out of the surface the player stands on. */
	surfaceNormal = null;

	/** @type {Point | null} The point the surface normal is measured from. */
	surfaceAnchor = null;

	/** @type {Point | null} Where the walking trail last left a blob. Null starts a new trail. */
	lastTrailPoint = null;

	
	

	artBodyUnits = PLAYER_BODY_UNITS;

	/**
	 * Draws the art at PLAYER_ART_RADIUS while the body is PLAYER_RADIUS. It's
	 * still based on the body's size, so the art follows the Shrink + Grow Ray.
	 *
	 * @returns {number} Scale factor for the loaded sheet.
	 */
	get renderScale() {
		return super.renderScale * (PLAYER_ART_RADIUS / PLAYER_RADIUS);
	}
	

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {PlayerSlot} slot Who is playing, and what they picked.
	 * @param {Point} spawn Where the player starts the round.
	 */
	constructor(game, slot, spawn) {
		super(
			game,
			Bodies.circle(spawn.x, spawn.y, PLAYER_RADIUS, {
				friction: 0.5,
				restitution: 0,
				// Blobs slide and squish rather than roll.
				inertia: Number.POSITIVE_INFINITY,
			}),
			
			
		);

		this.slot = slot;
		this.placeholderColour = slot.colour;
		this.abilities = slot.abilities.map(
			(type) => new Ability(this, type, abilityDefinitions[type]),
		);
		this.stateMachine = this.createStateMachine();
		this.changeState(PlayerStateName.Idle);
	}

	/**
	 * @returns {StateMachine} Every state from the Player Entity State Diagram.
	 */
	createStateMachine() {
		const { game } = this;
		const stateMachine = new StateMachine();

		stateMachine.add(PlayerStateName.Idle, new PlayerIdleState(game, this));
		stateMachine.add(PlayerStateName.Walk, new PlayerWalkState(game, this));
		stateMachine.add(PlayerStateName.Jump, new PlayerJumpState(game, this));
		stateMachine.add(PlayerStateName.Fall, new PlayerFallState(game, this));
		stateMachine.add(PlayerStateName.Death, new PlayerDeathState(game, this));
		stateMachine.add(PlayerStateName.Throw, new PlayerThrowState(game, this));
		stateMachine.add(
			PlayerStateName.DeathLaser,
			new PlayerDeathLaserState(game, this),
		);
		stateMachine.add(PlayerStateName.Rock, new PlayerRockState(game, this));
		stateMachine.add(
			PlayerStateName.RockThrow,
			new PlayerRockThrowState(game, this),
		);

		return stateMachine;
	}

	/**
	 * @param {string} stateName A PlayerStateName.
	 * @param {unknown} [props] Transition data for the state.
	 * @returns {void}
	 */
	changeState(stateName, props) {
		this.stateMachine.change(stateName, props);
	}

	/**
	 * Ticks ability cooldowns, runs the current state, and eliminates the
	 * player once they fall into the water.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.abilities.forEach((ability) => {
			ability.update(dt);
		});
		this.stateMachine.update(dt);

		if (!this.isDead && this.didFallOutOfBounds()) {
			this.changeState(PlayerStateName.Death);
		}

		 
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.stateMachine.render(context);
	}

	/**
	 * Swaps the world's gravity for a pull toward the platform the player
	 * clings to. Arena calls this before every physics step, before Matter
	 * adds the world's gravity, so the world's share is taken off here.
	 *
	 * @returns {void}
	 */
	applyGravity() {
		if (!this.gravityDirection) {
			return;
		}

		const { gravity } = engine;
		const strength = Math.hypot(gravity.x, gravity.y);
		const scale = this.body.mass * gravity.scale;

		this.body.force.x += scale * (this.gravityDirection.x * strength - gravity.x);
		this.body.force.y += scale * (this.gravityDirection.y * strength - gravity.y);
	}

	renderDebug(context) {
		super.renderDebug(context);

			const isGrounded = this.stateMachine.currentState instanceof PlayerWalkState || this.stateMachine.currentState instanceof PlayerIdleState;

			// The surface normal: from the anchor inside the platform out through the player.
			if (this.surfaceAnchor && isGrounded) {
				
				const p1 = this.surfaceAnchor;
				const p2 = this.body.position;

				context.strokeStyle = "red";
				context.lineWidth = 2;

				 context.beginPath();      
                 context.moveTo(p1.x, p1.y);  
				context.lineTo(p2.x, p2.y); 
				context.stroke();        

				
	
			}
		}
		
	

	onCollide(other, pair) {
		if (other instanceof Platform) {
			this.land(other);
		}
	}

	/**
	 * Puts the player on a platform. Plays the landing sound only if the
	 * player was in the air: touching another platform while grounded isn't
	 * a landing.
	 *
	 * @param {Platform} platform The platform the player is now on.
	 * @returns {void}
	 */
	land(platform) {
		if (!this.isOnGround) {
			this.game.sounds.play(SoundName.Land);
		}
		this.isOnGround = true;
		this.boundPlatform = platform;
	}

	/**
	 * Which platform the player is touching right now, if any. Matter only
	 * reports a collision when it starts, so a player already resting on a
	 * platform when it began falling would otherwise never land.
	 *
	 * @returns {Platform | null} A platform within CONTACT_TOLERANCE of the player's edge.
	 */
	findTouchingPlatform() {
		const { position, circleRadius = 0 } = this.body;
		// A slightly bigger circle than the body, so resting exactly on the
		// surface counts as touching it.
		const probe = Bodies.circle(
			position.x,
			position.y,
			circleRadius + CONTACT_TOLERANCE,
		);

		return (
			this.arena?.platforms.find(
				(platform) =>
					!platform.shouldCleanUp &&
					Query.collides(probe, [platform.body]).length > 0,
			) ?? null
		);
	}
	
}
