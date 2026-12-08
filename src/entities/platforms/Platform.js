import { DebugSettings } from "@src/config/game.js";
import { matter, world } from "@src/services/physics.js";
import GameObject from "../GameObject.js";

const { Body, Composite, Constraint } = matter;

const PLAY_ANCHOR_STIFFNESS = 0.025;
const PLAY_ANCHOR_DAMPING = 0.55;

/**
 * Base class for every platform players stand on. Subclasses build the Matter
 * body for their shape. Map platforms are tethered to their starting positions.
 *
 * @see README Types Table: Platform shares mass, centre of gravity, sprite, and theme.
 */
export default class Platform extends GameObject {
	/** Which art set to draw this platform with. */
	theme = "default";

	placeholderColour = "#4f7a3a";

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MatterBody} body The platform's body.
	 * @param {MapPlatform} definition Where the platform sits, from the map data.
	 */
	constructor(game, body, definition) {
		super(game, body);
		this.definition = definition;
		this.sprite = definition.image
			? game.images.get(definition.image)
			: undefined;
	}

	anchorToMap() {
		const { body, definition } = this;
		Body.setStatic(body, false);
		// Keep the platform's map angle while allowing impacts to shift its centre.
		Body.setInertia(body, Infinity);
		this.anchor = Constraint.create({
			bodyA: body,
			pointA: { x: 0, y: 0 },
			pointB: { x: definition.x, y: definition.y },
			length: 0,
			stiffness: 0.004,
			damping: 0.2,
		});
		Composite.add(world, this.anchor);
	}

	/** Firms up the same tether once the platform has swept into place. */
	settleAnchorForPlay() {
		// The position has been snapped to the anchor, so discard the sweep's
		// cached correction before the next physics step.
		Object.assign(this.body.constraintImpulse, { x: 0, y: 0, angle: 0 });
		this.anchor.stiffness = PLAY_ANCHOR_STIFFNESS;
		this.anchor.damping = PLAY_ANCHOR_DAMPING;
	}

	/** Cancels the gravity Matter adds after the beforeUpdate event. */
	cancelGravity() {
		const { body } = this;
		const { x, y, scale } = world.gravity;
		body.force.x -= body.mass * scale * x;
		body.force.y -= body.mass * scale * y;
	}

	removeBody() {
		if (this.anchor) {
			Composite.remove(world, this.anchor);
		}
		super.removeBody();
	}

	/** @param {CanvasRenderingContext2D} context */
	render(context) {
		const { body, sprite: sprite } = this;
		if (!sprite?.image.naturalWidth) {
			super.render(context);
			return;
		}

		const { width, height } = this.getBodySize();
		context.save();
		context.translate(body.position.x, body.position.y);
		context.rotate(body.angle);
		sprite.render(context, -width / 2, -height / 2, width, height);
		context.restore();

		if (DebugSettings.isEnabled) {
			this.renderDebug(context);
		}
	}
}
