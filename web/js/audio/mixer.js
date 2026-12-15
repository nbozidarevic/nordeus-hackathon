// Mixer: lazy AudioContext, master/music/sfx buses, persisted volumes,
// mute, music ducking, SFX voice cap. Safe when AudioContext is missing
// (SSR/headless): every method guards and becomes a no-op.

import {
  DEFAULT_VOLUMES,
  MAX_SFX_VOICES,
  STORAGE_KEYS,
  clampVolume,
  dbToGain,
  shouldDropVoice,
} from './tuning.js';

function readStore(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    if (key === STORAGE_KEYS.muted) return raw === '1';
    const n = parseFloat(raw);
    return Number.isNaN(n) ? fallback : clampVolume(n);
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, String(value));
  } catch {
    // Private mode etc. — volumes just don't persist.
  }
}

export class Mixer {
  constructor() {
    this.volumes = {
      master: readStore(STORAGE_KEYS.master, DEFAULT_VOLUMES.master),
      music: readStore(STORAGE_KEYS.music, DEFAULT_VOLUMES.music),
      sfx: readStore(STORAGE_KEYS.sfx, DEFAULT_VOLUMES.sfx),
    };
    this.muted = readStore(STORAGE_KEYS.muted, false);
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this._duckGain = null;
    this._voices = new Set();
    this._visibilityHooked = false;
    this._suspendReasons = new Set();
  }

  // Reference-counted context suspend: the context stays suspended while
  // ANY reason holds it ('pause' menu, 'hidden' tab), so focusing back
  // into an open pause menu can't resume the music early.
  suspend(reason) {
    this._suspendReasons.add(reason);
    if (this.ctx) this.ctx.suspend().catch(() => {});
  }

  resume(reason) {
    this._suspendReasons.delete(reason);
    if (this.ctx && this._suspendReasons.size === 0 && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  // Create/resume the context. Call only from a user gesture.
  unlock() {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this._duckGain = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      // music -> duck -> master ; sfx -> master
      this.musicBus.connect(this._duckGain);
      this._duckGain.connect(this.master);
      this.sfxBus.connect(this.master);
      this.master.connect(this.ctx.destination);
      this._applyGains();
      this._hookVisibility();
    }
    // A suspend reason can predate the context (e.g. P is the very first
    // keypress: pause toggles before unlock creates the context), so
    // honor pending reasons instead of blindly resuming.
    if (this._suspendReasons.size > 0) {
      this.ctx.suspend().catch(() => {});
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  get ready() {
    return !!this.ctx;
  }

  get activeVoices() {
    return this._voices.size;
  }

  // Track a live SFX voice node for the polyphony cap. Returns false when
  // the cap is hit and the caller should drop the new sound.
  acquireVoice(node) {
    this._pruneVoices();
    if (shouldDropVoice(this._voices.size)) {
      // Drop the oldest voice to make room, then refuse if still full.
      const oldest = this._voices.values().next().value;
      if (oldest !== undefined) {
        try {
          oldest.stop?.();
        } catch {
          // Already stopped — prune handles it.
        }
        this._voices.delete(oldest);
      }
      if (this._voices.size >= MAX_SFX_VOICES) return false;
    }
    if (node) this._voices.add(node);
    return true;
  }

  releaseVoice(node) {
    this._voices.delete(node);
  }

  _pruneVoices() {
    // Ended nodes remove themselves via onended; this only bounds growth
    // if onended never fired (e.g. long zweeps garbage-collected late).
    if (this._voices.size <= MAX_SFX_VOICES * 2) return;
    const it = this._voices.values();
    while (this._voices.size > MAX_SFX_VOICES) {
      this._voices.delete(it.next().value);
    }
  }

  setVolumes({ master, music, sfx } = {}) {
    if (master !== undefined) {
      this.volumes.master = clampVolume(master);
      writeStore(STORAGE_KEYS.master, this.volumes.master);
    }
    if (music !== undefined) {
      this.volumes.music = clampVolume(music);
      writeStore(STORAGE_KEYS.music, this.volumes.music);
    }
    if (sfx !== undefined) {
      this.volumes.sfx = clampVolume(sfx);
      writeStore(STORAGE_KEYS.sfx, this.volumes.sfx);
    }
    this._applyGains();
    return { ...this.volumes };
  }

  toggleMute() {
    this.muted = !this.muted;
    writeStore(STORAGE_KEYS.muted, this.muted ? '1' : '0');
    this._applyGains();
    return this.muted;
  }

  duckMusic(db = -8, ms = 150) {
    if (!this.ctx || !this._duckGain) return;
    const t = this.ctx.currentTime;
    this._duckGain.gain.cancelScheduledValues(t);
    this._duckGain.gain.setValueAtTime(this._duckGain.gain.value, t);
    this._duckGain.gain.linearRampToValueAtTime(dbToGain(db), t + ms / 1000);
  }

  unduckMusic(ms = 300) {
    if (!this.ctx || !this._duckGain) return;
    const t = this.ctx.currentTime;
    this._duckGain.gain.cancelScheduledValues(t);
    this._duckGain.gain.setValueAtTime(this._duckGain.gain.value, t);
    this._duckGain.gain.linearRampToValueAtTime(1, t + ms / 1000);
  }

  _applyGains() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = this.muted ? 0 : this.volumes.master;
    this.master.gain.setTargetAtTime(m, t, 0.01);
    this.musicBus.gain.setTargetAtTime(this.volumes.music, t, 0.01);
    this.sfxBus.gain.setTargetAtTime(this.volumes.sfx, t, 0.01);
  }

  // Pause on tab blur so the loop survives backgrounding without drift;
  // the scheduler clocks off ctx.currentTime so it resumes cleanly.
  _hookVisibility() {
    if (this._visibilityHooked || typeof document === 'undefined') return;
    this._visibilityHooked = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.suspend('hidden');
      } else {
        this.resume('hidden');
      }
    });
  }
}
