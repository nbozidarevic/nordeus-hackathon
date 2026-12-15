import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RICH_THRESHOLD, hintFor } from '../js/logic/hints.js';

describe('hints (every death teaches)', () => {
  it('names tower fire for tower-shot deaths', () => {
    assert.equal(
      hintFor({ lastDamageSource: 'tower-shot', money: 0, level: 5, guardiansAlive: 0, mode: 'quest' }),
      'Tower shots outrange you — strafe between their volleys'
    );
  });

  it('names creep shooters for creep-shot deaths', () => {
    assert.equal(
      hintFor({ lastDamageSource: 'creep-shot', money: 0, level: 5, guardiansAlive: 0, mode: 'quest' }),
      'Ranged creeps punish standing still — strafe and kill the shooters first'
    );
  });

  it('maps legacy enemy-shot deaths to the creep hint', () => {
    // Generic/legacy shot sources get safe ranged advice, not the
    // tower-specific hint (towers only fire within 300px).
    assert.equal(
      hintFor({ lastDamageSource: 'enemy-shot', money: 0, level: 5, guardiansAlive: 0, mode: 'quest' }),
      'Ranged creeps punish standing still — strafe and kill the shooters first'
    );
  });

  it('names the swarm for blade/melee deaths', () => {
    assert.equal(
      hintFor({ lastDamageSource: 'blade', money: 0, level: 5, guardiansAlive: 0, mode: 'quest' }),
      'Surrounded — keep moving and funnel creeps'
    );
    assert.equal(
      hintFor({ lastDamageSource: 'melee', money: 0, level: 5, guardiansAlive: 0, mode: 'rush' }),
      'Surrounded — keep moving and funnel creeps'
    );
  });

  it('calls out dying rich with the exact gold amount', () => {
    assert.equal(RICH_THRESHOLD, 1300);
    assert.equal(
      hintFor({ lastDamageSource: 'unknown', money: 1450, level: 5, guardiansAlive: 0, mode: 'quest' }),
      'You died with 1450 gold — press B to buy upgrades'
    );
  });

  it('triggers the died-rich hint exactly at the threshold', () => {
    assert.match(
      hintFor({ lastDamageSource: null, money: 1300, level: 4, guardiansAlive: 0, mode: 'rush' }),
      /You died with 1300 gold/
    );
  });

  it('explains guardian gating in quest mode at level 3+', () => {
    assert.equal(
      hintFor({ lastDamageSource: 'unknown', money: 100, level: 3, guardiansAlive: 2, mode: 'quest' }),
      'The main barracks is invulnerable until the 2 guardian towers fall'
    );
  });

  it('uses the singular when one guardian remains', () => {
    assert.equal(
      hintFor({ lastDamageSource: null, money: 0, level: 4, guardiansAlive: 1, mode: 'quest' }),
      'The main barracks is invulnerable until the last guardian tower falls'
    );
  });

  it('skips the gating hint in rush mode', () => {
    assert.equal(
      hintFor({ lastDamageSource: null, money: 0, level: 4, guardiansAlive: 3, mode: 'rush' }),
      'Keep moving and keep firing — each run teaches you the map'
    );
  });

  it('pushes the early potion buy for level 1-2 deaths', () => {
    for (const level of [1, 2]) {
      assert.match(
        hintFor({ lastDamageSource: null, money: 50, level, guardiansAlive: 0, mode: 'quest' }),
        /Buy the Health Potion \(70g\) early/
      );
    }
  });

  it('prefers cause-of-death over early-level and rich hints', () => {
    // Level-1 player sitting on gold but killed by a tower: cause wins.
    assert.equal(
      hintFor({ lastDamageSource: 'tower-shot', money: 2000, level: 1, guardiansAlive: 4, mode: 'quest' }),
      'Tower shots outrange you — strafe between their volleys'
    );
  });

  it('falls back to a generic hint when nothing matches', () => {
    assert.equal(
      hintFor({ lastDamageSource: 'unknown', money: 0, level: 6, guardiansAlive: 0, mode: 'quest' }),
      'Keep moving and keep firing — each run teaches you the map'
    );
    assert.equal(
      hintFor({}),
      'Buy the Health Potion (70g) early — cheap healing keeps you alive while you learn the map'
    );
  });
});
