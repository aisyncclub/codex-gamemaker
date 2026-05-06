export const WORLD = {
  width: 3200,
  height: 2000,
};

export const PLAYER = {
  startX: WORLD.width / 2,
  startY: WORLD.height / 2,
  radius: 34,
  maxHp: 120,
  speed: 250,
  invulnSeconds: 0.55,
};

export const WEAPON = {
  baseCooldown: 0.58,
  baseDamage: 22,
  projectileSpeed: 560,
  projectileLife: 1.45,
  projectileRadius: 22,
  orbitRadius: 92,
  orbitDamage: 13,
  orbitCooldown: 0.46,
  burstCooldown: 8,
};

export const PROGRESSION = {
  baseXpToNext: 10,
  xpGrowth: 6,
};
