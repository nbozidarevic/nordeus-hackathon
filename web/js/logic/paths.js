// Quest control points, adjacency graph, and barrack waypoint paths.
// Ported 1:1 from InGameScreen.cs (InitializeControlPointsAndGraph,
// InitializeCreepPaths). Pure data + helpers — no Phaser or DOM
// dependencies, covered by test/paths.test.js.
//
// Coordinate notes:
// - Point ids are 1-based, exactly as in the original (CONTROL_POINTS[0]
//   is null so ids index straight in).
// - EDGES lists each undirected link once, in source order; the original
//   then mirrors them, so neighborsOf() returns both directions.

export const NUM_CONTROL_POINTS = 42;
export const CONTROL_POINT_RADIUS = 100; // r1 in the original; waypoint arrival radius

// World size in px. The original loads it from the map texture; the data
// here needs room for control points up to (4025, 4000) and rush barracks
// ending at 3800 + 244 = 4044, so 4096 x 4096 is the tight power of two.
export const WORLD_WIDTH = 4096;
export const WORLD_HEIGHT = 4096;

export const CONTROL_POINTS = [
  null,
  { x: 212, y: 3774 }, // 1
  { x: 734, y: 3774 }, // 2
  { x: 1148, y: 3432 }, // 3
  { x: 1550, y: 4000 }, // 4
  { x: 1111, y: 3050 }, // 5
  { x: 1715, y: 3050 }, // 6
  { x: 2050, y: 3305 }, // 7
  { x: 2050, y: 2800 }, // 8
  { x: 2440, y: 3050 }, // 9
  { x: 120, y: 3050 }, // 10
  { x: 140, y: 2688 }, // 11
  { x: 1125, y: 1865 }, // 12
  { x: 1120, y: 817 }, // 13
  { x: 1120, y: 100 }, // 14
  { x: 100, y: 100 }, // 15
  { x: 1828, y: 160 }, // 16
  { x: 2074, y: 180 }, // 17
  { x: 1838, y: 755 }, // 18
  { x: 2103, y: 1381 }, // 19
  { x: 1750, y: 1711 }, // 20
  { x: 1837, y: 2150 }, // 21
  { x: 2809, y: 116 }, // 22
  { x: 2896, y: 669 }, // 23
  { x: 2829, y: 1238 }, // 24
  { x: 2822, y: 1500 }, // 25
  { x: 2474, y: 2000 }, // 26
  { x: 2251, y: 2168 }, // 27
  { x: 2760, y: 3105 }, // 28
  { x: 3438, y: 4000 }, // 29
  { x: 3396, y: 3090 }, // 30
  { x: 4000, y: 4000 }, // 31
  { x: 4000, y: 3100 }, // 32
  { x: 4025, y: 2605 }, // 33
  { x: 3450, y: 1950 }, // 34
  { x: 3976, y: 1929 }, // 35
  { x: 3977, y: 1222 }, // 36
  { x: 3470, y: 1050 }, // 37
  { x: 3440, y: 647 }, // 38
  { x: 4000, y: 640 }, // 39
  { x: 3980, y: 1515 }, // 40
  { x: 3441, y: 129 }, // 41
  { x: 3989, y: 120 }, // 42
];

export const EDGES = [
  [1, 2], [1, 10],
  [2, 3], [2, 4],
  [3, 4], [3, 5],
  [4, 29],
  [5, 6], [5, 10], [5, 12],
  [6, 7], [6, 8],
  [7, 9],
  [8, 9],
  [9, 28],
  [10, 11],
  [11, 12], [11, 15],
  [12, 13],
  [13, 14], [13, 16], [13, 18],
  [14, 15], [14, 16], [14, 18],
  [16, 17], [16, 18],
  [17, 18], [17, 19],
  [18, 19], [18, 20],
  [20, 21],
  [21, 27],
  [22, 23], [22, 38], [22, 40],
  [23, 24], [23, 37], [23, 38], [23, 40],
  [24, 25], [24, 37], [24, 38],
  [25, 26],
  [26, 27], [26, 30],
  [28, 30], [28, 29],
  [29, 31],
  [30, 32], [30, 33],
  [31, 32],
  [32, 33],
  [33, 34], [33, 35],
  [34, 35], [34, 40],
  [35, 40],
  [36, 37], [36, 38], [36, 39], [36, 40],
  [37, 38], [37, 39],
  [38, 39], [38, 41], [38, 42],
  [39, 41], [39, 42],
  [41, 42],
];

// Adjacency lists, 1-indexed (index 0 unused), mirroring the original's
// symmetrized ControlPointsGraphList.
function buildAdjacency() {
  const adj = Array.from({ length: NUM_CONTROL_POINTS + 1 }, () => []);
  for (const [a, b] of EDGES) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return adj;
}

export const ADJACENCY = buildAdjacency();

export function neighborsOf(pointId) {
  return [...(ADJACENCY[pointId] ?? [])];
}

// Waypoint paths per barrack, exactly as built in InitializeCreepPaths.
// paths1 always exists (rush reuses it for all 8 barracks); paths2-5 are
// quest-only. Each path is a list of control-point ids.
export const BARRACK_PATHS = {
  paths1: [
    [15, 11, 10, 5],
    [15, 14, 13, 12, 5],
  ],
  paths2: [
    [1, 10, 5, 12],
    [1, 2, 3, 5, 12, 13, 18],
    [1, 2, 4, 29, 31],
    [1, 10, 5, 6, 7, 9],
  ],
  paths3: [
    [21, 20, 18, 13, 12, 5],
    [21, 20, 19, 17],
    [21, 27, 26, 30, 28, 9, 7, 6, 5],
    [21, 27, 26, 30, 28, 9, 8, 6, 5],
  ],
  paths4: [
    [34, 33, 30, 28, 9],
    [34, 33, 32, 31, 29, 4, 3, 5],
    [34, 33, 32, 31, 29, 28],
  ],
  paths5: [
    [38, 24, 25, 26, 30, 28],
    [38, 36, 40, 35, 33, 32, 31],
  ],
};

// Flat view: PATHS[i] = { key, nodes }. pathIndex in nextWaypoint refers here.
export const PATHS = Object.entries(BARRACK_PATHS).flatMap(([key, paths]) =>
  paths.map((nodes) => ({ key, nodes }))
);

// The original Creep constructor walks its path there and back: it appends
// the reversed path and loops forever. This rebuilds that full route.
export function pingPong(nodes) {
  return [...nodes, ...[...nodes].reverse()];
}

// Advance one waypoint along a patrol route. `route` is the (usually
// ping-ponged) id list the creep walks; returns the next waypoint's point
// id, position, and route index, wrapping around at the end.
export function nextWaypoint(pathIndex, nodeIndex) {
  const path = PATHS[pathIndex];
  if (!path) return null;
  const route = pingPong(path.nodes);
  const next = ((nodeIndex + 1) % route.length + route.length) % route.length;
  const pointId = route[next];
  const point = CONTROL_POINTS[pointId];
  return { pointId, x: point.x, y: point.y, nodeIndex: next };
}
