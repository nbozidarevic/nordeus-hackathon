import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VOLUMES,
  LOOKAHEAD_S,
  MAX_SFX_VOICES,
  MUSIC_BPM,
  PATCHES,
  PATTERNS,
  PATTERN_STEPS,
  SFX_NAMES,
  STEPS_PER_BEAT,
  STORAGE_KEYS,
  TENSION,
  clampVolume,
  dbToGain,
  effectiveBpm,
  isFanfare,
  midiToFreq,
  normalizeVolumes,
  patchDuration,
  patternDuration,
  resolvePatch,
  shouldDropVoice,
  stepDuration,
} from '../js/audio/tuning.js';

describe('audio tuning: patch table', () => {
  it('resolves every documented SFX name', () => {
    const expected = [
      'shoot',
      'enemyHit',
      'enemyDie',
      'playerHurt',
      'towerShot',
      'explosion',
      'coinPickup',
      'potionDrink',
      'levelUp',
      'shopBuy',
      'uiClick',
      'winFanfare',
      'gameOver',
    ];
    assert.deepEqual([...SFX_NAMES].sort(), [...expected].sort());
    for (const name of expected) {
      assert.ok(resolvePatch(name, 0), `${name} resolves`);
    }
  });

  it('returns null for unknown names', () => {
    assert.equal(resolvePatch('nope'), null);
    assert.equal(resolvePatch(''), null);
  });

  it('round-robins shoot (3) and enemyDie (3) variants', () => {
    assert.equal(PATCHES.shoot.length, 3);
    assert.equal(PATCHES.enemyDie.length, 3);
    const freqs = [0, 1, 2, 3].map((i) => resolvePatch('shoot', i).f0);
    assert.equal(new Set(freqs.slice(0, 3)).size, 3);
    assert.equal(freqs[3], freqs[0]); // wraps
    assert.deepEqual(resolvePatch('enemyHit'), PATCHES.enemyHit); // single patch
  });

  it('keeps one-shots under 300ms (fanfares exempt)', () => {
    for (const name of SFX_NAMES) {
      const entry = PATCHES[name];
      const patches = Array.isArray(entry) ? entry : [entry];
      for (const p of patches) {
        const d = patchDuration(p);
        assert.ok(d > 0, `${name} has positive duration`);
        if (!isFanfare(name)) assert.ok(d < 0.3, `${name} is ${d}s, must be < 0.3s`);
      }
    }
    assert.ok(patchDuration(resolvePatch('winFanfare')) > 0.3);
    assert.ok(patchDuration(resolvePatch('gameOver')) > 0.3);
  });

  it('uses valid waves, kinds, and sane gains', () => {
    const waves = new Set(['square', 'sawtooth', 'triangle', 'sine']);
    const kinds = new Set(['tone', 'noise', 'seq']);
    for (const name of SFX_NAMES) {
      const entry = PATCHES[name];
      const patches = Array.isArray(entry) ? entry : [entry];
      for (const p of patches) {
        assert.ok(kinds.has(p.kind), `${name}: kind ${p.kind}`);
        if (p.kind === 'tone') assert.ok(waves.has(p.wave), `${name}: wave ${p.wave}`);
        if (p.kind === 'seq') {
          assert.ok(p.steps.length > 0, `${name}: seq has steps`);
          for (const s of p.steps) {
            assert.ok(s.f > 20 && s.f < 8000, `${name}: step freq ${s.f}`);
            assert.ok(s.vol > 0 && s.vol <= 1, `${name}: step vol ${s.vol}`);
          }
        } else {
          assert.ok(p.vol > 0 && p.vol <= 1, `${name}: vol ${p.vol}`);
        }
      }
    }
  });

  it('patchDuration of null is 0', () => {
    assert.equal(patchDuration(null), 0);
  });
});

describe('audio tuning: sequencer math', () => {
  it('derives 16th-step duration from BPM', () => {
    // 140 BPM -> beat 0.4286s -> 16th 0.1071s
    assert.ok(Math.abs(stepDuration(140) - 60 / 140 / 4) < 1e-12);
    assert.ok(Math.abs(stepDuration() - 60 / MUSIC_BPM / STEPS_PER_BEAT) < 1e-12);
  });

  it('computes full pattern duration', () => {
    assert.ok(Math.abs(patternDuration(120, 16) - 2.0) < 1e-9);
    assert.ok(Math.abs(patternDuration() - stepDuration() * PATTERN_STEPS) < 1e-9);
  });

  it('ships equal-length quest and rush patterns', () => {
    for (const mode of ['quest', 'rush']) {
      const p = PATTERNS[mode];
      assert.equal(p.bass.length, p.hats.length);
      assert.equal(p.bass.length, p.arp.length);
      assert.equal(p.bass.length, 16);
    }
    // Rush differs from quest (denser bass, hotter hats).
    const qb = PATTERNS.quest.bass.filter(Boolean).length;
    const rb = PATTERNS.rush.bass.filter(Boolean).length;
    assert.ok(rb >= qb, `rush bass hits ${rb} >= quest ${qb}`);
  });

  it('raises tempo under tension', () => {
    assert.equal(effectiveBpm(false), MUSIC_BPM);
    assert.ok(effectiveBpm(true) > MUSIC_BPM);
    assert.ok(Math.abs(effectiveBpm(true) - MUSIC_BPM * TENSION.tempoMultiplier) < 1e-9);
  });

  it('converts MIDI to frequency', () => {
    assert.equal(midiToFreq(69), 440);
    assert.ok(Math.abs(midiToFreq(57) - 220) < 1e-9);
  });

  it('keeps lookahead sane vs step duration', () => {
    assert.ok(LOOKAHEAD_S > stepDuration());
  });
});

describe('audio tuning: volume / mute logic', () => {
  it('clamps volumes to [0, 1]', () => {
    assert.equal(clampVolume(-0.5), 0);
    assert.equal(clampVolume(1.5), 1);
    assert.equal(clampVolume(0.5), 0.5);
    assert.equal(clampVolume(NaN), 1);
    assert.equal(clampVolume('x'), 1);
  });

  it('normalizes partial volume maps with defaults', () => {
    assert.deepEqual(normalizeVolumes({}), DEFAULT_VOLUMES);
    assert.deepEqual(normalizeVolumes({ master: 0.1 }), { ...DEFAULT_VOLUMES, master: 0.1 });
    assert.deepEqual(normalizeVolumes({ sfx: 2 }), { ...DEFAULT_VOLUMES, sfx: 1 });
  });

  it('converts dB ducking to gain', () => {
    assert.equal(dbToGain(0), 1);
    assert.ok(Math.abs(dbToGain(-6) - 0.5012) < 1e-3);
    assert.ok(dbToGain(-8) < dbToGain(-6));
  });

  it('uses the required localStorage keys', () => {
    assert.deepEqual(STORAGE_KEYS, {
      master: 'seesaw-vol-master',
      music: 'seesaw-vol-music',
      sfx: 'seesaw-vol-sfx',
      muted: 'seesaw-muted',
    });
  });

  it('caps SFX polyphony at ~16 voices', () => {
    assert.equal(MAX_SFX_VOICES, 16);
    assert.equal(shouldDropVoice(0), false);
    assert.equal(shouldDropVoice(15), false);
    assert.equal(shouldDropVoice(16), true);
    assert.equal(shouldDropVoice(99), true);
  });
});

describe('song-loop.wav asset', () => {
  it('is a valid stereo 48kHz loop of ~43.5s', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const url = await import('node:url');
    const root = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
    const buf = fs.readFileSync(path.join(root, 'assets/audio/song-loop.wav'));
    const str = (o, n) => buf.subarray(o, o + n).toString('ascii');
    assert.equal(str(0, 4), 'RIFF');
    assert.equal(str(8, 4), 'WAVE');
    assert.equal(str(12, 4), 'fmt ');
    assert.equal(buf.readUInt16LE(20), 1); // PCM
    assert.equal(buf.readUInt16LE(22), 2); // stereo
    assert.equal(buf.readUInt32LE(24), 48000);
    assert.equal(buf.readUInt16LE(34), 16); // 16-bit
    const dataBytes = buf.readUInt32LE(40);
    const seconds = dataBytes / (48000 * 2 * 2);
    assert.ok(Math.abs(seconds - 43.51) < 0.5, `loop is ${seconds}s`);
  });
});
