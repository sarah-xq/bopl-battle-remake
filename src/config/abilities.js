import { PlayerStateName, ThrowStateName } from "@src/enums.js";

/**
 * What each ability does when activated: the player state it switches to,
 * the throw power for throw abilities, and its cooldown in seconds.
 *
 * @type {Readonly<Record<AbilityTypeName, AbilityDefinition>>}
 */
export const abilityDefinitions = {
	grenade: {
		stateName: PlayerStateName.Throw,
		throwStateName: ThrowStateName.Grenade,
		cooldown: 4,
	},
	"grow-ray": {
		stateName: PlayerStateName.Throw,
		throwStateName: ThrowStateName.GrowRay,
		cooldown: 2,
	},
	"shrink-ray": {
		stateName: PlayerStateName.Throw,
		throwStateName: ThrowStateName.ShrinkRay,
		cooldown: 2,
	},
	bow: {
		stateName: PlayerStateName.Throw,
		throwStateName: ThrowStateName.Bow,
		cooldown: 2,
	},
	"death-laser": { stateName: PlayerStateName.DeathLaser, cooldown: 5.7 },
	rock: { stateName: PlayerStateName.Rock, cooldown: 2 },
	"rock-throw": { stateName: PlayerStateName.RockThrow, cooldown: 3 },
};
