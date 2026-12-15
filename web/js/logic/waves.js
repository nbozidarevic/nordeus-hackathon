// Wave / spawn rules and building layouts ported from the original
// Barrack.cs, Tower.cs and InGameScreen.InitializeBuildings.
// Pure data + functions — no Phaser or DOM dependencies, covered by test/.
import { BARRACK_PATHS } from './paths.js';
import { MODES } from './modes.js';

// --- Spawn rules (Barrack.cs) ---
export const SPAWN_PER_WAVE = 7; // SpawnCreeps(7, center, 100)
export const SPAWN_INTERVAL_S = 15.0; // fSpawnDelay
export const SPAWN_RADIUS = 100; // scatter radius around the barrack center
export const MAX_CREEPS = 100; // InGameScreen.MaxNumberOfCreeps

// Round-robin spawn order: i % 3 → FourWay, Cloud, Blade (Barrack.SpawnCreeps).
export const CREEP_TYPES = ['fourway', 'cloud', 'blade'];

export function creepTypeFor(spawnIndex) {
  return CREEP_TYPES[spawnIndex % CREEP_TYPES.length];
}

// Full composition of one spawn wave (default 7 creeps).
export function waveComposition(count = SPAWN_PER_WAVE) {
  return Array.from({ length: count }, (_, i) => creepTypeFor(i));
}

// A barrack only spawns while the global creep count is below the cap.
export function shouldSpawn(creepCount) {
  return creepCount < MAX_CREEPS;
}

// Rebalance vs the original (which spawns instantly): quest holds the
// first wave so a new player survives the opening; rush keeps the
// instant onslaught (the player starts at 500 HP with free items).
export const QUEST_FIRST_WAVE_DELAY_S = 10;
export const RUSH_FIRST_WAVE_DELAY_S = 0;

// How many creeps a barrack may add without breaking the global cap.
export function spawnableCount(creepCount, count = SPAWN_PER_WAVE) {
  return Math.max(0, Math.min(count, MAX_CREEPS - creepCount));
}

// Gentle time ramp (remake difficulty): waves grow from 7 to 10 over the
// first six minutes so long runs keep pressing. elapsedSeconds counts up.
export function waveSizeAt(elapsedSeconds) {
  return SPAWN_PER_WAVE + Math.min(3, Math.floor(Math.max(0, elapsedSeconds) / 120));
}

// Fair share of free cap slots per firing barrack. All timers fire on the
// same frame, so without this the first-listed barrack eats every freed
// slot once the 100-creep cap binds (later barracks starve). Zero when
// nothing is free; callers also clamp by the live global count.
export function slotBudget(freeSlots, firingCount) {
  if (!(firingCount > 0)) return 0;
  return Math.ceil(Math.max(0, freeSlots) / firingCount);
}

// --- Tower tuning (Tower.cs) ---
// NOTE: the `15` in `new Tower(..., 15)` is the animation FrameCount, not the
// range — Tower.cs hardcodes Range = 300 and fires every 0.15s. Those are the
// values ported here.
export const TOWER_RANGE_PX = 300;
export const TOWER_FIRE_INTERVAL_S = 0.15;
export const TOWER_SHOT_RANGE_PX = 5000; // enemy tower projectiles (Tower.Fire)
export const TOWER_SIZE = 160;
export const TOWER_HP = 500; // default health param
export const GUARDIAN_HP = 1500; // the 4 main ("glavni") towers

// --- Barrack tuning (InGameScreen.InitializeBuildings) ---
export const BARRACK_SIZE = 244;
export const BARRACK_HP_QUEST = 500; // default health param
export const MAIN_BARRACK_HP = 5000; // the quest "glavni" barracks
export const MAIN_BARRACK_SIZE = 320; // barrackGlavni.png is 320x320, not 244

// Positions are top-left corners in world px, exactly as in
// InGameScreen.InitializeBuildings (arithmetic resolved).
export const QUEST_TOWERS = [
  { x: 1969, y: 2990, hp: TOWER_HP, guardian: false },
  { x: 3345, y: 3897, hp: TOWER_HP, guardian: false },
  { x: 3220, y: 275, hp: GUARDIAN_HP, guardian: true },
  { x: 3380, y: 435, hp: GUARDIAN_HP, guardian: true },
  { x: 3220, y: 595, hp: GUARDIAN_HP, guardian: true },
  { x: 3060, y: 435, hp: GUARDIAN_HP, guardian: true },
];

export const QUEST_BARRACKS = [
  { x: 1, y: 1, hp: BARRACK_HP_QUEST, main: false },
  { x: 45, y: 3800, hp: BARRACK_HP_QUEST, main: false },
  { x: 1673, y: 2265, hp: BARRACK_HP_QUEST, main: false },
  { x: 3257, y: 1813, hp: BARRACK_HP_QUEST, main: false },
  // Main barracks: 320x320 (barrackGlavni.png) centered on (3300, 515).
  { x: 3300 - MAIN_BARRACK_SIZE / 2, y: 515 - MAIN_BARRACK_SIZE / 2, hp: MAIN_BARRACK_HP, main: true },
];

// Rush: 8 barracks with the original 1000/2000 HP table.
export const RUSH_BARRACKS = [
  { x: 50, y: 50, hp: 2000, main: false },
  { x: 1900, y: 50, hp: 1000, main: false },
  { x: 3800, y: 50, hp: 2000, main: false },
  { x: 50, y: 1900, hp: 1000, main: false },
  { x: 3800, y: 1900, hp: 1000, main: false },
  { x: 50, y: 3800, hp: 2000, main: false },
  { x: 1900, y: 3800, hp: 1000, main: false },
  { x: 3800, y: 3800, hp: 2000, main: false },
];

// Full building layout for a mode key ('quest' | 'rush'). Unknown keys fall
// back to quest, mirroring modes.modeByKey. Returns fresh copies.
export function layoutFor(modeKey) {
  const mode = MODES[modeKey] ?? MODES.quest;
  if (mode.key === 'rush') {
    return {
      towers: [],
      barracks: RUSH_BARRACKS.map((b) => ({ ...b })),
    };
  }
  return {
    towers: QUEST_TOWERS.map((t) => ({ ...t })),
    barracks: QUEST_BARRACKS.map((b) => ({ ...b })),
  };
}

// --- Waypoint groups per barrack (InitializeCreepPaths) ---
const GROUP_ORDER = ['paths1', 'paths2', 'paths3', 'paths4', 'paths5'];

// Flat PATHS offsets per group, computed from the data (no hardcoding).
const GROUP_OFFSETS = (() => {
  const offsets = {};
  let start = 0;
  for (const key of GROUP_ORDER) {
    offsets[key] = { start, count: BARRACK_PATHS[key].length };
    start += BARRACK_PATHS[key].length;
  }
  return offsets;
})();

// Which waypoint group a barrack spawns onto. Quest barrack i uses
// paths{i+1} (the main barracks is index 4 → paths5); rush barracks all
// share paths1, exactly as in InitializeBuildings. Returns flat PATHS
// indices as { start, count }.
export function pathGroupFor(modeKey, barrackIndex) {
  if ((MODES[modeKey] ?? MODES.quest).key === 'rush') {
    return { ...GROUP_OFFSETS.paths1 };
  }
  const key = GROUP_ORDER[barrackIndex] ?? 'paths1';
  return { ...GROUP_OFFSETS[key] };
}
