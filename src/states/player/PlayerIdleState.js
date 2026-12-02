import PlayerState from "./PlayerState.js";

/**
 * Standing on a platform with no move input. Moves to Walk on move input, Jump on jump, and Fall when the ground is lost; activates an ability when its button is pressed.
 */
export default class PlayerIdleState extends PlayerState {}
