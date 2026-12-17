import Animation from "@lib/Animation.js";
import { abilitySheets } from "@src/config/sprites.js";
import { SoundName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import PlayerState from "./PlayerState.js";

const { Body } = matter;

const SHEET = abilitySheets.eat;
const FRAME_INTERVAL = 0.04;

/**
 * Plays the bite and swallow after eating a player two size tiers smaller,
 * with the gulp at the end, then goes back to locomotion. The player holds
 * still where it bit, even on a wall or in mid-air, which gives the eat a
 * short pause.
 *
 * Owner: Caio Nunes (Shrink + Grow Ray).
 * @see Player.eat()
 * @extends {PlayerState<{ victim?: Player } | undefined>}
 */
export default class PlayerEatState extends PlayerState {
	/** Where the bite happened, held for the whole animation. */
	hold = { x: 0, y: 0 };

	/**
	 * @param {{ victim?: Player }} [props] Who was eaten.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		const { player } = this;
		const victim = props?.victim;

		this.hold = { ...player.body.position };

		// Bite toward whoever was eaten.
		if (victim) {
			player.facingRight = victim.body.position.x >= this.hold.x;
		}

		this.animation = new Animation(
			SHEET.frames.map(
				/** Generate the bite animation frame indices. */ (_, index) => index,
			),
			FRAME_INTERVAL,
			1,
		);
		player.loadSheet(SHEET);
		player.currentFrame = 0;
	}

	/**
	 * Holds the player still and plays the bite. No moving, jumping or
	 * abilities until it's done.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		const { body } = this.player;

		Body.setPosition(body, this.hold);
		Body.setVelocity(body, { x: 0, y: 0 });

		if (!this.animation) {
			return;
		}

		this.animation.update(dt);
		this.player.currentFrame = this.animation.getCurrentFrame();

		if (this.animation.isDone()) {
			this.game.sounds.play(SoundName.Swallow);
			this.returnToLocomotion();
		}
	}
}
