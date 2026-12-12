import Animation from "@lib/Animation.js";
import Input from "@lib/Input.js";
import { abilitySheets } from "@src/config/sprites.js";
import PlatformRock from "@src/entities/platforms/PlatformRock.js";
import { PlayerStateName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import PlayerState from "./PlayerState.js";

const { Body } = matter;
const SHEET = abilitySheets.rockThrow;
const FRAMES = SHEET.frames.map((_, index) => index);
const FRAME_INTERVAL = 1 / 30;
const LIFT_START_FRAME = 7;
const OVERHEAD_FRAME = 18;
const HOLD_FRAME = 27;
const THROW_END_FRAME = 40;
const HAND_CLEARANCE = 8;
const SHRINK_STEP = 0.2;
const MIN_PLATFORM_SIZE = 0.25;

/**
 * Carves a rock out of the platform beneath the player, holds it overhead, then throws it along the aim vector.
 *
 * Owner: Jimmy Rashed (Rock Throw).
 * @see src/entities/platforms/PlatformRock.js
 * @extends {PlayerState<RockThrowProps>}
 */
export default class PlayerRockThrowState extends PlayerState {
	mouseButton = Input.MOUSE.LEFT;
	aim = { x: 1, y: 0 };
	up = { x: 0, y: -1 };
	carvePoint = { x: 0, y: 0 };

	/** @param {RockThrowProps} props */
	enter(props) {
		super.enter(props);
		const { player } = this;
		const { arena } = player;
		if (!arena) {
			throw new Error("Rock Throw requires a player in an arena.");
		}
		const { position, circleRadius } = player.body;
		const radius = circleRadius ?? 0;
		this.mouseButton = props.mouseButton ?? Input.MOUSE.LEFT;
		this.releaseQueued = false;
		this.aim = { x: player.facingRight ? 1 : -1, y: 0 };
		this.up =
			player.isOnGround && player.surfaceNormal
				? { ...player.surfaceNormal }
				: { x: 0, y: -1 };
		this.carvePoint = {
			x: position.x - this.up.x * radius,
			y: position.y - this.up.y * radius,
		};
		this.carvePlatform(props.sourcePlatform);
		if (player.boundPlatform === props.sourcePlatform) {
			player.gravityDirection = { x: -this.up.x, y: -this.up.y };
			Body.setVelocity(player.body, props.sourcePlatform.body.velocity);
		}

		this.heldRock = new PlatformRock(this.game, this.carvePoint);
		arena.platforms.push(this.heldRock);
		this.animation = new Animation(
			FRAMES.slice(0, HOLD_FRAME + 1),
			FRAME_INTERVAL,
			1,
		);
		player.loadSheet(SHEET);
		player.currentFrame = 0;
		this.movementLock = true;
	}

	/** @param {Platform} platform */
	carvePlatform(platform) {
		const nextScale = platform.scale - SHRINK_STEP;
		if (nextScale < MIN_PLATFORM_SIZE) {
			platform.removeBody();
		} else {
			platform.resizeTo(nextScale);
		}

		for (const player of this.player.arena?.players ?? []) {
			if (
				player.boundPlatform === platform &&
				!player.touchesPlatform(platform)
			) {
				player.boundPlatform = null;
				player.isOnGround = false;
				player.gravityDirection = null;
				player.surfaceNormal = null;
				player.surfaceAnchor = null;
			}
		}
	}

	/** @param {number} dt Seconds since the previous update. */
	update(dt) {
		const { animation } = this;
		if (!animation) {
			return;
		}
		this.clearAbilityPresses();
		const { input } = this.game;
		if (
			this.heldRock &&
			(input.isMouseButtonReleased(this.mouseButton) ||
				!input.isMouseButtonHeld(this.mouseButton))
		) {
			this.releaseQueued = true;
		}

		if (
			this.player.boundPlatform &&
			!this.player.touchesPlatform(this.player.boundPlatform)
		) {
			this.player.isOnGround = false;
			this.player.boundPlatform = null;
			this.player.gravityDirection = null;
		}

		animation.update(dt);
		this.player.currentFrame = animation.getCurrentFrame();
		if (!this.heldRock) {
			if (animation.isDone()) {
				const { player } = this;
				const nextState =
					player.isOnGround && player.boundPlatform
						? PlayerStateName.Idle
						: PlayerStateName.Fall;
				player.changeState(nextState);
			}
			return;
		}

		const { position, circleRadius } = this.player.body;
		const reach =
			(circleRadius ?? 0) +
			(this.heldRock.body.circleRadius ?? 0) +
			HAND_CLEARANCE;
		const liftFrame = Math.max(LIFT_START_FRAME, this.player.currentFrame);
		const progress = Math.min(
			1,
			(liftFrame - LIFT_START_FRAME) / (OVERHEAD_FRAME - LIFT_START_FRAME),
		);
		const rockPosition = {
			x:
				this.carvePoint.x +
				(position.x + this.up.x * reach - this.carvePoint.x) * progress,
			y:
				this.carvePoint.y +
				(position.y + this.up.y * reach - this.carvePoint.y) * progress,
		};
		this.heldRock.holdAt(rockPosition);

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
		this.movementLock = false;
		this.player.gravityDirection = null;
		super.exit();
	}
}
