// Synth: retro SFX from the tuning.js patch table — oscillators + noise,
// one cohesive jsfxr-style voice. play(name) never throws, even with no
// AudioContext (headless/SSR): it just returns false.

import { PATCHES, resolvePatch } from './tuning.js';

export class Synth {
  constructor(mixer) {
    this.mixer = mixer;
    this._variantCursor = {}; // name -> next round-robin index
    this._noiseBuffer = null;
  }

  get names() {
    return Object.keys(PATCHES);
  }

  play(name) {
    const entry = PATCHES[name];
    if (!entry) return false;
    let patch = entry;
    if (Array.isArray(entry)) {
      const i = this._variantCursor[name] ?? 0;
      patch = entry[i % entry.length];
      this._variantCursor[name] = (i + 1) % entry.length;
    }
    return this.playPatch(patch);
  }

  // Lower-level entry for callers that resolved a variant themselves.
  playPatch(patch) {
    const mixer = this.mixer;
    const ctx = mixer?.ctx;
    if (!ctx || !mixer.sfxBus || mixer.muted) return false;
    if (mixer.volumes.sfx <= 0) return false;
    const t0 = ctx.currentTime;
    try {
      if (patch.kind === 'seq') {
        for (const step of patch.steps) {
          this._tone(ctx, mixer.sfxBus, {
            wave: step.wave ?? 'square',
            f0: step.f,
            f1: step.f,
            dur: step.dur,
            vol: step.vol ?? 0.5,
            at: t0 + (step.gap ?? 0),
          });
        }
        return true;
      }
      if (patch.kind === 'noise') {
        this._noise(ctx, mixer.sfxBus, { ...patch, at: t0 });
        return true;
      }
      this._tone(ctx, mixer.sfxBus, { ...patch, at: t0 });
      return true;
    } catch {
      return false;
    }
  }

  // Generator 1: osc with exponential pitch sweep + decay envelope.
  _tone(ctx, dest, { wave = 'square', f0 = 440, f1 = f0, dur = 0.1, vol = 0.5, at }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    const t = at ?? ctx.currentTime;
    osc.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(dest);
    if (!this.mixer.acquireVoice(osc)) {
      osc.disconnect();
      gain.disconnect();
      return;
    }
    osc.onended = () => this.mixer.releaseVoice(osc);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // Generator 2: filtered noise burst + decay envelope.
  _noise(ctx, dest, { dur = 0.2, vol = 0.6, filter = 'lowpass', f0 = 1000, f1 = null, q = 1, at }) {
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = filter;
    flt.Q.value = q;
    const t = at ?? ctx.currentTime;
    flt.frequency.setValueAtTime(Math.max(40, f0), t);
    if (f1 !== null && f1 !== undefined) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(dest);
    if (!this.mixer.acquireVoice(src)) {
      src.disconnect();
      gain.disconnect();
      return;
    }
    src.onended = () => this.mixer.releaseVoice(src);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuffer) return this._noiseBuffer;
    const len = ctx.sampleRate; // 1s of white noise, reused by every burst
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuffer = buf;
    return buf;
  }
}

export { resolvePatch };
