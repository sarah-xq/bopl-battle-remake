import Animation from "@lib/Animation.js";
import { abilitySheets } from "@src/config/sprites.js";
import Laser from "@src/entities/projectiles/Laser.js";
import { SoundName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import PlayerState from "./PlayerState.js";

const { Body } = matter;

// How fast the beam can swing toward the cursor, in radians per second.
const TURN_SPEED = 0.14;

// Where the beam starts, in pixels ahead of the player's centre at normal size:
// just past the ground art's face, and at the orb in the air firing art.
const GROUND_EMITTER_OFFSET = 32;
const AIR_EMITTER_OFFSET = 50;

/** Seconds the beam charges before it fires when started on the ground. */
export const DEATH_LASER_GROUNDED_STARTUP = 1.2;
/** Seconds the beam charges before it fires when started in the air. */
export const DEATH_LASER_AERIAL_STARTUP = 1.3;
/** Seconds the beam fires before it ends. */
export const DEATH_LASER_DURATION = 4.9;
/** Seconds the player recovers after the beam ends. */
export const DEATH_LASER_ENDLAG = 0.33;

/** @typedef {"charge" | "fire" | "endlag"} DeathLaserPhase */

/**
 * Fires a continuous laser beam whose thickness scales with the player's size,
 * floating while it fires. It charges with a front orb animation before the
 * beam comes out, turns toward the aim input with resistance, and recovers briefly
 * after the beam ends.
 *
 * Owner: Sarah Soucy (Death Laser).
 * @see src/entities/projectiles/Laser.js
 */
export default class PlayerDeathLaserState extends PlayerState {
	/** Current phase of the ability. @type {DeathLaserPhase} */
	phase = "charge";

	/** Seconds left in the current phase. */
	remaining = DEATH_LASER_GROUNDED_STARTUP;

	/** Unit vector from the player to the cursor. */
	aim = { x: 1, y: 0 };

	/** Angle the beam currently points at, in radians. */
	aimAngle = 0;

	/** Whether the air firing sheet is loaded. Its art points down instead of right. */
	airSheet = false;

	/** Body angle to put back when the ability ends. */
	previousBodyAngle = 0;

	/** @type {Laser | undefined} */
	laser;

	/** Ability slot that started this laser. */
	abilitySlot = 0;

	/**
	 * Starts charging: the player hovers, faces the cursor, plays the firing
	 * sprites, plays the charge sound, and adds a charging beam to the arena.
	 * The charge is slightly longer in the air than on the ground. The
	 * cooldown only starts once the beam ends.
	 *
	 * @param {{ abilitySlot?: number }} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		const { player } = this;
		this.abilitySlot = props?.abilitySlot ?? 0;
		const ability = player.abilities[this.abilitySlot];
		if (ability) {
			ability.cooldownRemaining = 0;
		}
		const { body } = player;
		const grounded = player.isOnGround;
		const chargeDuration = grounded
			? DEATH_LASER_GROUNDED_STARTUP
			: DEATH_LASER_AERIAL_STARTUP;

		this.movementLock = true;
		this.phase = "charge";
		this.remaining = chargeDuration;
		this.airSheet = !grounded;
		this.previousBodyAngle = body.angle;
		this.aimAtCursor();
		this.game.sounds.play(SoundName.BeamChargeup);

		// Hover in place while firing: no falling, sliding, or spinning.
		Body.setVelocity(body, { x: 0, y: 0 });
		Body.setAngularVelocity(body, 0);
		player.gravityDirection = { x: 0, y: 0 };
		player.isOnGround = false;
		player.boundPlatform = null;

		const sheet = grounded
			? abilitySheets.deathLaserGround
			: abilitySheets.deathLaserAir;
		this.animation = new Animation(
			sheet.frames.map(
				/** Generate the laser charge animation frame indices. */ (_, index) =>
					index,
			),
			chargeDuration / sheet.frames.length,
			1,
		);
		this.animation.refresh();
		player.loadSheet(sheet);
		player.currentFrame = 0;

		if (player.arena) {
			this.laser = new Laser(
				this.game,
				player,
				this.aim,
				true,
				grounded ? GROUND_EMITTER_OFFSET : AIR_EMITTER_OFFSET,
			);
			player.arena.addProjectile(this.laser);
		}
	}

	/**
	 * Stops the beam sounds, removes the beam, and gives gravity back to the player.
	 *
	 * @returns {void}
	 */
	exit() {
		if (this.phase === "charge") {
			this.game.sounds.stop(SoundName.BeamChargeup);
		} else if (this.phase === "fire") {
			this.game.sounds.stop(SoundName.BeamLoopLow);
		}
		if (this.laser && !this.laser.shouldCleanUp) {
			this.laser.removeBody();
		}
		this.laser = undefined;
		this.animation = undefined;
		this.movementLock = false;
		this.player.gravityDirection = null;
		Body.setAngle(this.player.body, this.previousBodyAngle);
		Body.setAngularVelocity(this.player.body, 0);
		super.exit();
	}

	/**
	 * Runs the charge-up, firing, and endlag phases. The beam turns toward the
	 * aim input with resistance while it charges and fires.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		super.update(dt);

		if (this.player.stateMachine.currentState !== this) {
			return;
		}

		if (this.phase !== "endlag") {
			this.turnAim(dt);
			this.laser?.setAim(this.aim);
		}

		this.remaining -= dt;
		if (this.remaining > 0) {
			return;
		}

		if (this.phase === "charge") {
			this.startFiring();
		} else if (this.phase === "fire") {
			this.startEndlag();
		} else {
			this.returnToLocomotion();
		}
	}

	/**
	 * Ends the charge-up, starts the beam, and swaps the charge sound for the
	 * beam loop.
	 *
	 * @returns {void}
	 */
	startFiring() {
		this.phase = "fire";
		this.remaining = DEATH_LASER_DURATION;
		this.holdFinalFrame();
		this.game.sounds.stop(SoundName.BeamChargeup);
		this.game.sounds.play(SoundName.BeamLoopLow);
		this.laser?.startFiring();
	}

	/**
	 * Pauses the firing animation on its final frame so the player keeps the
	 * firing pose while the beam is out.
	 *
	 * @returns {void}
	 */
	holdFinalFrame() {
		if (!this.animation) {
			return;
		}

		this.animation.setCurrentFrame(this.animation.frames.length - 1);
		this.animation.pause();
		this.player.currentFrame = this.animation.getCurrentFrame();
	}

	/**
	 * Ends the beam, stops the beam loop, and starts the recovery before the
	 * player can move again.
	 *
	 * @returns {void}
	 */
	startEndlag() {
		this.phase = "endlag";
		this.remaining = DEATH_LASER_ENDLAG;
		this.game.sounds.stop(SoundName.BeamLoopLow);
		if (this.laser && !this.laser.shouldCleanUp) {
			this.laser.removeBody();
		}
		this.laser = undefined;

		const ability = this.player.abilities[this.abilitySlot];
		if (ability) {
			ability.cooldownRemaining = ability.definition.cooldown;
		}
	}

	/**
	 * Points the beam straight at the aim input when firing starts.
	 *
	 * @returns {void}
	 */
	aimAtCursor() {
		const facing = { x: this.player.facingRight ? 1 : -1, y: 0 };
		this.aimAngle = this.targetAngle(facing);
		this.applyAim();
	}

	/**
	 * Turns the beam toward the aim input by at most TURN_SPEED radians per second.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	turnAim(dt) {
		const target = this.targetAngle(this.aim);
		const delta = Math.atan2(
			Math.sin(target - this.aimAngle),
			Math.cos(target - this.aimAngle),
		);
		const maxStep = TURN_SPEED * dt;
		this.aimAngle += Math.max(-maxStep, Math.min(maxStep, delta));
		this.applyAim();
	}

	/**
	 * @param {Point} fallback Direction to keep when there is no aim input.
	 * @returns {number} Angle from the player's centre along the aim input.
	 */
	targetAngle(fallback) {
		const { player } = this;
		const direction = player.controls.getAimDirection(
			player.body.position,
			fallback,
		);

		return Math.atan2(direction.y, direction.x);
	}

	/**
	 * Rebuilds the unit aim vector from the beam's angle and turns the player
	 * sprite to point along the beam. The ground sheet faces right and mirrors
	 * for leftward aim; the air sheet already points down.
	 *
	 * @returns {void}
	 */
	applyAim() {
		const { player } = this;
		this.aim = {
			x: Math.cos(this.aimAngle),
			y: Math.sin(this.aimAngle),
		};
		if (Math.abs(this.aim.x) > 0.001) {
			player.facingRight = this.aim.x > 0;
		}

		const mirrored = player.facingRight ? 0 : Math.PI;
		const rotation = this.airSheet
			? this.aimAngle - Math.PI / 2
			: this.aimAngle - mirrored;
		Body.setAngle(player.body, rotation);
	}
}
