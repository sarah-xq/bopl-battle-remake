import StateMachine from "@lib/StateMachine.js";
import { abilityDefinitions } from "@src/config/abilities.js";
import { PlayerStateName } from "@src/enums.js";
import Ability from "@src/objects/Ability.js";
import { matter } from "@src/services/physics.js";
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

const { Bodies } = matter;

export const PLAYER_RADIUS = 20;
export const PLAYER_MOVE_SPEED = 200;

/**
 * One blob in the arena. Its state machine decides what it's doing, and it
 * carries the abilities its player picked in AbilitySelectState.
 */
export default class Player extends GameObject {
	/** Size tier for the Shrink + Grow Ray: 0 is normal, below shrunk, above grown. */
	sizeTier = 0;

	isOnGround = false;

	

	 /** @type {Platform | null} */
	boundPlatform = null;

	
	

	artBodyUnits = PLAYER_BODY_UNITS;
	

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

	renderDebug(context) {
		super.renderDebug(context);

			if (this.boundPlatform && this.stateMachine.currentState instanceof PlayerWalkState || this.stateMachine.currentState instanceof PlayerIdleState) {
				
				const p1 = this.boundPlatform.body.position;
				const p2 = this.body.position;
				const x = Math.min(p1.x, p2.x) - PLAYER_RADIUS;
				const y = Math.min(p1.y, p2.y) - PLAYER_RADIUS;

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
			this.isOnGround = true;			
			this.boundPlatform = other;
		}
	}
	
}
