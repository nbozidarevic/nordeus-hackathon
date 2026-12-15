import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ANIM_TABLE,
  DAMAGE_LIFETIME_S,
  HIT_STOP_MAX_MS,
  HitStopCounter,
  MAX_DAMAGE_NUMBERS,
  MAX_SHAKE_PX,
  SHEET_DIMS,
  TRAUMA_DECAY_RATE,
  clampHitStopMs,
  evictIndex,
  shakeMagnitude,
  traumaAfter,
  validateAnimTable,
} from '../js/fx/tuning.js';

describe('fx tuning (pure juice math)', () => {
  it('decays trauma linearly and clamps to [0, 1]', () => {
    assert.equal(TRAUMA_DECAY_RATE, 1.6);
    assert.ok(Math.abs(traumaAfter(1, 0.5) - 0.2) < 1e-9);
    assert.equal(traumaAfter(1, 10), 0);
    assert.equal(traumaAfter(0, 1), 0);
    assert.equal(traumaAfter(0.5, 0), 0.5);
    assert.equal(traumaAfter(5, 0), 1);
  });

  it('applies shake quadratically so small hits stay subtle', () => {
    assert.equal(shakeMagnitude(0), 0);
    assert.equal(shakeMagnitude(1), MAX_SHAKE_PX);
    assert.equal(shakeMagnitude(0.5, 14), 3.5);
    assert.equal(shakeMagnitude(2), MAX_SHAKE_PX);
    assert.equal(shakeMagnitude(-1), 0);
  });

  it('clamps hit-stop length to a sane window', () => {
    assert.equal(HIT_STOP_MAX_MS, 250);
    assert.equal(clampHitStopMs(90), 90);
    assert.equal(clampHitStopMs(9999), 250);
    assert.equal(clampHitStopMs(-5), 0);
    assert.equal(clampHitStopMs(NaN), 0);
  });

  it('stacks nested hit-stops and resumes only on the outermost release', () => {
    const counter = new HitStopCounter();
    assert.equal(counter.request(), true); // first requester pauses
    assert.equal(counter.request(), false); // nested: already paused
    assert.equal(counter.release(), false); // inner expiry: stay paused
    assert.equal(counter.release(), true); // outer expiry: may resume
    assert.equal(counter.release(), true); // over-release never goes negative
    assert.equal(counter.depth, 0);
  });

  it('caps damage numbers and recycles the oldest live one', () => {
    assert.equal(MAX_DAMAGE_NUMBERS, 20);
    assert.ok(DAMAGE_LIFETIME_S > 0);
    assert.equal(evictIndex([]), -1);
    const pool = Array.from({ length: 4 }, (_, age) => ({ active: true, age }));
    assert.equal(evictIndex(pool), 3); // all busy: oldest wins
    pool[1].active = false;
    assert.equal(evictIndex(pool), 1); // free slot preferred over oldest
  });
});

describe('fx anim table (ported from the XNA ctors)', () => {
  it('keeps the original frame counts and rates', () => {
    const frames = (key) => ANIM_TABLE[key].end - ANIM_TABLE[key].start + 1;
    assert.equal(frames('player-fire'), 11); // held: row 0 @0.10s
    assert.equal(frames('player-idle'), 31); // released: row 1 @0.08s
    assert.equal(frames('fourway-idle'), 8); // FourWayCreep.cs @0.15s
    assert.equal(frames('cloud-idle'), 12); // CloudCreep.cs @0.15s
    assert.equal(frames('blade-idle'), 30); // BladeCreep.cs @0.01s
    assert.equal(frames('tower-idle'), 15); // Tower.cs FrameCount 15 @0.02s
    assert.equal(frames('tower-main-idle'), 15);
    assert.equal(frames('barracks-idle'), 16); // Barrack.cs @0.10s
    assert.equal(ANIM_TABLE['player-fire'].frameRate, 10);
    assert.equal(ANIM_TABLE['player-idle'].frameRate, 12.5);
    assert.equal(ANIM_TABLE['blade-idle'].frameRate, 100);
    assert.equal(ANIM_TABLE['tower-idle'].frameRate, 50);
    assert.equal(ANIM_TABLE['barracks-idle'].frameRate, 10);
  });

  it('puts fire on sheet row 0 and idle on row 1 (offsetY 50)', () => {
    const fire = ANIM_TABLE['player-fire'];
    assert.equal(fire.start, 0);
    assert.equal(fire.end, 10);
    const idle = ANIM_TABLE['player-idle'];
    assert.equal(idle.start, 35); // 35 cols * row 1
    assert.equal(idle.end, 65);
  });

  it('fits every range inside the real 2013 sheet dimensions', () => {
    assert.deepEqual(Object.keys(SHEET_DIMS).sort(), [
      'barracks',
      'creep-blade',
      'creep-cloud',
      'creep-fourway',
      'player',
      'tower',
      'tower-main',
    ]);
    assert.deepEqual(validateAnimTable(), []);
  });

  it('reports out-of-range entries instead of passing silently', () => {
    const bad = {
      overflow: { texture: 'player', frameWidth: 50, frameHeight: 50, start: 0, end: 70, frameRate: 10 },
      ghost: { texture: 'nope', frameWidth: 1, frameHeight: 1, start: 0, end: 0, frameRate: 1 },
    };
    const errors = validateAnimTable(bad);
    assert.equal(errors.length, 2);
    assert.match(errors[0], /overflow.*exceeds 70 frames/);
    assert.match(errors[1], /ghost.*unknown texture/);
  });
});
