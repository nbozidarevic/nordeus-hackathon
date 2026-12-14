import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADJACENCY,
  BARRACK_PATHS,
  CONTROL_POINTS,
  CONTROL_POINT_RADIUS,
  EDGES,
  NUM_CONTROL_POINTS,
  PATHS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  neighborsOf,
  nextWaypoint,
  pingPong,
} from '../js/logic/paths.js';

describe('paths (ported from InGameScreen.cs)', () => {
  it('has 42 control points, 1-indexed', () => {
    assert.equal(NUM_CONTROL_POINTS, 42);
    assert.equal(CONTROL_POINTS.length, 43);
    assert.equal(CONTROL_POINTS[0], null);
    for (let i = 1; i <= NUM_CONTROL_POINTS; i++) {
      assert.ok(CONTROL_POINTS[i], `point ${i} exists`);
    }
  });

  it('keeps every control point inside the world', () => {
    for (let i = 1; i <= NUM_CONTROL_POINTS; i++) {
      const p = CONTROL_POINTS[i];
      assert.ok(p.x >= 0 && p.x <= WORLD_WIDTH, `point ${i} x in bounds`);
      assert.ok(p.y >= 0 && p.y <= WORLD_HEIGHT, `point ${i} y in bounds`);
    }
  });

  it('spot-checks known control-point coordinates', () => {
    assert.deepEqual(CONTROL_POINTS[5], { x: 1111, y: 3050 });
    assert.deepEqual(CONTROL_POINTS[15], { x: 100, y: 100 });
    assert.deepEqual(CONTROL_POINTS[38], { x: 3440, y: 647 });
  });

  it('builds a symmetric adjacency graph', () => {
    // Every edge appears in both directions, like the mirrored matrix.
    for (const [a, b] of EDGES) {
      assert.ok(ADJACENCY[a].includes(b), `${a} -> ${b}`);
      assert.ok(ADJACENCY[b].includes(a), `${b} -> ${a}`);
    }
    // Spot-checks against the source listing.
    assert.deepEqual([...neighborsOf(5)].sort((x, y) => x - y), [3, 6, 10, 12]);
    assert.deepEqual([...neighborsOf(1)].sort((x, y) => x - y), [2, 10]);
    assert.deepEqual([...neighborsOf(38)].sort((x, y) => x - y), [22, 23, 24, 36, 37, 39, 41, 42]);
  });

  it('exposes 2 + 4 + 4 + 3 + 2 barrack paths', () => {
    assert.equal(BARRACK_PATHS.paths1.length, 2);
    assert.equal(BARRACK_PATHS.paths2.length, 4);
    assert.equal(BARRACK_PATHS.paths3.length, 4);
    assert.equal(BARRACK_PATHS.paths4.length, 3);
    assert.equal(BARRACK_PATHS.paths5.length, 2);
    assert.equal(PATHS.length, 15);
  });

  it('keeps every path on valid point ids', () => {
    // Note: paths are waypoint lists, not graph walks — the original creeps
    // fly straight between waypoints (e.g. paths3 goes 20 -> 19 with no
    // direct edge), so steps are NOT required to be graph edges.
    for (const { key, nodes } of PATHS) {
      assert.ok(nodes.length >= 2, `${key} path has steps`);
      for (const id of nodes) {
        assert.ok(id >= 1 && id <= NUM_CONTROL_POINTS, `${key} id ${id} valid`);
      }
    }
    assert.deepEqual(BARRACK_PATHS.paths1[0], [15, 11, 10, 5]);
    assert.deepEqual(BARRACK_PATHS.paths2[1], [1, 2, 3, 5, 12, 13, 18]);
    assert.deepEqual(BARRACK_PATHS.paths5[1], [38, 36, 40, 35, 33, 32, 31]);
  });

  it('ping-pongs routes there-and-back like the Creep constructor', () => {
    assert.deepEqual(pingPong([15, 11, 10, 5]), [15, 11, 10, 5, 5, 10, 11, 15]);
  });

  it('nextWaypoint advances along the ping-ponged route and wraps', () => {
    const first = nextWaypoint(0, -1);
    assert.equal(first.pointId, 15);
    assert.equal(first.nodeIndex, 0);
    const second = nextWaypoint(0, 0);
    assert.equal(second.pointId, 11);
    assert.deepEqual({ x: second.x, y: second.y }, CONTROL_POINTS[11]);
    // Route length is 8, so index 7 wraps back to 0.
    const wrapped = nextWaypoint(0, 7);
    assert.equal(wrapped.nodeIndex, 0);
    assert.equal(wrapped.pointId, 15);
    assert.equal(nextWaypoint(999, 0), null);
  });

  it('uses a 100px arrival radius', () => {
    assert.equal(CONTROL_POINT_RADIUS, 100);
  });
});
