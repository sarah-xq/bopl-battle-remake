/**
 * Bopl Battle
 *
 * Sarah Soucy, Caio Nunes, Jimmy Rashed
 *
 * A couch multiplayer game for up to 2 players, who battle with abilities in
 * an arena of floating platforms over water. The last player standing wins
 * the round. Everything that moves is simulated by the Matter.js physics engine.
 *
 * Based on Bopl Battle by Johan Grönvall.
 * @see https://store.steampowered.com/app/1686940/Bopl_Battle/
 *
 * Credit for graphics and sounds: the original Bopl Battle, by Johan Grönvall.
 * Credit for music: Jupiter V.
 *
 * Physics:
 * @see https://brm.io/matter-js
 */

import Canvas from "@lib/Canvas.js";
import Game from "@lib/Game.js";
import {
	fontDefinitions,
	imageDefinitions,
	soundDefinitions,
} from "./assets.js";
import {
	CANVAS_HEIGHT,
	CANVAS_WIDTH,
	DebugSettings,
	PIXEL_ART,
} from "./config/game.js";
import { StateName } from "./enums.js";
import AbilitySelectState from "./states/AbilitySelectState.js";
import InstructionsTitleState from "./states/InstructionsTitleState.js";
import PlayState from "./states/PlayState.js";
import PostGameState from "./states/PostGameState.js";
import RoundEndState from "./states/RoundEndState.js";
import RoundSetupState from "./states/RoundSetupState.js";
import SettingsState from "./states/SettingsState.js";
import TitleScreenState from "./states/TitleScreenState.js";

const game = new Game(
	new Canvas(CANVAS_WIDTH, CANVAS_HEIGHT, { pixelArt: PIXEL_ART }),
	fontDefinitions,
	imageDefinitions,
	soundDefinitions,
);

game.addState(StateName.TitleScreen, TitleScreenState);
game.addState(StateName.Settings, SettingsState);
game.addState(StateName.Instructions, InstructionsTitleState);
game.addState(StateName.AbilitySelect, AbilitySelectState);
game.addState(StateName.RoundSetup, RoundSetupState);
game.addState(StateName.Play, PlayState);
game.addState(StateName.PostGame, PostGameState);
game.addState(StateName.RoundEnd, RoundEndState);

game.services.stateMachine.change(StateName.TitleScreen);

game.services.debug.setVisible(DebugSettings.isEnabled);
game.start();
