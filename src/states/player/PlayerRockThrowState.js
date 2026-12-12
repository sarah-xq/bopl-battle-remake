import PlayerState from "./PlayerState.js";

const SHRINK_STEP = 0.2;
const MIN_PLATFORM_SIZE = 0.25;

/**
 * Carves a rock out of the platform beneath the player, holds it overhead, then throws it along the aim vector.
 *
 * Owner: Jimmy Rashed (Rock Throw).
 * @see src/entities/platforms/PlatformRock.js
 */
export default class PlayerRockThrowState extends PlayerState {
	/** @param {{ sourcePlatform: Platform, mouseButton: number }} props */
	enter(props) {
		super.enter(props);
		this.carvePlatform(props.sourcePlatform);
	}

	/** @param {Platform} platform */
	carvePlatform(platform) {
		const nextScale = platform.scale - SHRINK_STEP;
		if (nextScale < MIN_PLATFORM_SIZE) {
			platform.removeBody();
		} else {
			platform.resizeTo(nextScale);
		}

		for (const player of this.player.arena.players) {
			if (player.boundPlatform === platform && !player.touchesPlatform(platform)) {
				player.boundPlatform = null;
				player.isOnGround = false;
				player.gravityDirection = null;
				player.surfaceNormal = null;
				player.surfaceAnchor = null;
			}
		}
	}

	update() {
		this.returnToLocomotion();
	}
}
