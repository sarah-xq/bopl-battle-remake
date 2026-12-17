import { GamepadButton } from "@lib/Controller.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { DEBUG_TOGGLE_KEY, DebugSettings } from "@src/config/game.js";
import { CursorName, StateName } from "@src/enums.js";
import { cursorColour, renderCursor, setCursor } from "@src/services/cursor.js";
import { matter, world } from "@src/services/physics.js";

const { Composite } = matter;

const DEBUG_GROUP = "Round";

/**
 * Runs the round until one player or none is left standing.
 *
 * @extends {State<PlayProps>}
 */
export default class PlayState extends State {
	/**
	 * @param {PlayProps} props The match so far and the arena to play in.
	 * @returns {void}
	 */
	enter(props) {
		super.enter(props);
		setCursor(this.game, CursorName.None);
		// A click on the menu or during the countdown isn't an ability.
		this.game.input.clearMouseClicks();
		this.game.debug.watch(DEBUG_GROUP, {
			/** Report the number of surviving players. */
			alive: () => props.arena.getAlivePlayers().length,
			/** Report the number of tracked projectiles. */
			projectiles: () => props.arena.projectiles.length,
			/** Report the number of bodies in the physics world. */
			bodies: () => Composite.allBodies(world).length,
		});
	}

	/**
	 * @returns {void}
	 */
	exit() {
		this.game.debug.unwatch(DEBUG_GROUP);
		super.exit();
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		const { controller, debug, input, stateMachine } = this.game;
		const props = this.activeProps;

		if (input.isKeyPressed(DEBUG_TOGGLE_KEY)) {
			debug.setVisible(!debug.isVisible);
		}

		const controllerBack = props.players.some(
			/** Check for Back on one player's controller. */
			({ gamepadIndex }) =>
				gamepadIndex !== undefined &&
				controller.isButtonPressed(gamepadIndex, GamepadButton.Back),
		);
		if (input.isKeyPressed(Input.KEYS.ESCAPE) || controllerBack) {
			props.arena.destroy();
			stateMachine.change(StateName.TitleScreen);
			return;
		}

		props.arena.update(dt);

		const alive = props.arena.getAlivePlayers();

		const roundOver =
			alive.length === 0 ||
			(alive.length === 1 && props.arena.players.length > 1);

		// The arena keeps running in PostGame, so the death splat can finish.
		if (roundOver) {
			stateMachine.change(StateName.PostGame, {
				...props,
				winners: alive.map(
					/** Record the lobby slot index of one surviving player. */ (
						player,
					) => player.slot.index,
				),
			});
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		// Read here, not in update(), so the outlines follow the debug panel.
		DebugSettings.isEnabled = this.game.debug.isVisible;
		this.props?.arena.render(context);
		renderCursor(this.game, context, cursorColour(this.props?.players));
	}
}
