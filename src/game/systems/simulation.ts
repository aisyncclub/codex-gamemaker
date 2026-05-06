import { ENEMY_KINDS, UPGRADES } from '../data/content';
import { PLAYER, PROGRESSION, WEAPON, WORLD } from '../data/balance';
import { DEFAULT_GAME_CONFIG, getDifficulty, type GameConfig } from '../config/gameConfig';
import type {
  Enemy,
  GameEvent,
  GameState,
  InputState,
  Projectile,
  UpgradeChoice,
  Vec2,
} from './types';

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

const normalize = (x: number, y: number): Vec2 => {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
};

export const createGameState = (config: GameConfig = DEFAULT_GAME_CONFIG): GameState => ({
  config,
  status: 'ready',
  elapsed: 0,
  wave: 1,
  score: 0,
  kills: 0,
  world: WORLD,
  player: {
    x: PLAYER.startX,
    y: PLAYER.startY,
    radius: PLAYER.radius,
    hp: PLAYER.maxHp * getDifficulty(config.difficulty).playerHpMultiplier,
    maxHp: PLAYER.maxHp * getDifficulty(config.difficulty).playerHpMultiplier,
    speed: PLAYER.speed * getDifficulty(config.difficulty).playerSpeedMultiplier,
    invuln: 0,
    level: 1,
    xp: 0,
    xpToNext: PROGRESSION.baseXpToNext,
    projectileCount: 1,
    orbitCount: 2,
    cooldownBonus: 0,
    damageMultiplier: 1,
    pickupRange: 150,
  },
  enemies: [],
  projectiles: [],
  pickups: [],
  events: [],
  upgradeChoices: [],
  spawnTimer: 0,
  shotTimer: 0.2,
  burstCooldown: 0,
  orbitAngle: 0,
  orbitHits: {},
  nextId: 1,
});

export const startGame = (state: GameState) => {
  if (state.status === 'ready') state.status = 'running';
};

export const togglePause = (state: GameState) => {
  if (state.status === 'running') state.status = 'paused';
  else if (state.status === 'paused') state.status = 'running';
};

export const chooseUpgrade = (state: GameState, id: string) => {
  const upgrade = UPGRADES.find((item) => item.id === id);
  if (!upgrade || state.status !== 'levelup') return;
  upgrade.apply(state);
  state.upgradeChoices = [];
  state.status = 'running';
};

export const updateGame = (
  state: GameState,
  input: InputState,
  dt: number,
): GameEvent[] => {
  state.events = [];
  if (state.status !== 'running') return state.events;

  const step = Math.min(dt, 0.05);
  state.elapsed += step;
  state.wave = Math.max(1, Math.floor(state.elapsed / 18) + 1);
  state.player.invuln = Math.max(0, state.player.invuln - step);
  state.burstCooldown = Math.max(0, state.burstCooldown - step);
  state.orbitAngle += step * (2.2 + state.player.orbitCount * 0.08);

  updatePlayer(state, input, step);
  spawnEnemies(state, step);
  updateEnemies(state, step);
  updateWeapons(state, input, step);
  updatePickups(state, step);
  cleanup(state);

  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.status = 'gameover';
  }

  return state.events;
};

const updatePlayer = (state: GameState, input: InputState, dt: number) => {
  const move = normalize(input.moveX, input.moveY);
  const active = Math.hypot(input.moveX, input.moveY) > 0.01;
  if (active) {
    state.player.x += move.x * state.player.speed * dt;
    state.player.y += move.y * state.player.speed * dt;
  }
  state.player.x = clamp(
    state.player.x,
    state.player.radius,
    state.world.width - state.player.radius,
  );
  state.player.y = clamp(
    state.player.y,
    state.player.radius,
    state.world.height - state.player.radius,
  );
};

const spawnEnemies = (state: GameState, dt: number) => {
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;

  const difficulty = getDifficulty(state.config.difficulty);
  const cadence = clamp(1.05 - state.wave * 0.06, 0.22, 1.05) / difficulty.spawnMultiplier;
  state.spawnTimer = cadence;
  const count = 1 + Math.floor(state.wave / 3);

  for (let i = 0; i < count; i += 1) {
    const rank = clamp(
      Math.floor(Math.random() * Math.min(ENEMY_KINDS.length, 2 + state.wave)),
      0,
      ENEMY_KINDS.length - 1,
    );
    const kind = ENEMY_KINDS[rank];
    const angle = Math.random() * Math.PI * 2;
    const distanceFromPlayer = 620 + Math.random() * 260;
    const x = clamp(
      state.player.x + Math.cos(angle) * distanceFromPlayer,
      60,
      state.world.width - 60,
    );
    const y = clamp(
      state.player.y + Math.sin(angle) * distanceFromPlayer,
      60,
      state.world.height - 60,
    );
    const hpScale = (1 + (state.wave - 1) * 0.14) * difficulty.enemyHpMultiplier;
    state.enemies.push({
      id: state.nextId++,
      kindId: kind.id,
      name: kind.name,
      frame: kind.frame,
      x,
      y,
      radius: kind.radius,
      hp: kind.hp * hpScale,
      maxHp: kind.hp * hpScale,
      speed: (kind.speed + Math.min(42, state.wave * 4)) * difficulty.enemySpeedMultiplier,
      damage: kind.damage * difficulty.enemyDamageMultiplier,
      xp: kind.xp,
      score: kind.score,
    });
  }
};

const updateEnemies = (state: GameState, dt: number) => {
  for (const enemy of state.enemies) {
    const dir = normalize(state.player.x - enemy.x, state.player.y - enemy.y);
    enemy.x += dir.x * enemy.speed * dt;
    enemy.y += dir.y * enemy.speed * dt;

    const touching = distance(enemy, state.player) < enemy.radius + state.player.radius;
    if (touching && state.player.invuln <= 0) {
      state.player.hp -= enemy.damage;
      state.player.invuln = PLAYER.invulnSeconds;
      state.events.push({ type: 'hurt', x: state.player.x, y: state.player.y });
    }
  }
};

const updateWeapons = (state: GameState, input: InputState, dt: number) => {
  state.shotTimer -= dt;
  if (state.shotTimer <= 0) {
    fireCoffee(state, input);
    state.shotTimer = Math.max(0.18, WEAPON.baseCooldown - state.player.cooldownBonus);
  }

  if (input.burst && state.burstCooldown <= 0) {
    fireBurst(state);
    state.burstCooldown = WEAPON.burstCooldown;
  }

  for (const projectile of state.projectiles) {
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    projectile.life -= dt;
    for (const enemy of state.enemies) {
      if (projectile.hits.has(enemy.id)) continue;
      if (distance(projectile, enemy) > projectile.radius + enemy.radius) continue;
      projectile.hits.add(enemy.id);
      enemy.hp -= projectile.damage;
      projectile.pierce -= 1;
      state.events.push({ type: 'hit', x: enemy.x, y: enemy.y });
      if (projectile.pierce < 0) projectile.life = 0;
    }
  }

  applyOrbitDamage(state, dt);
  resolveKills(state);
};

const fireCoffee = (state: GameState, input: InputState) => {
  const target = findTarget(state, input);
  const base = Math.atan2(target.y - state.player.y, target.x - state.player.x);
  const count = state.player.projectileCount;
  const spread = count === 1 ? 0 : 0.18;
  for (let i = 0; i < count; i += 1) {
    const offset = (i - (count - 1) / 2) * spread;
    const angle = base + offset;
    state.projectiles.push({
      id: state.nextId++,
      x: state.player.x,
      y: state.player.y,
      vx: Math.cos(angle) * WEAPON.projectileSpeed,
      vy: Math.sin(angle) * WEAPON.projectileSpeed,
      radius: WEAPON.projectileRadius,
      damage:
        WEAPON.baseDamage *
        state.player.damageMultiplier *
        getDifficulty(state.config.difficulty).weaponDamageMultiplier,
      life: WEAPON.projectileLife,
      pierce: Math.floor(state.player.level / 4),
      hits: new Set<number>(),
    });
  }
  state.events.push({ type: 'shot', x: state.player.x, y: state.player.y });
};

const findTarget = (state: GameState, input: InputState): Vec2 => {
  const nearest = state.enemies.reduce<Enemy | undefined>((best, enemy) => {
    if (!best) return enemy;
    return distance(enemy, state.player) < distance(best, state.player) ? enemy : best;
  }, undefined);
  if (nearest) return nearest;
  if (typeof input.aimX === 'number' && typeof input.aimY === 'number') {
    return { x: input.aimX, y: input.aimY };
  }
  return { x: state.player.x + 1, y: state.player.y };
};

const fireBurst = (state: GameState) => {
  const count = 18;
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count;
    state.projectiles.push({
      id: state.nextId++,
      x: state.player.x,
      y: state.player.y,
      vx: Math.cos(angle) * (WEAPON.projectileSpeed * 0.88),
      vy: Math.sin(angle) * (WEAPON.projectileSpeed * 0.88),
      radius: WEAPON.projectileRadius + 4,
      damage:
        WEAPON.baseDamage *
        1.35 *
        state.player.damageMultiplier *
        getDifficulty(state.config.difficulty).weaponDamageMultiplier,
      life: 0.9,
      pierce: 1,
      hits: new Set<number>(),
    });
  }
  state.events.push({ type: 'burst', x: state.player.x, y: state.player.y });
};

const applyOrbitDamage = (state: GameState, dt: number) => {
  for (const key of Object.keys(state.orbitHits)) {
    state.orbitHits[Number(key)] -= dt;
    if (state.orbitHits[Number(key)] <= 0) delete state.orbitHits[Number(key)];
  }

  const orbiters = getOrbitPositions(state);
  for (const enemy of state.enemies) {
    if (state.orbitHits[enemy.id] && state.orbitHits[enemy.id] > 0) continue;
    const touched = orbiters.some(
      (orbiter) => distance(orbiter, enemy) < enemy.radius + WEAPON.projectileRadius,
    );
    if (!touched) continue;
    enemy.hp -=
      WEAPON.orbitDamage *
      state.player.damageMultiplier *
      getDifficulty(state.config.difficulty).weaponDamageMultiplier;
    state.orbitHits[enemy.id] = WEAPON.orbitCooldown;
    state.events.push({ type: 'hit', x: enemy.x, y: enemy.y });
  }
};

export const getOrbitPositions = (state: GameState): Vec2[] => {
  return Array.from({ length: state.player.orbitCount }, (_, index) => {
    const angle = state.orbitAngle + (Math.PI * 2 * index) / state.player.orbitCount;
    return {
      x: state.player.x + Math.cos(angle) * WEAPON.orbitRadius,
      y: state.player.y + Math.sin(angle) * WEAPON.orbitRadius,
    };
  });
};

const resolveKills = (state: GameState) => {
  const dead = state.enemies.filter((enemy) => enemy.hp <= 0);
  for (const enemy of dead) {
    state.kills += 1;
    state.score += enemy.score;
    state.pickups.push({
      id: state.nextId++,
      x: enemy.x,
      y: enemy.y,
      radius: 16,
      xp: enemy.xp,
    });
    state.events.push({ type: 'kill', x: enemy.x, y: enemy.y, name: enemy.name });
  }
  state.enemies = state.enemies.filter((enemy) => enemy.hp > 0);
};

const updatePickups = (state: GameState, dt: number) => {
  for (const pickup of state.pickups) {
    const dist = distance(pickup, state.player);
    if (dist < state.player.pickupRange) {
      const dir = normalize(state.player.x - pickup.x, state.player.y - pickup.y);
      pickup.x += dir.x * 460 * dt;
      pickup.y += dir.y * 460 * dt;
    }
    if (dist < pickup.radius + state.player.radius) {
      state.player.xp += pickup.xp;
      pickup.xp = 0;
      state.events.push({ type: 'pickup', x: pickup.x, y: pickup.y });
    }
  }
  state.pickups = state.pickups.filter((pickup) => pickup.xp > 0);
  while (state.player.xp >= state.player.xpToNext && state.status === 'running') {
    state.player.xp -= state.player.xpToNext;
    state.player.level += 1;
    state.player.xpToNext += PROGRESSION.xpGrowth + state.player.level;
    state.upgradeChoices = drawUpgradeChoices(state.player.level);
    state.status = 'levelup';
    state.events.push({ type: 'levelup' });
  }
};

const drawUpgradeChoices = (level: number): UpgradeChoice[] => {
  const offset = level % UPGRADES.length;
  return [0, 1, 2].map((index) => {
    const upgrade = UPGRADES[(offset + index * 2) % UPGRADES.length];
    return {
      id: upgrade.id,
      title: upgrade.title,
      description: upgrade.description,
    };
  });
};

const cleanup = (state: GameState) => {
  state.projectiles = state.projectiles.filter(
    (projectile: Projectile) =>
      projectile.life > 0 &&
      projectile.x > -100 &&
      projectile.y > -100 &&
      projectile.x < state.world.width + 100 &&
      projectile.y < state.world.height + 100,
  );
};
