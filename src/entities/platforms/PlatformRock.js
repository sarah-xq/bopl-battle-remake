import { ImageName, PlatformShape } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import CirclePlatform from "./CirclePlatform.js";

const { Body, Vector } = matter;
const LAUNCH_SPEED = 13;

/**
 * The circular rock carved out of a platform by Rock Throw. Once thrown, it's
 * a dynamic platform players can stand on, bounce off, or get crushed by.
 *
 * Owner: Jimmy Rashed (Rock Throw).
 * @see src/states/player/PlayerRockThrowState.js
 */
export default class PlatformRock extends CirclePlatform {
	/**
	 * @param {GameServices} game
	 * @param {Point} position
	 * @param {number} radius
	 * @param {string} [image] The boulder art, matching the platform it was carved from.
	 */
	constructor(game, position, radius, image = ImageName.Boulder2) {
		super(game, {
			...position,
			shape: PlatformShape.Circle,
			image,
			radius,
		});
		this.solidMask = this.body.collisionFilter.mask;
		this.body.collisionFilter.mask = 0;
	}

	/** @param {Point} position */
	holdAt(position) {
		Body.setPosition(this.body, position);
	}

	/**
	 * @param {Point} aim
	 * @param {number} [spin] Angular velocity to throw it with, in radians per physics step.
	 */
	launch(aim, spin = 0) {
		Body.setStatic(this.body, false);
		this.body.collisionFilter.mask = this.solidMask;
		// A thrown rock rolls like a ball, so impacts can change its spin.
		const radius = this.body.circleRadius ?? 0;
		Body.setInertia(this.body, (this.body.mass * radius ** 2) / 2);
		Body.setVelocity(
			this.body,
			Vector.mult(Vector.normalise(aim), LAUNCH_SPEED),
		);
		Body.setAngularVelocity(this.body, spin);
	}

	// The static held body has zero gravity. The launched body uses world gravity.
	/** Leaves world gravity in effect for the launched rock. */
	cancelGravity() {}

	/** Removes a launched rock once it leaves the arena. */
	update() {
		if (!this.body.isStatic && this.didFallOutOfBounds()) {
			this.removeBody();
		}
	}
}
