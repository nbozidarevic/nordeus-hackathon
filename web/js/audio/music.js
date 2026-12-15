// Music: the original song.mp3 looped through the music bus, with the
// generative dark-synth sequencer (~140 BPM, bass + arp + hats, A minor)
// as a fallback when the file can't load. Same API either way:
// start(mode)/stop(), setTension(bool) for the low-HP brighter variant
// (a lowpass sweep on the mp3, tempo+filter on the sequencer). No-ops
// safely without AudioContext.

import {
  LOOKAHEAD_S,
  PATTERNS,
  TENSION,
  TICK_MS,
  effectiveBpm,
  midiToFreq,
  stepDuration,
} from './tuning.js';

const SONG_URL = 'assets/audio/song.mp3';
const FILTER_BASE_HZ = 2400;

export class Music {
  constructor(mixer) {
    this.mixer = mixer;
    this.mode = 'quest';
    this.tension = false;
    this.playing = false;
    this.backend = null; // 'mp3' | 'seq' once started
    this._step = 0;
    this._nextTime = 0;
    this._timer = null;
    this._filter = null;
    this._noiseBuffer = null;
    this._source = null;
    this._songBuffer = null; // decoded mp3, cached across start/stop
    this._songPromise = null;
    this._token = 0; // start/stop generation guard for pending loads
  }

  async start(mode = 'quest') {
    const ctx = this.mixer?.ctx;
    if (!ctx || !this.mixer.musicBus) return false;
    if (!PATTERNS[mode]) mode = 'quest';
    this.stop();
    const token = ++this._token;
    this.mode = mode;
    try {
      await this._startMp3(ctx, token);
      if (token !== this._token) return false; // stopped while loading
      this.backend = 'mp3';
    } catch {
      if (token !== this._token) return false;
      this._startSeq(ctx);
      this.backend = 'seq';
    }
    this.playing = true;
    return true;
  }

  stop() {
    this._token++; // invalidates any pending mp3 load
    if (this._timer !== null) {
      clearInterval(this._timer);
      this._timer = null;
    }
    if (this._source) {
      try {
        this._source.onended = null;
        this._source.stop();
        this._source.disconnect();
      } catch {
        // Already stopped.
      }
      this._source = null;
    }
    if (this._filter) {
      try {
        this._filter.disconnect();
      } catch {
        // Already disconnected.
      }
      this._filter = null;
    }
    this.playing = false;
    this.backend = null;
  }

  setTension(on) {
    this.tension = !!on;
    const ctx = this.mixer?.ctx;
    if (ctx && this._filter) {
      this._filter.frequency.setTargetAtTime(this._filterFreq(), ctx.currentTime, 0.1);
    }
  }

  _filterFreq() {
    return this.tension ? FILTER_BASE_HZ + TENSION.filterExtra : FILTER_BASE_HZ;
  }

  _makeFilter(ctx) {
    this._filter = ctx.createBiquadFilter();
    this._filter.type = 'lowpass';
    this._filter.frequency.value = this._filterFreq();
    this._filter.connect(this.mixer.musicBus);
  }

  async _startMp3(ctx, token) {
    if (!this._songBuffer) {
      if (!this._songPromise) {
        this._songPromise = (async () => {
          const res = await fetch(SONG_URL);
          if (!res.ok) throw new Error(`song ${res.status}`);
          const data = await res.arrayBuffer();
          return ctx.decodeAudioData(data);
        })();
        // A failed load must be retryable on the next start().
        this._songPromise.catch(() => {
          this._songPromise = null;
        });
      }
      this._songBuffer = await this._songPromise;
    }
    if (token !== this._token) return;
    this._makeFilter(ctx);
    this._source = ctx.createBufferSource();
    this._source.buffer = this._songBuffer;
    this._source.loop = true;
    this._source.connect(this._filter);
    this._source.start();
  }

  _startSeq(ctx) {
    this._step = 0;
    // Shared lowpass gives the dark character; tension opens it slightly.
    this._makeFilter(ctx);
    this._nextTime = ctx.currentTime + 0.05;
    this._timer = setInterval(() => this._tick(), TICK_MS);
  }

  _tick() {
    const ctx = this.mixer?.ctx;
    if (!ctx || !this.playing) return;
    // Suspended (tab blur) freezes currentTime, so the while loop simply
    // waits — the loop resumes without drift on focus. See mixer visibility hook.
    const step = stepDuration(effectiveBpm(this.tension));
    while (this._nextTime < ctx.currentTime + LOOKAHEAD_S) {
      this._scheduleStep(this._step, this._nextTime);
      this._nextTime += step;
      this._step++;
    }
  }

  _scheduleStep(step, t) {
    const pattern = PATTERNS[this.mode] ?? PATTERNS.quest;
    const bar = pattern.bass.length;
    const i = step % bar;

    const bass = pattern.bass[i];
    if (bass !== null && bass !== undefined) {
      this._bassNote(midiToFreq(bass), t, stepDuration(effectiveBpm(this.tension)) * 0.9);
    }
    const arpSemis = pattern.arp[i % pattern.arp.length];
    if (arpSemis !== null && arpSemis !== undefined) {
      this._arpNote(midiToFreq(pattern.arpRoot + arpSemis), t, 0.09);
    }
    const hat = pattern.hats[i % pattern.hats.length] ?? 0;
    if (hat > 0) {
      this._hat(t, hat * (this.tension ? TENSION.hatBoost : 1));
    }
  }

  _bassNote(freq, t, dur) {
    const ctx = this.mixer.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.32, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this._filter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _arpNote(freq, t, dur) {
    const ctx = this.mixer.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this._filter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _hat(t, vel) {
    const ctx = this.mixer.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer(ctx);
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = 7000;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.min(0.5, vel * 0.3), t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(this._filter);
    src.start(t);
    src.stop(t + 0.06);
  }

  _getNoiseBuffer(ctx) {
    if (this._noiseBuffer) return this._noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuffer = buf;
    return buf;
  }
}
