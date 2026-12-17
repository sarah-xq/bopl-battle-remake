// Every typedef used by more than one file goes in here, so the whole game
// shares one definition. A typedef only one file uses can stay in that file.

import type GraphicValue from "@lib/Graphic.js";
import type Sprite from "@lib/Sprite.js";
import type GameObjectBase from "./entities/GameObject.js";
import type PlayerEntity from "./entities/Player.js";
import type PlatformEntity from "./entities/platforms/Platform.js";
import type ProjectileEntity from "./entities/projectiles/Projectile.js";
import type AbilityObject from "./objects/Ability.js";
import type ArenaObject from "./objects/Arena.js";

declare global {
	// Loaded by the <script> tag in index.html rather than imported.
	// biome-ignore lint/suspicious/noExplicitAny: this copy of Matter ships without types.
	const Matter: any;

	// Runtime class aliases used by JSDoc across the application.
	type Ability = AbilityObject;
	type Arena = ArenaObject;
	type GameObject = GameObjectBase;
	type GameSprite = Sprite;
	type Graphic = GraphicValue;
	type Platform = PlatformEntity;
	type Player = PlayerEntity;
	type Projectile = ProjectileEntity;

	/** A position in pixels. */
	type Point = {
		x: number;
		y: number;
	};

	/** A Matter.js body plus the game object wrapped around it. */
	type MatterBody = {
		id: number;
		position: Point;
		velocity: Point;
		/** How fast it turns, in radians per physics step. */
		angularVelocity: number;
		force: Point;
		constraintImpulse: Point & { angle: number };
		vertices: Point[];
		parts: MatterBody[];
		parent: MatterBody;
		angle: number;
		speed: number;
		angularSpeed: number;
		mass: number;
		inertia: number;
		density: number;
		restitution: number;
		friction: number;
		frictionAir: number;
		isStatic: boolean;
		isSensor: boolean;
		bounds: { min: Point; max: Point };
		/** Set on circles; 0 or null on every other shape. */
		circleRadius?: number | null;
		entity?: GameObject;
		collisionFilter: { category: number; mask: number; group: number };
	};

	/** A one-off effect the arena plays until it's done, like a splash. */
	type ArenaEffect = {
		readonly isDone: boolean;
		update(dt: number): void;
		render(context: CanvasRenderingContext2D): void;
	};

	/** The pair of bodies in one Matter collision. */
	type MatterPair = {
		bodyA: MatterBody;
		bodyB: MatterBody;
		isActive: boolean;
		/** Whether either body is a sensor, so nothing is pushed apart. */
		isSensor: boolean;
		collision: { normal: Point; depth: number };
	};

	/** What Matter sends when bodies start, keep, or stop colliding. */
	type MatterCollisionEvent = {
		pairs: readonly MatterPair[];
	};

	/** One frame's rectangle on a sprite sheet, used by Sprite.loadByConfig(). */
	type SpriteFrameDefinition = {
		readonly x: number;
		readonly y: number;
		readonly width: number;
		readonly height: number;
	};

	/** A sprite frame that knows where it's drawn from, around a body's centre. */
	type AnchoredFrame = SpriteFrameDefinition & { readonly offset: Point };

	/** One animation's frames and the image they're cut from, from config/sprites.js. */
	type SpriteSheet = {
		/** An ImageName. */
		readonly image: string;
		/** Art pixels per Unity unit, from the sprite metadata. */
		readonly pixelsPerUnit: number;
		readonly frames: readonly AnchoredFrame[];
	};

	type PlatformShapes = {
		readonly Circle: "circle";
		readonly RoundedRectangle: "rounded-rectangle";
	};

	type AbilityTypes = {
		readonly Grenade: "grenade";
		readonly GrowRay: "grow-ray";
		readonly ShrinkRay: "shrink-ray";
		readonly Bow: "bow";
		readonly DeathLaser: "death-laser";
		readonly Rock: "rock";
		readonly RockThrow: "rock-throw";
	};

	type PlatformShapeName = PlatformShapes[keyof PlatformShapes];
	type MapTypeName = "ice" | "grass";
	type PlatformThemeName = MapTypeName | "snow" | "default";
	type AbilityTypeName = AbilityTypes[keyof AbilityTypes];

	/**
	 * One platform in a map. Circles use `radius`; rounded rectangles use
	 * `width` and `height` (leave out `height` for a square).
	 */
	type MapPlatform = {
		readonly shape: PlatformShapeName;
		readonly image?: string;
		readonly x: number;
		readonly y: number;
		readonly width?: number;
		readonly height?: number;
		readonly radius?: number;
		readonly angle?: number;
	};

	/** One map: its type, background, platforms, and player spawn points. */
	type MapDefinition = {
		readonly name: string;
		readonly type: MapTypeName;
		readonly background: string;
		readonly platforms: readonly MapPlatform[];
		readonly spawns: readonly Point[];
	};

	/** What activating an ability does, from config/abilities.js. */
	type AbilityDefinition = {
		readonly stateName: string;
		/** For throw abilities, which power runs inside PlayerThrowState. */
		readonly throwStateName?: string;
		readonly cooldown: number;
	};

	/** One player who joined in AbilitySelectState, and what they picked. */
	type PlayerSlot = {
		readonly index: number;
		readonly colour: string;
		readonly abilities: readonly AbilityTypeName[];
	} & (
		| { readonly inputDevice: "gamepad"; readonly gamepadIndex: number }
		| {
				readonly inputDevice: "keyboard" | "none";
				readonly gamepadIndex?: never;
		  }
	);

	/** What carries over from round to round in a match. */
	type MatchProps = {
		readonly players: readonly PlayerSlot[];
		/** Round wins, by player index. */
		readonly scores: readonly number[];
		readonly mapIndex: number;
		readonly outgoingArena?: Arena;
	};

	/** The round in play, built by RoundSetupState. */
	type PlayProps = MatchProps & {
		readonly arena: Arena;
	};

	type RoundEndProps = PlayProps & {
		/** Indexes of the players still standing; empty for a draw. */
		readonly winners: readonly number[];
	};

	/** Which throw power PlayerThrowState runs. */
	type ThrowProps = {
		/** A ThrowStateName. */
		readonly throwStateName: string;
		/** Ability slot that activated the power. */
		readonly abilitySlot?: number;
	};

	/** The supporting platform and ability slot used by Rock Throw. */
	type RockThrowProps = {
		readonly sourcePlatform: Platform;
		readonly abilitySlot?: number;
	};

	/** Where a clickable button sits on screen. */
	type ButtonArea = {
		readonly x: number;
		readonly y: number;
		readonly width: number;
		readonly height: number;
	};

	/** How renderOutlinedText() draws its text. It's centred unless this says otherwise. */
	type OutlinedTextStyle = {
		readonly size: number;
		readonly lineWidth: number;
		readonly align?: CanvasTextAlign;
		readonly baseline?: CanvasTextBaseline;
	};

	/** How renderMenuText() draws a title screen label. */
	type MenuTextStyle = {
		readonly size: number;
		readonly fill: string;
		readonly letterSpacing?: number;
		readonly stretch?: number;
		readonly weight?: number;
		readonly squish?: number;
		/** A colour to outline each letter in, like the winner screen's black edge. */
		readonly outline?: string;
		/** How far the outline reaches past the letter, in pixels. */
		readonly outlineWidth?: number;
	};

	/** One title screen button: its label, its pill and its text style. */
	type MenuButtonStyle = {
		readonly label: string;
		readonly area: ButtonArea;
		readonly fontSize: number;
		readonly letterSpacing: number;
		readonly lineWidth: number;
		readonly stretch: number;
		readonly weight: number;
		readonly squish: number;
	};
}
