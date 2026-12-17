import Animation from "@lib/Animation.js";
import { playerSheets } from "@src/config/sprites.js";
import { PlayerStateName, SoundName } from "@src/enums.js";
import { matter } from "@src/services/physics.js";
import PlayerState from "./PlayerState.js";

const { Body } = matter;

const SHEET = playerSheets.spawn;

// The drops gathering into a whole blob (spawn_0 to spawn_12). The sheet goes
// on to squash and wobble without a face; the landing squash does that part
// instead, once the player drops onto the platform below.
const GATHER_FRAMES = SHEET.frames.slice(0, 13).map((_, index) => index);
const FRAME_INTERVAL = 0.08;

/**
 * Appearing at the start of a round: slime gathers into the player where
 * they spawn, held still, then they drop into play. Moves to Fall once
 * they're whole. Movement and abilities wait until then.
 */
export default class PlayerSpawnState extends PlayerState {
	/** Where the player gathers, held there until they're whole. */
	position = { x: 0, y: 0 };

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {Player} player Player that owns this state.
	 */
	constructor(game, player) {
		super(game, player);
		this.animation = new Animation(GATHER_FRAMES, FRAME_INTERVAL, 1);
	}

	/**
	 * Puts the spawn sheet on the player, plays the pop, and hides the
	 * ability icons until the player's whole.
	 *
	 * @param {unknown} [props] Transition data.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		const { player } = this;

		player.loadSheet(SHEET);
		this.animation.refresh();
		player.currentFrame = 0;
		player.abilityIconAlpha = 0;
		this.position = { ...player.body.position };
		this.game.sounds.play(SoundName.Spawn);
	}

	/**
	 * Plays the gathering, holding the player where they spawned, and drops
	 * them into play once they're whole.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		const { player, animation } = this;

		animation.update(dt);
		player.currentFrame = animation.getCurrentFrame();

		Body.setPosition(player.body, this.position);
		Body.setVelocity(player.body, { x: 0, y: 0 });

		if (animation.isDone()) {
			player.changeState(PlayerStateName.Fall);
		}
	}

	/**
	 * Keeps the ability icons hidden and cooldowns waiting while the player
	 * forms.
	 *
	 * @returns {boolean}
	 */
	isHoldingAbility() {
		return true;
	}
}
