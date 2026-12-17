// Stable keys shared by states, asset manifests, and game services.

/** Game states, from the Game states diagram in the README. */
export const StateName = {
	TitleScreen: "title-screen",
	Settings: "settings",
	Instructions: "instructions",
	AbilitySelect: "ability-select",
	RoundSetup: "round-setup",
	Play: "play",
	PostGame: "post-game",
	RoundEnd: "round-end",
};

/** Player states, from the Player Entity State Diagram in the README. */
export const PlayerStateName = {
	Idle: "idle",
	Walk: "walk",
	Jump: "jump",
	Fall: "fall",
	Death: "death",
	Eat: "eat",
	Throw: "throw",
	DeathLaser: "death-laser",
	Rock: "rock",
	RockThrow: "rock-throw",
	Spawn: "spawn",
};

/** Throw powers, run inside PlayerThrowState. */
export const ThrowStateName = {
	Grenade: "grenade",
	GrowRay: "grow-ray",
	ShrinkRay: "shrink-ray",
	Bow: "bow",
};

/** @type {AbilityTypes} */
export const AbilityType = {
	Grenade: "grenade",
	GrowRay: "grow-ray",
	ShrinkRay: "shrink-ray",
	Bow: "bow",
	DeathLaser: "death-laser",
	Rock: "rock",
	RockThrow: "rock-throw",
};

/** @type {PlatformShapes} */
export const PlatformShape = {
	Circle: "circle",
	RoundedRectangle: "rounded-rectangle",
};

/** The visual types a map can use. */
/** @type {Readonly<{ Ice: "ice", Grass: "grass" }>} */
export const MapType = {
	Ice: "ice",
	Grass: "grass",
};

/** How a player is controlled. */
export const InputDevice = /** @type {const} */ ({
	Keyboard: "keyboard",
	Gamepad: "gamepad",
	/** No input at all: the demo's dummy player. */
	None: "none",
});

/**
 * The values reference Matter's own event names, so don't change them.
 *
 * @see https://brm.io/matter-js/docs/classes/Engine.html#events
 */
export const EventName = {
	CollisionStart: "collisionStart",
	CollisionActive: "collisionActive",
	CollisionEnd: "collisionEnd",
	BeforeUpdate: "beforeUpdate",
	AfterUpdate: "afterUpdate",
};

/** Values for the canvas's CSS cursor. */
export const CursorName = {
	Default: "default",
	None: "none",
	Pointer: "pointer",
};

export const FontName = {
	Menu: "Bopl Menu",
};

/** Sprite sheets, straight from assets/BOPL_HOLY_GRAIL/Assets/Texture2D/. */
export const ImageName = {
	TitleClouds: "title-clouds",
	AbilityIcons: "ability-icons",
	BoplPortrait: "bopl-portrait",
	SelectGrass: "select-grass",
	SelectComponents: "select-components",
	EmotingCharacters: "emoting-characters",
	MediumCapsule: "medium-capsule",
	Cursor: "cursor",
	InputIcons: "input-icons",
	Sky: "sky",
	CloudySky: "cloudy-sky",
	Water: "water",
	PlayerIdle: "player-idle",
	PlayerWalk: "player-walk",
	PlayerTurn: "player-turn",
	PlayerJumpFall: "player-jump-fall",
	PlayerFallLoop: "player-fall-loop",
	PlayerLand: "player-land",
	PlayerSpawn: "player-spawn",
	PlayerDeath: "player-death",
	DeathBackground: "death-background",
	GrenadeThrowAir: "grenade-throw-air",
	GrenadeThrowGround: "grenade-throw-ground",
	GrenadeThrowUp: "grenade-throw-up",
	Grenade: "grenade",
	Explosion: "explosion",
	WaterSplash: "water-splash",
	MachoSmoke: "macho-smoke",
	WaterFoam: "water-foam",
	SkyClouds: "sky-clouds",
	Ray: "ray",
	Eat: "eat",
	Bow: "bow",
	LaserAir: "laser-air",
	LaserGround: "laser-ground",
	LaserHit: "laser-hit",
	LaserOrb: "laser-orb",
	Rock: "rock",
	RockThrow: "rock-throw",
	Boulder0: "boulder-0",
	Boulder1: "boulder-1",
	Boulder2: "boulder-2",
	Boulder3: "boulder-3",
	Boulder4: "boulder-4",
	WinnerTriangle: "winner-triangle",
	WinnerBopl: "winner-bopl",
	DrawBopls: "draw-bopls",
	ScoreBanner: "score-banner",
	PlatformLong: "platform-long",
	PlatformBlock: "platform-block",
	PlatformCircle: "platform-circle",
	PlatformSmall: "platform-small",
	PlatformGrassLong: "platform-grass-long",
	PlatformGrassSmall: "platform-grass-small",
	PlatformGrassCircle: "platform-grass-circle",
	IceBlock: "ice-block",
	IceBlockBig: "ice-block-big",
	Icebergs: "icebergs",
	AuroraMask: "aurora-mask",
	AnimatedGrass: "animated-grass",
};

export const SoundName = {
	Accept: "accept-1",
	AcceptReverse: "accept-reverse-1",
	BeamChargeup: "beam-chargeup-1",
	BeamLoopLow: "beam-loop-low-1",
	Bonus2: "bonus-2-1",
	Bite: "bite-1",
	BowShot: "bow-shot-1",
	BowDraw: "bow-draw-1",
	ArrowImpact: "arrow-impact-1",
	Collect5: "collect-5-1",
	Death: "death-1",
	FastLowWhoosh: "fast-low-whoosh-1",
	GrenadeExplosion: "grenade-explosion-1",
	GrenadeThrow: "grenade-throw-1",
	Jump: "jump-1",
	Land: "land-1",
	MenuClickLoud: "menu-click-loud-1",
	MenuTap: "menu-tap-1",
	RetroConfirm: "retro-confirm-1",
	RockTransform: "rock-transform-1",
	Spawn: "spawn-1",
	RayShot: "ray-shot-1",
	RayReload: "ray-reload-1",
	RayHit: "ray-hit-1",
	WaterSplash: "water-splash-1",
	RockPickup: "rock-pickup-1",
	Swallow: "swallow-1",
};

/**
 * Music identifiers; their files live in the extracted Bopl audio folder.
 *
 * @type {Record<string, string>}
 */
export const MusicName = {
	FriendshipIntro: "friendship-intro",
	FriendshipLoop: "friendship-loop",
	TheBoplIntro: "the-bopl-intro",
	TheBoplLoop: "the-bopl-loop",
	PumpItUpIntro: "pump-it-up-intro",
	PumpItUpLoop: "pump-it-up-loop",
	LightningCruiserIntro: "lightning-cruiser-intro",
	LightningCruiserLoop: "lightning-cruiser-loop",
	DontGetHitIntro: "dont-get-hit-intro",
	DontGetHitLoop: "dont-get-hit-loop",
	BattleBlobsIntro: "battle-blobs-intro",
	BattleBlobsLoop: "battle-blobs-loop",
};
