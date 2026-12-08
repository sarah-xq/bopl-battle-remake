// The one Matter engine for the page. Arena clears it between rounds.

// Matter's default. Tune it for floatier or snappier jumps.
const GRAVITY_SCALE = 0.001;

/**
 * The physics engine, declared globally by the script tag in index.html.
 *
 * @see https://brm.io/matter-js
 */
export const matter = Matter;

/**
 * Manages updating the simulation of the world. Sleeping stays off: players
 * stand on platforms that can be pushed at any moment, so nothing should doze.
 *
 * @see https://brm.io/matter-js/docs/classes/Engine.html
 */
export const engine = matter.Engine.create({ enableSleeping: false });

/**
 * The root composite holding every body and constraint in the simulation.
 *
 * @see https://brm.io/matter-js/docs/classes/Engine.html#property_world
 */
export const world = engine.world;

world.gravity.scale = GRAVITY_SCALE;
