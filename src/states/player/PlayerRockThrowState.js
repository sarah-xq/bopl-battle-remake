import Animation from "@lib/Animation.js";
import Input from "@lib/Input.js";
import { abilitySheets } from "@src/config/sprites.js";
import PlatformRock from "@src/entities/platforms/PlatformRock.js";
import { PlayerStateName } from "@src/enums.js";
import PlayerGroundedState from "./PlayerGroundedState.js";

const SHEET = abilitySheets.rockThrow;
const FRAMES = SHEET.frames.map((_, index) => index);
const FRAME_INTERVAL = 1 / 30;
const LIFT_START_FRAME = 7;
const OVERHEAD_FRAME = 18;
const HOLD_FRAME = 27;
const THROW_END_FRAME = 40;
const HAND_CLEARANCE = 8;
// Measured from the sprite pivot in the raised-hands frames of MachoThrow3.
const HELD_ROCK_CENTER = { x: 10, y: -150 };
const HELD_ROCK_RADIUS = 34;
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
	mouseButton = Input.MOUSE.LEFT;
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
		this.mouseButton = props.mouseButton ?? Input.MOUSE.LEFT;
		this.releaseQueued = false;
		this.liftSide = player.facingRight ? 1 : -1;
		this.aim = { x: this.liftSide, y: 0 };
		const platform = props.sourcePlatform;
		if (platform.scale > MIN_PLATFORM_SIZE) {
			platform.resizeTo(
				Math.max(MIN_PLATFORM_SIZE, platform.scale * PLATFORM_SHRINK_RATIO),
			);
		}
		player.land(platform);
		this.stickToPlatform(0);

		player.loadSheet(SHEET);
		this.heldRock = new PlatformRock(
			this.game,
			player.body.position,
			HELD_ROCK_RADIUS * player.renderScale,
		);
		this.positionHeldRock(this.heldRock, 0);
		arena.platforms.push(this.heldRock);
		this.animation = new Animation(
			FRAMES.slice(0, HOLD_FRAME + 1),
			FRAME_INTERVAL,
			1,
		);
		player.currentFrame = 0;
	}

	/**
	 * @param {PlatformRock} rock
	 * @param {number} progress How far the rock has lifted from the player's side.
	 */
	positionHeldRock(rock, progress) {
		const { body, surfaceNormal, facingRight, renderScale } = this.player;
		this.up = surfaceNormal ?? this.up;
		const reach =
			(body.circleRadius ?? 0) + (rock.body.circleRadius ?? 0) + HAND_CLEARANCE;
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

	/** @param {number} dt Seconds since the previous update. */
	update(dt) {
		const { animation } = this;
		if (!animation) {
			return;
		}
		this.clearAbilityPresses();
		const { input } = this.game;
		input.isKeyPressed(Input.KEYS.SPACE);
		if (
			this.heldRock &&
			(input.isMouseButtonReleased(this.mouseButton) ||
				!input.isMouseButtonHeld(this.mouseButton))
		) {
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

		const progress = Math.max(
			0,
			Math.min(
				1,
				(player.currentFrame - LIFT_START_FRAME) /
					(OVERHEAD_FRAME - LIFT_START_FRAME),
			),
		);
		this.positionHeldRock(this.heldRock, progress);
		const rockPosition = this.heldRock.body.position;

		const cursor = this.game.input.getMousePosition();
		const dx = cursor.x - rockPosition.x;
		const dy = cursor.y - rockPosition.y;
		const length = Math.hypot(dx, dy);
		if (length > 0) {
			this.aim = { x: dx / length, y: dy / length };
		}

		if (this.player.currentFrame === HOLD_FRAME) {
			animation.pause();
			if (this.releaseQueued) {
				const aimAlongSurface = this.aim.y * this.up.x - this.aim.x * this.up.y;
				if (aimAlongSurface !== 0) {
					this.player.facingRight = aimAlongSurface > 0;
				}
				this.heldRock.launch(this.aim);
				this.heldRock = null;
				this.animation = new Animation(
					FRAMES.slice(HOLD_FRAME + 1, THROW_END_FRAME + 1),
					FRAME_INTERVAL,
					1,
				);
				this.player.currentFrame = this.animation.getCurrentFrame();
			}
		}
	}

	exit() {
		this.heldRock?.removeBody();
		this.heldRock = null;
		this.animation = undefined;
		this.releaseQueued = false;
		super.exit();
	}
}
