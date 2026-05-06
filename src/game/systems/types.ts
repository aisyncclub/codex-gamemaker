import type { GameConfig } from '../config/gameConfig';

export type GameStatus = 'ready' | 'running' | 'paused' | 'levelup' | 'gameover';

export type Vec2 = {
  x: number;
  y: number;
};

export type EnemyKind = {
  id: string;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  xp: number;
  score: number;
  frame: string;
};

export type Enemy = {
  id: number;
  kindId: string;
  name: string;
  frame: string;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xp: number;
  score: number;
};

export type Projectile = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  pierce: number;
  hits: Set<number>;
};

export type Pickup = {
  id: number;
  x: number;
  y: number;
  radius: number;
  xp: number;
};

export type Player = {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  invuln: number;
  level: number;
  xp: number;
  xpToNext: number;
  projectileCount: number;
  orbitCount: number;
  cooldownBonus: number;
  damageMultiplier: number;
  pickupRange: number;
};

export type Upgrade = {
  id: string;
  title: string;
  description: string;
  apply: (state: GameState) => void;
};

export type UpgradeChoice = Pick<Upgrade, 'id' | 'title' | 'description'>;

export type InputState = {
  moveX: number;
  moveY: number;
  aimX?: number;
  aimY?: number;
  burst: boolean;
};

export type GameEvent =
  | { type: 'shot'; x: number; y: number }
  | { type: 'hit'; x: number; y: number }
  | { type: 'kill'; x: number; y: number; name: string }
  | { type: 'pickup'; x: number; y: number }
  | { type: 'hurt'; x: number; y: number }
  | { type: 'levelup' }
  | { type: 'burst'; x: number; y: number };

export type GameState = {
  config: GameConfig;
  status: GameStatus;
  elapsed: number;
  wave: number;
  score: number;
  kills: number;
  player: Player;
  enemies: Enemy[];
  projectiles: Projectile[];
  pickups: Pickup[];
  events: GameEvent[];
  upgradeChoices: UpgradeChoice[];
  world: { width: number; height: number };
  spawnTimer: number;
  shotTimer: number;
  burstCooldown: number;
  orbitAngle: number;
  orbitHits: Record<number, number>;
  nextId: number;
};
