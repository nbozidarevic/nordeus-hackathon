// Pure audio helpers: patch table, sequencer math, volume logic.
// No Phaser/DOM/AudioContext deps — safe to import in node tests.

export const STORAGE_KEYS = {
  master: 'seesaw-vol-master',
  music: 'seesaw-vol-music',
  sfx: 'seesaw-vol-sfx',
  muted: 'seesaw-muted',
};

export const DEFAULT_VOLUMES = { master: 0.8, music: 0.7, sfx: 0.9 };

export const MAX_SFX_VOICES = 16;

export function clampVolume(v) {
  if (typeof v !== 'number' || Number.isNaN(v)) return 1;
  return Math.min(1, Math.max(0, v));
}

export function normalizeVolumes(input = {}) {
  return {
    master: clampVolume(input.master ?? DEFAULT_VOLUMES.master),
    music: clampVolume(input.music ?? DEFAULT_VOLUMES.music),
    sfx: clampVolume(input.sfx ?? DEFAULT_VOLUMES.sfx),
  };
}

export function dbToGain(db) {
  return Math.pow(10, db / 20);
}

export function shouldDropVoice(activeCount) {
  return activeCount >= MAX_SFX_VOICES;
}

export function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// --- SFX patch table -------------------------------------------------
// Patch shapes:
//   { kind: 'tone', wave, f0, f1, dur, vol, curve? }          osc sweep + decay env
//   { kind: 'noise', dur, vol, filter?, f0?, f1?, q? }         noise burst + env
//   { kind: 'seq', steps: [{ f, dur, gap?, wave?, vol? }] }    arpeggio of short tones
// Names with variants hold an array (round-robin); others hold one patch.
// Keep every SFX < 300ms except winFanfare / gameOver.

export const PATCHES = {
  shoot: [
    { kind: 'tone', wave: 'square', f0: 880, f1: 220, dur: 0.09, vol: 0.5 },
    { kind: 'tone', wave: 'square', f0: 932, f1: 233, dur: 0.09, vol: 0.5 },
    { kind: 'tone', wave: 'square', f0: 784, f1: 196, dur: 0.09, vol: 0.5 },
  ],
  enemyHit: { kind: 'noise', dur: 0.06, vol: 0.6, filter: 'bandpass', f0: 2400, q: 1.2 },
  enemyDie: [
    { kind: 'tone', wave: 'sawtooth', f0: 420, f1: 60, dur: 0.22, vol: 0.6 },
    { kind: 'tone', wave: 'sawtooth', f0: 380, f1: 55, dur: 0.22, vol: 0.6 },
    { kind: 'tone', wave: 'sawtooth', f0: 460, f1: 65, dur: 0.22, vol: 0.6 },
  ],
  playerHurt: { kind: 'tone', wave: 'sawtooth', f0: 160, f1: 60, dur: 0.2, vol: 0.9 },
  towerShot: { kind: 'tone', wave: 'triangle', f0: 330, f1: 110, dur: 0.1, vol: 0.4 },
  explosion: { kind: 'noise', dur: 0.28, vol: 1.0, filter: 'lowpass', f0: 1200, f1: 100 },
  coinPickup: {
    kind: 'seq',
    steps: [
      { f: 988, dur: 0.06, wave: 'square', vol: 0.45 },
      { f: 1319, dur: 0.12, gap: 0.06, wave: 'square', vol: 0.45 },
    ],
  },
  potionDrink: { kind: 'tone', wave: 'sine', f0: 300, f1: 900, dur: 0.2, vol: 0.6 },
  levelUp: {
    kind: 'seq',
    steps: [
      { f: 523, dur: 0.06, wave: 'square', vol: 0.5 },
      { f: 659, dur: 0.06, gap: 0.06, wave: 'square', vol: 0.5 },
      { f: 784, dur: 0.06, gap: 0.12, wave: 'square', vol: 0.5 },
      { f: 1047, dur: 0.11, gap: 0.18, wave: 'square', vol: 0.55 },
    ],
  },
  shopBuy: {
    kind: 'seq',
    steps: [
      { f: 880, dur: 0.06, wave: 'triangle', vol: 0.6 },
      { f: 1175, dur: 0.16, gap: 0.07, wave: 'triangle', vol: 0.6 },
    ],
  },
  uiClick: { kind: 'tone', wave: 'square', f0: 1200, f1: 900, dur: 0.04, vol: 0.35 },
  winFanfare: {
    kind: 'seq',
    steps: [
      { f: 523, dur: 0.12, wave: 'square', vol: 0.55 },
      { f: 523, dur: 0.12, gap: 0.14, wave: 'square', vol: 0.55 },
      { f: 659, dur: 0.12, gap: 0.28, wave: 'square', vol: 0.55 },
      { f: 784, dur: 0.12, gap: 0.42, wave: 'square', vol: 0.55 },
      { f: 1047, dur: 0.4, gap: 0.56, wave: 'square', vol: 0.6 },
    ],
  },
  gameOver: {
    kind: 'seq',
    steps: [
      { f: 392, dur: 0.18, wave: 'sawtooth', vol: 0.55 },
      { f: 330, dur: 0.18, gap: 0.2, wave: 'sawtooth', vol: 0.55 },
      { f: 262, dur: 0.18, gap: 0.4, wave: 'sawtooth', vol: 0.55 },
      { f: 196, dur: 0.5, gap: 0.6, wave: 'sawtooth', vol: 0.6 },
    ],
  },
};

export const SFX_NAMES = Object.keys(PATCHES);

const FANFARES = new Set(['winFanfare', 'gameOver']);

export function resolvePatch(name, variantIndex = 0) {
  const entry = PATCHES[name];
  if (!entry) return null;
  if (Array.isArray(entry)) return entry[variantIndex % entry.length] ?? null;
  return entry;
}

export function patchDuration(patch) {
  if (!patch) return 0;
  if (patch.kind === 'seq') {
    return patch.steps.reduce((max, s) => Math.max(max, (s.gap ?? 0) + s.dur), 0);
  }
  return patch.dur ?? 0;
}

export function isFanfare(name) {
  return FANFARES.has(name);
}

// --- Music sequencer ---------------------------------------------------

export const MUSIC_BPM = 140;
export const STEPS_PER_BEAT = 4; // 16th notes
export const PATTERN_STEPS = 32; // 2 bars of 16 steps
export const LOOKAHEAD_S = 0.12;
export const TICK_MS = 25;

export function stepDuration(bpm = MUSIC_BPM) {
  return 60 / bpm / STEPS_PER_BEAT;
}

export function patternDuration(bpm = MUSIC_BPM, steps = PATTERN_STEPS) {
  return stepDuration(bpm) * steps;
}

// A minor. null = rest. Bass: MIDI notes per 16-step bar (repeated x2);
// arp: semitone offsets cycling over Am; hats: velocity per step (0 = rest).
export const PATTERNS = {
  quest: {
    bass: [45, null, 45, null, 48, null, 45, null, 43, null, 43, null, 47, null, 50, null],
    arp: [0, 3, 7, 12, 7, 3, 0, 3, 7, 12, 15, 12, 7, 3, 7, 12],
    arpRoot: 69,
    hats: [0.5, 0, 0.25, 0, 0.5, 0, 0.25, 0.3, 0.5, 0, 0.25, 0, 0.5, 0.25, 0.3, 0.2],
  },
  rush: {
    bass: [45, 45, null, 45, 48, null, 45, 45, 43, 43, null, 43, 47, 50, 52, 50],
    arp: [0, 12, 7, 3, 7, 12, 15, 12, 7, 3, 0, 3, 7, 12, 19, 12],
    arpRoot: 69,
    hats: [0.6, 0.25, 0.4, 0.25, 0.6, 0.25, 0.4, 0.3, 0.6, 0.25, 0.4, 0.25, 0.6, 0.4, 0.5, 0.35],
  },
};

export const TENSION = {
  tempoMultiplier: 1.06, // ~148 BPM when low HP
  hatBoost: 1.25,
  filterExtra: 800,
};

export function effectiveBpm(tension) {
  return tension ? MUSIC_BPM * TENSION.tempoMultiplier : MUSIC_BPM;
}
