import { GamepadButton } from "@lib/Controller.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { ArenaView, ROUND_COUNTDOWN } from "@src/config/game.js";
import { maps } from "@src/config/maps.js";
import { pickRoundTrack } from "@src/config/music.js";
import { CursorName, StateName } from "@src/enums.js";
import Arena from "@src/objects/Arena.js";
import { cursorColour, renderCursor, setCursor } from "@src/services/cursor.js";
import { matter } from "@src/services/physics.js";

const { Body } = matter;

const SWEEP_OUT_SECONDS = 0.45;
const SWEEP_IN_TIMEOUT_SECONDS = 2;
const OFFSCREEN_MARGIN = 32;
const ARRIVAL_DISTANCE = 2;
const ARRIVAL_SPEED = 0.5;
// The music changes on the first round that starts after this much time.
const TRACK_SWITCH_MS = 60_000;

const SetupState = Object.freeze({
	SweepOut: "sweep-out",
	SweepIn: "sweep-in",
	PlayerLoadIn: "player-load-in",
});

/**
 * Match data and the previous arena, if the results screen handed one over.
 * @typedef {MatchProps & { outgoingArena?: Arena }} RoundSetupProps
 */

/**
 * A platform's starting position and the x-coordinate that clears the screen.
 * @typedef {object} OutgoingPlatform
 * @property {MatterBody} body
 * @property {Point} startPosition
 * @property {number} offscreenX
 */

/**
 * An incoming platform and the physics settings to restore when it arrives.
 * @typedef {object} IncomingPlatform
 * @property {MatterBody} body
 * @property {Point} targetPosition
 * @property {{ mask: number, group: number }} originalCollisionFilter
 */

/**
 * Moves the previous arena offscreen, assembles the next arena, and spawns
 * players once all platforms are in place.
 * @extends {State<RoundSetupProps>}
 */
export default class RoundSetupState extends State {
	/**
	 * The arena currently owned by setup. Ownership passes to PlayState
	 * when the countdown ends.
	 * @type {Arena | undefined}
	 */
	arena;

	/** @type {(typeof SetupState)[keyof typeof SetupState]} */
	phase = SetupState.PlayerLoadIn;

	/** Seconds elapsed in the current platform animation. */
	phaseElapsed = 0;

	/** Seconds remaining before play begins. */
	countdown = ROUND_COUNTDOWN;

	/** @type {OutgoingPlatform[]} */
	outgoingPlatforms = [];

	/** @type {IncomingPlatform[]} */
	incomingPlatforms = [];

	/** The track playing for the current stretch of rounds. */
	/** @type {MusicTrack | undefined} */
	roundTrack;

	/** When the current track started, in milliseconds. */
	roundTrackStartedAt = 0;

	/**
	 * Takes ownership of the previous arena or starts loading the first map.
	 * @param {RoundSetupProps} props
	 */
	enter(props) {
		super.enter(props);
		setCursor(this.game, CursorName.None);

		const now = performance.now();
		let track = this.roundTrack;

		if (
			!track ||
			props.mapIndex === 0 ||
			now - this.roundTrackStartedAt >= TRACK_SWITCH_MS
		) {
			track = pickRoundTrack(track);
			this.roundTrack = track;
			this.roundTrackStartedAt = now;
		}
		this.game.music.play(track);

		const outgoingArena = props.outgoingArena;
		if (!outgoingArena) {
			this.startSweepIn();
			return;
		}

		this.arena = outgoingArena;
		this.phase = SetupState.SweepOut;
		this.phaseElapsed = 0;
		outgoingArena.clearPlayersAndProjectiles();

		this.outgoingPlatforms = outgoingArena.platforms.map(
			/** Record the departing platform's movement data. */ ({ body }) => {
				const distanceToClear =
					ArenaView.right + OFFSCREEN_MARGIN - body.bounds.min.x;

				return {
					body,
					startPosition: { ...body.position },
					offscreenX: body.position.x + Math.max(distanceToClear, 0),
				};
			},
		);
	}

	/**
	 * Moves the previous platforms to the right. The old arena must be
	 * destroyed before building the new one because they share a Matter world.
	 * @param {Arena} arena The outgoing arena.
	 * @param {number} dt Seconds since the last update.
	 */
	updateSweepOut(arena, dt) {
		this.phaseElapsed += dt;
		const progress = Math.min(this.phaseElapsed / SWEEP_OUT_SECONDS, 1);
		const easedProgress = progress * progress;

		for (const { body, startPosition, offscreenX } of this.outgoingPlatforms) {
			const distance = offscreenX - startPosition.x;
			Body.setPosition(body, {
				x: startPosition.x + distance * easedProgress,
				y: startPosition.y,
			});
		}

		if (progress === 1) {
			arena.destroy();
			this.outgoingPlatforms = [];
			this.startSweepIn();
		}
	}

	/**
	 * Builds the next map and moves its anchored platforms above the screen.
	 */
	startSweepIn() {
		const { mapIndex } = this.activeProps;
		const map = maps[mapIndex % maps.length];
		const arena = new Arena(this.game, map);

		this.arena = arena;
		this.phase = SetupState.SweepIn;
		this.phaseElapsed = 0;

		this.incomingPlatforms = arena.platforms.map(
			/** Prepare one incoming platform and its target position. */ ({
				body,
				definition,
			}) => {
				const targetPosition = { x: definition.x, y: definition.y };
				const bottomOffset = body.bounds.max.y - body.position.y;

				const { mask, group } = body.collisionFilter;
				const originalCollisionFilter = { mask, group };

				// Let platforms pass through each other on the way in.
				body.collisionFilter.mask = 0;
				body.collisionFilter.group = 0;
				Body.setPosition(body, {
					x: targetPosition.x,
					y: ArenaView.top - bottomOffset - OFFSCREEN_MARGIN,
				});

				return {
					body,
					targetPosition,
					originalCollisionFilter,
				};
			},
		);
	}

	/**
	 * Steps the incoming platforms without gravity so they can settle at their
	 * targets. The timeout lets setup finish if a platform keeps oscillating.
	 * @param {Arena} arena The incoming arena.
	 * @param {number} dt Seconds since the last update.
	 */
	updateSweepIn(arena, dt) {
		arena.stepPhysics(dt);

		this.phaseElapsed += dt;
		const allPlatformsSettled = this.incomingPlatforms.every(
			/** Check whether this platform has reached its target. */
			({ body, targetPosition }) => {
				const distance = Math.hypot(
					body.position.x - targetPosition.x,
					body.position.y - targetPosition.y,
				);
				const speed = Math.hypot(body.velocity.x, body.velocity.y);
				return distance <= ARRIVAL_DISTANCE && speed <= ARRIVAL_SPEED;
			},
		);

		if (allPlatformsSettled || this.phaseElapsed >= SWEEP_IN_TIMEOUT_SECONDS) {
			this.loadPlayers(arena);
		}
	}

	/**
	 * Restores platform collisions at their map positions before spawning players.
	 * @param {Arena} arena The assembled arena.
	 */
	loadPlayers(arena) {
		for (const platform of this.incomingPlatforms) {
			const { body, targetPosition, originalCollisionFilter } = platform;

			Body.setPosition(body, targetPosition);
			Body.setVelocity(body, { x: 0, y: 0 });
			Object.assign(body.collisionFilter, originalCollisionFilter);
		}

		for (const platform of arena.platforms) {
			platform.settleAnchorForPlay();
		}

		this.incomingPlatforms = [];
		arena.spawnPlayers(this.activeProps.players);
		this.countdown = ROUND_COUNTDOWN;
		this.phase = SetupState.PlayerLoadIn;
	}

	/**
	 * Runs the countdown and hands the completed arena to PlayState.
	 * @param {Arena} arena The arena ready for play.
	 * @param {number} dt Seconds since the last update.
	 */
	updateCountdown(arena, dt) {
		this.countdown -= dt;
		if (this.countdown > 0) {
			return;
		}

		const { players, scores, mapIndex } = this.activeProps;

		this.arena = undefined;
		this.game.stateMachine.change(StateName.Play, {
			players,
			scores,
			mapIndex,
			arena,
		});
	}

	/** Cleans up any arena that setup still owns, including on Escape. */
	exit() {
		this.arena?.destroy();
		this.arena = undefined;
		this.outgoingPlatforms = [];
		this.incomingPlatforms = [];
		super.exit();
	}

	/**
	 * Handles cancellation and advances the current setup phase.
	 * @param {number} dt Seconds since the last update.
	 */
	update(dt) {
		const { arena } = this;
		if (!arena) {
			return;
		}

		const { controller, input } = this.game;
		const controllerBack = this.activeProps.players.some(
			/** Check whether this player pressed Back on their controller. */
			({ gamepadIndex }) =>
				gamepadIndex !== undefined &&
				controller.isButtonPressed(gamepadIndex, GamepadButton.Back),
		);
		if (input.isKeyPressed(Input.KEYS.ESCAPE) || controllerBack) {
			this.game.stateMachine.change(StateName.TitleScreen);
			return;
		}

		switch (this.phase) {
			case SetupState.SweepOut:
				this.updateSweepOut(arena, dt);
				break;
			case SetupState.SweepIn:
				this.updateSweepIn(arena, dt);
				break;
			case SetupState.PlayerLoadIn:
				this.updateCountdown(arena, dt);
				break;
		}
	}

	/**
	 * Draws the current arena and shows the countdown once players have spawned.
	 * @param {CanvasRenderingContext2D} context The game's drawing context.
	 */
	render(context) {
		this.arena?.render(context);
		renderCursor(this.game, context, cursorColour(this.props?.players));
	}
}
