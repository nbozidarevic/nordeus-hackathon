// Pure game-feel tuning: trauma math, hit-stop counting, damage-number pool
// slots, and the combat animation table ported from the original XNA code.
// No Phaser here, so web/test/fx.test.js covers this file directly.

/** Trauma drained per second; a full 1.0 shake lasts ~0.6s. */
export const TRAUMA_DECAY_RATE = 1.6;

/** Camera offset in px at full trauma. */
export const MAX_SHAKE_PX = 14;

/** Longest single hit-stop; longer freezes feel like a hitch, not a punch. */
export const HIT_STOP_MAX_MS = 250;

/** Live floating damage numbers before the oldest is recycled. */
export const MAX_DAMAGE_NUMBERS = 20;

/** Damage-number rise speed (px/s) and lifetime (s). */
export const DAMAGE_RISE_PX_S = 70;
export const DAMAGE_LIFETIME_S = 0.9;

/**
 * Decay trauma over dt seconds, clamped to [0, 1].
 * Original-feel note: linear decay with quadratic application (see below).
 */
export function traumaAfter(trauma, dt, rate = TRAUMA_DECAY_RATE) {
  return Math.min(1, Math.max(0, trauma - rate * dt));
}

/**
 * Camera offset magnitude for a trauma value. Quadratic falloff keeps small
 * hits subtle and big hits punchy.
 */
export function shakeMagnitude(trauma, maxPx = MAX_SHAKE_PX) {
  const t = Math.min(1, Math.max(0, trauma));
  return maxPx * t * t;
}

/**
 * Clamp a requested hit-stop to a sane range (0..HIT_STOP_MAX_MS).
 */
export function clampHitStopMs(ms) {
  if (!Number.isFinite(ms)) return 0;
  return Math.min(HIT_STOP_MAX_MS, Math.max(0, ms));
}

/**
 * Reference counter for hit-stop freezes. Pure so the pause-ownership rules
 * are testable; Juice owns the scene clock that calls release().
 */
export class HitStopCounter {
  constructor() {
    this.depth = 0;
  }

  /** One more freeze request; true when the caller must pause the world. */
  request() {
    this.depth += 1;
    return this.depth === 1;
  }

  /** One freeze expired; true when the caller may resume the world. */
  release() {
    this.depth = Math.max(0, this.depth - 1);
    return this.depth === 0;
  }
}

/**
 * Pick a pool slot: first inactive index wins, else the oldest active index
 * (caller recycles it). entries: [{ active: bool, age: number }].
 * Returns -1 when the pool is empty.
 */
export function evictIndex(entries) {
  let oldest = -1;
  let oldestAge = -Infinity;
  for (let i = 0; i < entries.length; i++) {
    if (!entries[i].active) return i;
    if (entries[i].age > oldestAge) {
      oldestAge = entries[i].age;
      oldest = i;
    }
  }
  return oldest;
}

// ---------------------------------------------------------------------------
// Combat animation table. Ported 1:1 from the XNA constructors:
//
//   Player.cs        idle row 0: 11 frames @0.10s; fire row 1: 31 frames @0.08s
//                    (InGameScreen swaps iFrameOffsetY 0 <-> 50 on mouse state)
//   FourWayCreep.cs  8 frames @0.15s
//   CloudCreep.cs    12 frames @0.15s
//   BladeCreep.cs    30 frames @0.01s
//   Tower.cs         15 frames @default 0.02s (InGameScreen passes FrameCount 15)
//   Barrack.cs       16 frames @0.10s (main barracks keeps 1 static frame)
//
// Phaser frameRate is frames/second, so rate = 1 / FrameLength. start/end are
// inclusive Phaser frame indices into the BootScene spritesheets.
// ---------------------------------------------------------------------------

export const ANIM_TABLE = {
  'player-idle': { texture: 'player', frameWidth: 50, frameHeight: 50, start: 0, end: 10, frameRate: 10, repeat: -1 },
  'player-fire': { texture: 'player', frameWidth: 50, frameHeight: 50, start: 35, end: 65, frameRate: 12.5, repeat: -1 },
  'fourway-idle': { texture: 'creep-fourway', frameWidth: 50, frameHeight: 50, start: 0, end: 7, frameRate: 100 / 15, repeat: -1 },
  'cloud-idle': { texture: 'creep-cloud', frameWidth: 70, frameHeight: 70, start: 0, end: 11, frameRate: 100 / 15, repeat: -1 },
  'blade-idle': { texture: 'creep-blade', frameWidth: 100, frameHeight: 100, start: 0, end: 29, frameRate: 100, repeat: -1 },
  'tower-idle': { texture: 'tower', frameWidth: 160, frameHeight: 160, start: 0, end: 14, frameRate: 50, repeat: -1 },
  'tower-main-idle': { texture: 'tower-main', frameWidth: 160, frameHeight: 160, start: 0, end: 14, frameRate: 50, repeat: -1 },
  'barracks-idle': { texture: 'barracks', frameWidth: 244, frameHeight: 244, start: 0, end: 15, frameRate: 10, repeat: -1 },
};

/** Idle anim key per sprite kind for playIdle/stopToIdle. */
export const IDLE_ANIM_FOR_KIND = {
  player: 'player-idle',
  fourway: 'fourway-idle',
  cloud: 'cloud-idle',
  blade: 'blade-idle',
  tower: 'tower-idle',
  'tower-main': 'tower-main-idle',
  barracks: 'barracks-idle',
};

/** Measured PNG sizes of the original 2013 sheets (web/assets/sprites). */
export const SHEET_DIMS = {
  player: { w: 1750, h: 100 },
  'creep-fourway': { w: 400, h: 50 },
  'creep-cloud': { w: 840, h: 70 },
  'creep-blade': { w: 3000, h: 100 },
  tower: { w: 2400, h: 160 },
  'tower-main': { w: 2400, h: 160 },
  barracks: { w: 3905, h: 244 },
};

/**
 * Validate every table entry against sheet dims: frame range inside the grid,
 * positive rate, non-negative start. Returns an array of error strings
 * (empty = valid) so tests can assert exact failures.
 */
export function validateAnimTable(table = ANIM_TABLE, dims = SHEET_DIMS) {
  const errors = [];
  for (const [key, entry] of Object.entries(table)) {
    const sheet = dims[entry.texture];
    if (!sheet) {
      errors.push(`${key}: unknown texture ${entry.texture}`);
      continue;
    }
    const cols = Math.floor(sheet.w / entry.frameWidth);
    const rows = Math.floor(sheet.h / entry.frameHeight);
    const total = cols * rows;
    if (!Number.isInteger(entry.start) || entry.start < 0) {
      errors.push(`${key}: bad start ${entry.start}`);
    }
    if (!Number.isInteger(entry.end) || entry.end < entry.start) {
      errors.push(`${key}: bad end ${entry.end}`);
    }
    if (entry.end >= total) {
      errors.push(`${key}: end ${entry.end} exceeds ${total} frames`);
    }
    if (!(entry.frameRate > 0)) {
      errors.push(`${key}: bad frameRate ${entry.frameRate}`);
    }
  }
  return errors;
}
