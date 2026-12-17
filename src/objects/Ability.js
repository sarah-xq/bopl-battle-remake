import { AbilityType } from "@src/enums.js";

/**
 * One of the abilities a player picked. It owns its cooldown, and activating
 * it switches its owner into the ability's state.
 *
 * @see README Types Table: Ability shares cooldown, icon, owner, Activate(), and CanUse().
 * @see src/config/abilities.js
 */
export default class Ability {
	/** Seconds until this ability can be used again. */
	cooldownRemaining = 0;

	/**
	 * Shown in the ability nodes above the player's head.
	 *
	 * @type {GameSprite | undefined}
	 */
	icon;

	/**
	 * @param {Player} owner Player who has this ability.
	 * @param {AbilityTypeName} type Which ability this is.
	 * @param {AbilityDefinition} definition What activating it does.
	 */
	constructor(owner, type, definition) {
		this.owner = owner;
		this.type = type;
		this.definition = definition;
	}

	/**
	 * Cooldowns keep ticking while other abilities are in use.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.cooldownRemaining = Math.max(0, this.cooldownRemaining - dt);
	}

	/**
	 * @returns {number} How much of the cooldown is still to go, from 1 just after use to 0 when it's ready.
	 */
	getCooldownProgress() {
		const { cooldown } = this.definition;

		return cooldown > 0 ? this.cooldownRemaining / cooldown : 0;
	}

	/**
	 * @returns {boolean} Whether the ability is off cooldown and its owner can act.
	 */
	canUse() {
		return this.cooldownRemaining === 0 && !this.owner.isDead;
	}

	/**
	 * Starts the cooldown and switches the owner into the ability's state.
	 *
	 * @param {{ abilitySlot?: number }} [props] The slot that fired it.
	 * @returns {boolean} Whether the ability was used.
	 */
	activate(props = {}) {
		if (!this.canUse()) {
			return false;
		}

		if (this.type === AbilityType.RockThrow) {
			const sourcePlatform = this.owner.findRockThrowSource();
			if (!sourcePlatform) {
				return false;
			}
			/** @type {RockThrowProps} */
			const rockThrowProps = { ...props, sourcePlatform };
			props = rockThrowProps;
		}

		this.cooldownRemaining = this.definition.cooldown;
		this.owner.changeState(this.definition.stateName, {
			throwStateName: this.definition.throwStateName,
			...props,
		});

		return true;
	}
}
