// Progression rules ported 1:1 from the original Player.cs / Unit.cs.
// Pure functions — no Phaser or DOM dependencies, covered by test/.

export const START_LEVEL = 1;
export const BASE_HEALTH = 100;
export const HEALTH_PER_LEVEL = 29;
export const STARTING_MONEY = 100;
export const STARTING_FIRE_INTERVAL = 0.25; // seconds between shots
export const BASE_SPEED_TICKS = 3; // px per movement tick in the original
export const TICK_SECONDS = 0.015; // movement tick length in the original

// XP needed to reach the NEXT level from `level` (Player.LevelUp).
export function xpForNextLevel(level) {
  return 101 * level * level + 91;
}

// Base damage at a level, before item bonuses (Player.UpdateDmg).
export function baseDamageAt(level) {
  return level + 3;
}

// Shot range in px at a level, before item bonuses. Same sqrt growth as
// Player.UpdateRange, but the base is 200 instead of 100: the original
// 126px fizzle reads as broken shots at 720p (enemies engage far beyond
// it), so the remake doubles the reach (documented rebalance).
export function rangeAt(level) {
  return Math.floor(Math.sqrt(level * 0.8) * 30) + 200;
}

// Max HP at a level: 100 base + 29 per level-up, incl. the first (Player ctor).
export function maxHealthAt(level) {
  return BASE_HEALTH + HEALTH_PER_LEVEL * level;
}

// Movement speed in px/second. The original moved N px every 15ms tick.
export function speedPxPerSecond(speedTicks) {
  return speedTicks / TICK_SECONDS;
}

// Damage of one player bullet (Player.Fire).
export function bulletDamage(level, bonusDamage) {
  return Math.floor(Math.sqrt(level) * 5) + bonusDamage + baseDamageAt(level);
}

// Seconds between shots given owned fire-rate multipliers (Player.getFiringSpeed).
export function fireInterval(fireSpeedAmplifiers) {
  let interval = STARTING_FIRE_INTERVAL;
  for (const amp of fireSpeedAmplifiers) {
    if (amp > 0.1) interval /= amp;
  }
  return interval;
}

// XP gained from a kill, including item XP amplifiers (Player.GetExperienceAndMoney).
export function xpGain(dropExp, expAmplifiers) {
  let total = dropExp;
  for (const amp of expAmplifiers) {
    total += Math.floor(dropExp * amp);
  }
  return total;
}
