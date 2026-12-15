import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_HEALTH,
  HEALTH_PER_LEVEL,
  STARTING_FIRE_INTERVAL,
  STARTING_MONEY,
  baseDamageAt,
  bulletDamage,
  fireInterval,
  maxHealthAt,
  rangeAt,
  rollDamage,
  speedPxPerSecond,
  xpForNextLevel,
  xpGain,
} from '../js/logic/progression.js';

describe('progression (ported from Player.cs)', () => {
  it('starts broke, slow-firing, and at 129 HP', () => {
    assert.equal(STARTING_MONEY, 100);
    assert.equal(STARTING_FIRE_INTERVAL, 0.25);
    assert.equal(maxHealthAt(1), BASE_HEALTH + HEALTH_PER_LEVEL);
    assert.equal(maxHealthAt(1), 129);
  });

  it('uses a quadratic XP curve: 101*L^2 + 91', () => {
    assert.equal(xpForNextLevel(1), 192);
    assert.equal(xpForNextLevel(2), 495);
    assert.equal(xpForNextLevel(10), 10191);
  });

  it('gains +1 base damage and +29 HP per level', () => {
    assert.equal(baseDamageAt(1), 4);
    assert.equal(baseDamageAt(5), 8);
    assert.equal(maxHealthAt(5), 245);
  });

  it('grows range with sqrt(level) on a 175 base (trimmed from 200)', () => {
    assert.equal(rangeAt(1), 201);
    assert.equal(rangeAt(10), 259);
  });

  it('runs at 200 px/s base speed, 333 with boots', () => {
    assert.equal(speedPxPerSecond(3), 200);
    assert.equal(Math.round(speedPxPerSecond(5)), 333);
  });

  it('deals sqrt-scaling bullet damage plus bonuses', () => {
    assert.equal(bulletDamage(1, 0), 9);
    assert.equal(bulletDamage(4, 11), 28);
  });

  it('rolls each shot between half (rounded up) and the max', () => {
    assert.equal(rollDamage(9, () => 0), 9);
    assert.equal(rollDamage(9, () => 0.99999), 5);
    assert.equal(rollDamage(28, () => 0), 28);
    assert.equal(rollDamage(28, () => 0.99999), 14);
    for (let i = 0; i < 200; i++) {
      const r = rollDamage(9);
      assert.ok(Number.isInteger(r) && r >= 5 && r <= 9);
    }
  });

  it('halves the fire interval with the Booster', () => {
    assert.equal(fireInterval([]), 0.25);
    assert.equal(fireInterval([2.0]), 0.125);
  });

  it('amplifies kill XP per item (Necklace +20%)', () => {
    assert.equal(xpGain(73, []), 73);
    assert.equal(xpGain(73, [0.2]), 73 + Math.floor(73 * 0.2));
  });
});
