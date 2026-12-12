import Sprite from "@lib/Sprite.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, WATER_LEVEL } from "@src/config/game.js";
import Player from "@src/entities/Player.js";
import PlatformRock from "@src/entities/platforms/PlatformRock.js";
import { EventName, ImageName, InputDevice } from "@src/enums.js";
import { createPlatform } from "@src/services/PlatformFactory.js";
import { engine, matter, world } from "@src/services/physics.js";

const { Composite, Engine, Events } = matter;

// Matter steps at this fixed size, in milliseconds, whatever the display's refresh rate.
export const PHYSICS_STEP = 1000 / 60;
// The longest frame the physics catches up on, in seconds, so a stalled tab doesn't fast-forward.
const PHYSICS_MAX_FRAME = 0.1;

const SKY_COLOUR = "#9fd3e6";

// The demo's stand-in opponent: grey, with no abilities.
const DUMMY_COLOUR = "#8a8a8a";

/**
 * Everything in play for one round: the map's platforms, the players, and
 * whatever their abilities launch. It owns the physics world for the round
 * and tells objects when they collide.
 */
export default class Arena {
	/** Milliseconds of game time the physics has yet to simulate. */
	physicsBacklog = 0;

	/** @type {Projectile[]} */
	projectiles = [];

	/** @type {Player[]} */
	players = [];

	/**
	 * @param {GameServices} game Browser and game services.
	 * @param {MapDefinition} map The data to build this arena from.
	 */
	constructor(game, map) {
		this.game = game;
		this.map = map;
		this.background = game.images.get(map.background);

		this.platforms = map.platforms.map((definition) =>
			createPlatform(game, definition),
		);
		this.onCollisionStart = this.onCollisionStart.bind(this);
		Events.on(engine, EventName.CollisionStart, this.onCollisionStart);

		this.onBeforeUpdate = this.onBeforeUpdate.bind(this);
		Events.on(engine, EventName.BeforeUpdate, this.onBeforeUpdate);
	}

	/**
	 * Steps the physics, then every object, then drops whatever is finished.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.stepPhysics(dt);

		[...this.platforms, ...this.players, ...this.projectiles].forEach(
			(object) => {
				object.update(dt);
			},
		);

		this.platforms = this.platforms.filter((object) => !object.shouldCleanUp);
		this.projectiles = this.projectiles.filter(
			(object) => !object.shouldCleanUp,
		);
	}

	/**
	 * Spawns the first joined player, plus a dummy at the next spawn point for
	 * them to fight, until multiplayer input is wired up.
	 *
	 * @param {readonly PlayerSlot[]} slots The players who joined.
	 * @returns {void}
	 */
	spawnPlayers(slots) {
		const players = slots
			.slice(0, 1)
			.map((slot) => new Player(this.game, slot, this.map.spawns[0]));

		/** @type {PlayerSlot} */
		const dummySlot = {
			index: players.length,
			colour: DUMMY_COLOUR,
			inputDevice: InputDevice.None,
			abilities: [],
		};
		players.push(
			new Player(this.game, dummySlot, this.map.spawns[players.length]),
		);

		this.players = players;

		this.players.forEach((player) => {
			player.arena = this;
		});
	}

	clearPlayersAndProjectiles() {
		for (const object of [...this.players, ...this.projectiles]) {
			object.removeBody();
		}

		this.players = [];
		this.projectiles = [];
		this.platforms = this.platforms.filter((platform) => {
			if (platform instanceof PlatformRock) {
				platform.removeBody();
				return false;
			}
			return true;
		});
	}

	/**
	 * Runs Matter in fixed steps, so the simulation plays the same at any frame rate.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 * @see https://brm.io/matter-js/docs/classes/Engine.html#method_update
	 */
	stepPhysics(dt) {
		this.physicsBacklog += Math.min(dt, PHYSICS_MAX_FRAME) * 1000;

		while (this.physicsBacklog >= PHYSICS_STEP) {
			Engine.update(engine, PHYSICS_STEP);
			for (const projectile of this.projectiles) {
				if (!projectile.shouldCleanUp) {
					projectile.afterPhysicsStep();
				}
			}
			this.physicsBacklog -= PHYSICS_STEP;
		}
	}

	/**
	 * Keeps map platforms weightless and pulls clinging players toward the surface.
	 *
	 * @returns {void}
	 */
	onBeforeUpdate() {
		this.platforms.forEach((platform) => {
			if (!platform.shouldCleanUp) {
				platform.cancelGravity();
			}
		});
		this.players.forEach((player) => {
			player.applyGravity();
		});
	}

	/**
	 * Tells both objects in every new collision about each other. A compound
	 * body's parts point back at it through `parent`.
	 *
	 * @param {MatterCollisionEvent} event The collisions that just started.
	 * @returns {void}
	 * @see https://brm.io/matter-js/docs/classes/Engine.html#events
	 */
	onCollisionStart({ pairs }) {
		pairs.forEach((pair) => {
			const a = pair.bodyA.parent.entity;
			const b = pair.bodyB.parent.entity;

			if (a && b) {
				a.onCollide(b, pair);
				b.onCollide(a, pair);
			}
		});
	}

	/**
	 * @param {Projectile} projectile Something an ability just launched.
	 * @returns {void}
	 */
	addProjectile(projectile) {
		this.projectiles.push(projectile);
	}

	/**
	 * @returns {Player[]} The players still in the round.
	 */
	getAlivePlayers() {
		return this.players.filter((player) => !player.isDead);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		context.fillStyle = SKY_COLOUR;
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

		const scale = Math.max(
			CANVAS_WIDTH / this.background.width,
			CANVAS_HEIGHT / this.background.height,
		);
		const width = this.background.width * scale;
		const height = this.background.height * scale;
		this.background.render(
			context,
			(CANVAS_WIDTH - width) / 2,
			(CANVAS_HEIGHT - height) / 2,
			width,
			height,
		);

		[...this.platforms, ...this.players, ...this.projectiles].forEach(
			(object) => {
				object.render(context);
			},
		);
	}

	/**
	 * Empties the physics world for the next round.
	 *
	 * @returns {void}
	 */
	destroy() {
		Events.off(engine, EventName.CollisionStart, this.onCollisionStart);
		Events.off(engine, EventName.BeforeUpdate, this.onBeforeUpdate);
		Composite.clear(world, false);
	}
}
