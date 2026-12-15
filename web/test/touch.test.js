import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { stickVector } from '../js/logic/touch.js';

describe('touch sticks (pure math)', () => {
  it('returns zero inside the deadzone', () => {
    assert.deepEqual(stickVector(100, 100, 105, 100), { x: 0, y: 0, mag: 0 });
    assert.deepEqual(stickVector(100, 100, 100, 100), { x: 0, y: 0, mag: 0 });
  });

  it('normalizes deflection by the radius', () => {
    const v = stickVector(0, 0, 30, 0, 60);
    assert.ok(Math.abs(v.x - 0.5) < 1e-9);
    assert.equal(v.y, 0);
    assert.ok(Math.abs(v.mag - 0.5) < 1e-9);
  });

  it('clamps drags past the radius to the unit circle', () => {
    const v = stickVector(0, 0, 600, 0, 60);
    assert.deepEqual([v.x, v.y, v.mag], [1, 0, 1]);
    const d = stickVector(0, 0, 600, 600, 60);
    assert.ok(Math.abs(Math.hypot(d.x, d.y) - 1) < 1e-9);
  });

  it('keeps diagonal direction when clamped', () => {
    const v = stickVector(0, 0, 100, 100, 60);
    assert.ok(Math.abs(v.x - v.y) < 1e-9);
    assert.ok(v.x > 0.7 && v.x < 0.71);
  });

  it('respects a custom deadzone', () => {
    assert.equal(stickVector(0, 0, 20, 0, 60, 0.5).mag, 0);
    assert.ok(stickVector(0, 0, 40, 0, 60, 0.5).mag > 0);
  });
});
