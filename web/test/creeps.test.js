import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CREEP_HEALTH, creepHealthAt, creepSpeedMult, detourAngle, separationAt } from '../js/entities/creeps.js';

// 16x16 stub grid, 16px cells. Wall column cx=5 plus wall rows from `rows`
// across cx 0..7 (a thick wall face to grind against).
function stubGrid(rows = []) {
  const bytes = new Uint8Array(32);
  const set = (cx, cy) => {
    const bit = cy * 16 + cx;
    bytes[bit >> 3] |= 1 << (bit % 8);
  };
  for (let cy = 0; cy < 16; cy++) set(5, cy);
  for (const cy of rows) for (let cx = 0; cx < 8; cx++) set(cx, cy);
  return { cell: 16, cols: 16, rows: 16, world: 256, bytes };
}

describe('creeps (ported from Creep.cs)', () => {
  it('spawns at 100 HP, +10 per minute of run time', () => {
    assert.equal(CREEP_HEALTH, 100);
    assert.equal(creepHealthAt(0), 100);
    assert.equal(creepHealthAt(59), 100);
    assert.equal(creepHealthAt(60), 110);
    assert.equal(creepHealthAt(300), 150);
    assert.equal(creepHealthAt(-5), 100);
  });

  it('adds +15 HP per player level (half the +29 heroes gain)', () => {
    assert.equal(creepHealthAt(0, 1), 100);
    assert.equal(creepHealthAt(0, 5), 160);
    assert.equal(creepHealthAt(120, 10), 100 + 20 + 135);
    assert.equal(creepHealthAt(0, 0), 100);
  });

  it('scales move speed +2%/level up to +30%', () => {
    const close = (v, e) => assert.ok(Math.abs(v - e) < 1e-9, `${v} ≈ ${e}`);
    close(creepSpeedMult(), 1);
    close(creepSpeedMult(1), 1);
    close(creepSpeedMult(10), 1.18);
    close(creepSpeedMult(16), 1.3);
    close(creepSpeedMult(99), 1.3);
    close(creepSpeedMult(0), 1);
  });

  it('detours perpendicular toward the open side', () => {
    const g = stubGrid();
    // Facing the wall column from (40,128): south is open.
    assert.equal(detourAngle(g, 40, 128, 0, 5, 1), Math.PI / 2);
    // North-first request honored when open.
    assert.equal(detourAngle(g, 40, 128, 0, 5, -1), -Math.PI / 2);
  });

  it('falls to the other side, then longer lookaheads, then null', () => {
    // South face walled at cy=10: side +1 falls through to north.
    assert.equal(detourAngle(stubGrid([10]), 40, 128, 0, 5, 1), -Math.PI / 2);
    // Both 40px lookaheads walled (cy=5 north, cy=10 south): the 80px
    // south step at (40,208) is open, so it still finds south.
    assert.equal(detourAngle(stubGrid([5, 10]), 40, 128, 0, 5, 1), Math.PI / 2);
    // Hemmed in on all four probes: no detour.
    assert.equal(detourAngle(stubGrid([3, 5, 10, 13]), 40, 128, 0, 5, 1), null);
    assert.equal(detourAngle(stubGrid([3, 5, 10, 13]), 40, 128, 0, 5, -1), null);
  });

  it('separates away from close neighbors, weighted by closeness', () => {
    const close = (v, e) => assert.ok(Math.abs(v - e) < 1e-9, `${v} ≈ ${e}`);
    // One neighbor 10px east: push is due west with weight 1 - 10/40.
    const p = separationAt(0, 0, [{ x: 10, y: 0 }], 40);
    close(p.x, -0.75);
    close(p.y, 0);
    // Symmetric pair cancels out.
    const q = separationAt(0, 0, [{ x: 10, y: 0 }, { x: -10, y: 0 }], 40);
    close(q.x, 0);
    close(q.y, 0);
    // Beyond the radius: nothing.
    const r = separationAt(0, 0, [{ x: 40, y: 0 }, { x: 100, y: 0 }], 40);
    assert.equal(r.x, 0);
    assert.equal(r.y, 0);
    // Self (exact overlap) skipped, not NaN.
    const s = separationAt(5, 5, [{ x: 5, y: 5 }], 40);
    assert.equal(s.x, 0);
    assert.equal(s.y, 0);
  });
});
