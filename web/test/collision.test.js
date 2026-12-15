import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { bodyCenter, circleHitsWall, decodeGridBits, hasLineOfSight, isSolid, makeWallGrid, slideMove, syncBodyToSprite } from '../js/logic/collision.js';

// 4x4 grid, 16px cells (world 64x64). Wall column at cx=2 (x 32..48),
// plus one wall cell at (cx=0, cy=3).
function testGrid() {
  const bits = new Uint8Array(2); // 16 bits
  const set = (cx, cy) => {
    const bit = cy * 4 + cx;
    bits[Math.floor(bit / 8)] |= 1 << (bit % 8);
  };
  set(2, 0);
  set(2, 1);
  set(2, 2);
  set(2, 3);
  set(0, 3);
  return makeWallGrid({
    cell: 16,
    cols: 4,
    rows: 4,
    world: 64,
    bits: Buffer.from(bits).toString('base64'),
  });
}

describe('collision', () => {
  it('decodes base64 bits round-trip', () => {
    const bytes = decodeGridBits(Buffer.from([0xa5, 0x10]).toString('base64'));
    assert.deepEqual([...bytes], [0xa5, 0x10]);
  });

  it('makeWallGrid passes null through (rush has no walls)', () => {
    assert.equal(makeWallGrid(null), null);
    assert.equal(isSolid(null, 10, 10), false);
    assert.equal(circleHitsWall(null, 10, 10, 25), false);
    assert.deepEqual(slideMove(null, 1, 2, 30, 40, 25), { x: 30, y: 40 });
  });

  it('queries cells: open vs wall vs out of bounds', () => {
    const g = testGrid();
    assert.equal(isSolid(g, 8, 8), false); // cx=0,cy=0 open
    assert.equal(isSolid(g, 40, 8), true); // cx=2 wall column
    assert.equal(isSolid(g, 40, 56), true); // cx=2,cy=3
    assert.equal(isSolid(g, 8, 56), true); // cx=0,cy=3
    assert.equal(isSolid(g, 24, 56), false); // cx=1,cy=3 open
    assert.equal(isSolid(g, -1, 8), true); // out of bounds = solid
    assert.equal(isSolid(g, 64, 8), true);
    assert.equal(isSolid(g, 8, 64), true);
  });

  it('detects circle overlap via perimeter samples', () => {
    const g = testGrid();
    // Center left of the wall column, radius reaching into it.
    assert.equal(circleHitsWall(g, 20, 24, 15), true);
    // Small circle fully in the open area.
    assert.equal(circleHitsWall(g, 8, 8, 5), false);
    // Center inside the wall.
    assert.equal(circleHitsWall(g, 40, 24, 1), true);
  });

  it('slides along walls axis by axis', () => {
    const g = testGrid();
    // Diagonal into the wall column: X blocked, Y free -> slides down.
    const slide = slideMove(g, 20, 24, 40, 40, 5);
    assert.equal(slide.x, 20);
    assert.equal(slide.y, 40);
    // Open diagonal: both commit.
    assert.deepEqual(slideMove(g, 8, 8, 16, 16, 5), { x: 16, y: 16 });
    // Into the corner cell (0,3): X commits, Y blocked.
    const corner = slideMove(g, 24, 40, 8, 56, 5);
    assert.equal(corner.x, 8);
    assert.equal(corner.y, 40);
  });

  it('traces line of sight across the wall column', () => {
    const g = testGrid();
    assert.equal(hasLineOfSight(g, 8, 8, 56, 8), false); // through cx=2
    assert.equal(hasLineOfSight(g, 8, 8, 8, 40), true); // open column
    assert.equal(hasLineOfSight(g, 8, 8, 40, 8), false); // ends in the wall
    assert.equal(hasLineOfSight(null, 0, 0, 999, 999), true); // rush: open
    // Radius-aware: center line at x=28 is open, but r=5 grazes cx=2.
    assert.equal(hasLineOfSight(g, 28, 8, 28, 40), true);
    assert.equal(hasLineOfSight(g, 28, 8, 28, 40, 5), false);
  });

  it('reads body centers and re-syncs bodies (null-safe stubs)', () => {
    const makeBody = () => {
      const position = { x: 100, y: 200, set(x, y) { this.x = x; this.y = y; } };
      const prev = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; } };
      const prevFrame = { x: -500, y: 900, set(x, y) { this.x = x; this.y = y; } };
      return { position, prev, prevFrame, halfWidth: 25, halfHeight: 25, width: 50, height: 50 };
    };
    const body = makeBody();
    assert.deepEqual(bodyCenter(body), { x: 125, y: 225 });
    assert.equal(bodyCenter(null), null);
    assert.equal(bodyCenter({}), null);
    syncBodyToSprite({ x: 130, y: 230, width: 50, height: 50, originX: 0.5, originY: 0.5, body });
    assert.deepEqual([body.position.x, body.position.y], [105, 205]);
    assert.deepEqual([body.prev.x, body.prev.y], [105, 205]);
    // Stale prevFrame catapults reused bullets via World.postUpdate
    // (sprite += position - prevFrame), so it must reset with the rest.
    assert.deepEqual([body.prevFrame.x, body.prevFrame.y], [105, 205]);
    // Eye origin (0.5, 0.66): frame top-left, not position minus half.
    const eye = makeBody();
    syncBodyToSprite({ x: 130, y: 230, width: 50, height: 50, originX: 0.5, originY: 33 / 50, body: eye });
    assert.deepEqual([eye.position.x, eye.position.y], [105, 197]);
    syncBodyToSprite(null); // must not throw
    syncBodyToSprite({}); // must not throw
    const bare = makeBody();
    delete bare.prev;
    delete bare.prevFrame;
    syncBodyToSprite({ x: 130, y: 230, width: 50, height: 50, body: bare }); // must not throw
    assert.deepEqual([bare.position.x, bare.position.y], [105, 205]);
  });

  it('loads the real baked quest grid: walls exist, spawns open', async () => {
    const fs = await import('node:fs');
    const json = JSON.parse(
      fs.readFileSync(new URL('../assets/maps/quest.grid.json', import.meta.url))
    );
    const g = makeWallGrid(json);
    assert.equal(g.cell, 16);
    assert.equal(g.cols, 256);
    assert.equal(g.rows, 256);
    // Somewhere in the maze there are walls (spot-check a known wall band
    // near the top-left red region) and open corridors.
    let solid = 0;
    let open = 0;
    for (let y = 0; y < 4096; y += 64) {
      for (let x = 0; x < 4096; x += 64) {
        if (isSolid(g, x, y)) solid++;
        else open++;
      }
    }
    assert.ok(solid > 1000, `expected many walls, got ${solid}`);
    assert.ok(open > 1000, `expected many open cells, got ${open}`);
    // Player spawn box (top-left 1109,3065 size 50) is open with margin.
    for (let dy = -8; dy <= 58; dy += 4) {
      for (let dx = -8; dx <= 58; dx += 4) {
        assert.equal(isSolid(g, 1109 + dx, 3065 + dy), false, `spawn blocked at ${dx},${dy}`);
      }
    }
  });
});
