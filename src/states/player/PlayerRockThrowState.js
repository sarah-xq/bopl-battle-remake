import Animation from "@lib/Animation.js";
import { platformSprites } from "@src/config/platforms.js";
import { abilitySheets } from "@src/config/sprites.js";
import PlatformRock from "@src/entities/platforms/PlatformRock.js";
import { PlayerStateName, SoundName } from "@src/enums.js";
import MachoSmoke from "@src/objects/MachoSmoke.js";
import PlayerGroundedState from "./PlayerGroundedState.js";

const SHEET = abilitySheets.rockThrow;
const FRAMES = SHEET.frames.map(
	/** Generate the rock pickup animation frame indices. */ (_, index) => index,
);
const FRAME_INTERVAL = 0.05;
// The rock is ripped out of the ground here (Throw_0013): it appears at the
// player's side, then rises overhead.
const LIFT_START_FRAME = 13;
// The lift ends with the rock overhead (Throw_0019).
const OVERHEAD_FRAME = 18;
// Holding the rock overhead: a waddle from foot to foot while moving
// (Throw_0019 to Throw_0028), or standing still in the pose the lift ends on.
const WALK_FRAMES = FRAMES.slice(OVERHEAD_FRAME, 28);
const WALK_FRAME_INTERVAL = 0.09;
const STAND_FRAMES = [OVERHEAD_FRAME];
// The throw, from the wind-up (Throw_0029) to the follow-through.
const THROW_START_FRAME = 28;
const THROW_END_FRAME = 40;
// How fast the thrown rock spins, in radians per physics step.
const THROW_SPIN = 0.25;
const HAND_CLEARANCE = 8;
// Measured from the sprite pivot in the raised-hands frames of MachoThrow3.
const HELD_ROCK_CENTER = { x: 10, y: -160 };
// Fills the space between the raised hands.
const HELD_ROCK_RADIUS = 52;
const PLATFORM_SHRINK_RATIO = 0.95;
const MIN_PLATFORM_SIZE = 0.25;

/**
 * Carves a rock out of the platform beneath the player, holds it overhead, then throws it along the aim vector.
 *
 * Owner: Jimmy Rashed (Rock Throw).
 * @see src/entities/platforms/PlatformRock.js
 * @extends {PlayerGroundedState<RockThrowProps>}
 */
export default class PlayerRockThrowState extends PlayerGroundedState {
	abilitySlot = 0;
	aim = { x: 1, y: 0 };
	up = { x: 0, y: -1 };
	liftSide = 1;

	/** @param {RockThrowProps} props */
	enter(props) {
		super.enter(props);
		const { player } = this;
		const { arena } = player;
		if (!arena) {
			throw new Error("Rock Throw requires a player in an arena.");
		}
		this.abilitySlot = props.abilitySlot ?? 0;
		this.releaseQueued = false;
		this.liftSide = player.facingRight ? 1 : -1;
		this.aim = { x: this.liftSide, y: 0 };
		const platform = props.sourcePlatform;
		// Shrinks once the rock is ripped out of it, not before.
		this.sourcePlatform = platform;
		player.land(platform);
		this.stickToPlatform(0);

		player.loadSheet(SHEET);
		this.heldRock = new PlatformRock(
			this.game,
			player.body.position,
			HELD_ROCK_RADIUS * player.renderScale,
			platformSprites[platform.definition.image ?? ""]?.boulder,
		);
		this.positionHeldRock(this.heldRock, 0);
		// Kept out of the arena, so it isn't drawn, until it's ripped out of
		// the ground.
		this.isRockOut = false;
		this.animation = new Animation(
			FRAMES.slice(0, OVERHEAD_FRAME + 1),
			FRAME_INTERVAL,
			1,
		);
		/**
		 * How the rock is being held once it's overhead: walking with it or
		 * standing still. Null while it's still being lifted.
		 *
		 * @type {"walk" | "stand" | null}
		 */
		this.holdPose = null;
		player.currentFrame = 0;
	}

	/**
	 * The rock coming out of the ground: a burst of dust at the player's feet
	 * and the crunch of rock.
	 *
	 * @returns {void}
	 */
	playPickupEffects() {
		const { player } = this;
		const up = player.surfaceNormal ?? this.up;
		const feet = player.body.circleRadius ?? 0;

		player.arena?.addEffect(
			new MachoSmoke(
				this.game,
				{
					x: player.body.position.x - up.x * feet,
					y: player.body.position.y - up.y * feet,
				},
				Math.atan2(up.x, -up.y),
				player.renderScale * player.pixelsPerUnit,
			),
		);
		this.game.sounds.play(SoundName.RockPickup);
	}

	/**
	 * Takes the rock's worth out of the platform it was carved from, unless
	 * it's already as small as it goes.
	 *
	 * @returns {void}
	 */
	shrinkSourcePlatform() {
		const platform = this.sourcePlatform;

		if (
			platform &&
			!platform.shouldCleanUp &&
			platform.scale > MIN_PLATFORM_SIZE
		) {
			platform.resizeTo(
				Math.max(MIN_PLATFORM_SIZE, platform.scale * PLATFORM_SHRINK_RATIO),
			);
		}
	}

	/**
	 * Once the rock is overhead, waddles while the player moves and stands
	 * still otherwise.
	 *
	 * @returns {void}
	 */
	updateHoldPose() {
		const isWalking = this.player.isOnGround && this.getInputDirection() !== 0;
		const pose = isWalking ? "walk" : "stand";

		if (pose === this.holdPose) {
			return;
		}

		this.holdPose = pose;
		this.animation = isWalking
			? new Animation(WALK_FRAMES, WALK_FRAME_INTERVAL)
			: new Animation(STAND_FRAMES);
		this.player.currentFrame = this.animation.getCurrentFrame();
	}

	/**
	 * @param {PlatformRock} rock
	 * @param {number} progress How far the rock has lifted from the player's side.
	 */
	positionHeldRock(rock, progress) {
		const { body, surfaceNormal, facingRight, renderScale } = this.player;
		this.up = surfaceNormal ?? this.up;
		// The player's widest reach, so the rock clears their sides.
		const reach =
			this.player.halfWidth + (rock.body.circleRadius ?? 0) + HAND_CLEARANCE;
		const startAngle = Math.PI / 2 + Math.PI / 12;
		const outward =
			Math.cos(startAngle) * reach * (1 - progress) -
			HELD_ROCK_CENTER.y * renderScale * progress;
		const sideways =
			Math.sin(startAngle) * reach * this.liftSide * (1 - progress) +
			HELD_ROCK_CENTER.x * renderScale * (facingRight ? 1 : -1) * progress;
		rock.holdAt({
			x: body.position.x + this.up.x * outward - this.up.y * sideways,
			y: body.position.y + this.up.y * outward + this.up.x * sideways,
		});
	}

	/**
	 * @returns {boolean} Whether the rock is held overhead, waiting for the button to be let go.
	 */
	isHoldingAbility() {
		return Boolean(this.heldRock) && !this.releaseQueued;
	}

	/** @param {number} dt Seconds since the previous update. */
	update(dt) {
		const { animation } = this;
		if (!animation) {
			return;
		}
		const { controls } = this.player;
		controls.clearAbilityPresses();
		controls.isJumpPressed();
		if (this.heldRock && controls.isAbilityReleased(this.abilitySlot)) {
			this.releaseQueued = true;
		}

		const { player } = this;
		if (player.boundPlatform && player.touchesPlatform(player.boundPlatform)) {
			this.handleHorizontalMovement(dt);
		} else {
			player.isOnGround = false;
			player.boundPlatform = null;
			player.gravityDirection = null;
			player.surfaceNormal = null;
			player.surfaceAnchor = null;
		}

		animation.update(dt);
		this.player.currentFrame = animation.getCurrentFrame();
		if (
			this.heldRock &&
			!this.isRockOut &&
			player.currentFrame >= LIFT_START_FRAME
		) {
			this.isRockOut = true;
			player.arena?.platforms.push(this.heldRock);
			this.playPickupEffects();
			this.shrinkSourcePlatform();
		}
		if (this.heldRock && (this.holdPose || animation.isDone())) {
			this.updateHoldPose();
		}
		if (!this.heldRock) {
			if (animation.isDone()) {
				const nextState =
					player.isOnGround && player.boundPlatform
						? PlayerStateName.Idle
						: PlayerStateName.Fall;
				player.changeState(nextState);
			}
			return;
		}

		const progress = this.holdPose
			? 1
			: Math.max(
					0,
					Math.min(
						1,
						(player.currentFrame - LIFT_START_FRAME) /
							(OVERHEAD_FRAME - LIFT_START_FRAME),
					),
				);
		this.positionHeldRock(this.heldRock, progress);
		this.aim = controls.getAimDirection(this.heldRock.body.position, this.aim);

		if (this.holdPose && this.releaseQueued) {
			const aimAlongSurface = this.aim.y * this.up.x - this.aim.x * this.up.y;
			if (aimAlongSurface !== 0) {
				this.player.facingRight = aimAlongSurface > 0;
			}
			// Spins the way it's thrown: over the top, towards where it's going.
			const spin = (aimAlongSurface < 0 ? -1 : 1) * THROW_SPIN;
			this.heldRock.launch(this.aim, spin);
			this.heldRock = null;
			this.holdPose = null;
			this.game.sounds.play(SoundName.GrenadeThrow);
			this.animation = new Animation(
				FRAMES.slice(THROW_START_FRAME, THROW_END_FRAME + 1),
				FRAME_INTERVAL,
				1,
			);
			this.player.currentFrame = this.animation.getCurrentFrame();
		}
	}

	/** Cleans up the held rock and restores player state on exit. */
	exit() {
		this.heldRock?.removeBody();
		this.heldRock = null;
		this.animation = undefined;
		this.holdPose = null;
		this.sourcePlatform = null;
		this.releaseQueued = false;
		super.exit();
	}
}
