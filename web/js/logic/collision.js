// Wall collision (port of Unit/Projectile fCollisionWithMap + Creep wall
// backtrack). Quest walls are baked into a 16px bit-grid JSON at build
// time (see assets/maps/quest.grid.json); rush has no walls (null grid =
// everything open). All helpers are pure and unit-tested; the scene glue
// (revert/slide + body sync) lives in GameScene/creeps/player.

// Decode base64 bit-grid bytes in node (Buffer) or the browser (atob).
export function decodeGridBits(base64) {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(base64, 'base64'));
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Wrap a parsed grid JSON ({cell, cols, rows, world, bits}) for queries.
export function makeWallGrid(json) {
  if (!json) return null;
  return {
    cell: json.cell,
    cols: json.cols,
    rows: json.rows,
    world: json.world,
    bytes: decodeGridBits(json.bits),
  };
}

// True when the point is inside a wall. Null grid = open; out of bounds =
// solid (the original treats leaving the map as a collision too).
export function isSolid(grid, x, y) {
  if (!grid) return false;
  const cx = Math.floor(x / grid.cell);
  const cy = Math.floor(y / grid.cell);
  if (cx < 0 || cy < 0 || cx >= grid.cols || cy >= grid.rows) return true;
  const bit = cy * grid.cols + cx;
  return (grid.bytes[Math.floor(bit / 8)] & (1 << (bit % 8))) !== 0;
}

// True when a circle overlaps any wall (center + 8 perimeter samples).
export function circleHitsWall(grid, x, y, radius) {
  if (!grid) return false;
  if (isSolid(grid, x, y)) return true;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (isSolid(grid, x + Math.cos(a) * radius, y + Math.sin(a) * radius)) return true;
  }
  return false;
}

// Axis-separated slide (port of Player movement): commit the X step unless
// it hits a wall, then the Y step. Returns the resolved position.
export function slideMove(grid, x, y, nx, ny, radius) {
  if (!grid) return { x: nx, y: ny };
  let rx = x;
  let ry = y;
  if (!circleHitsWall(grid, nx, y, radius)) rx = nx;
  if (!circleHitsWall(grid, rx, ny, radius)) ry = ny;
  return { x: rx, y: ry };
}

// True when a circle of `radius` slides along the straight segment
// without touching walls (sampled every 8px). Radius matters: a
// center-line check reports clear while the body still grazes a corner.
// Null grid = open. Used to exit creep detours once the chase is clear.
export function hasLineOfSight(grid, x0, y0, x1, y1, radius = 0) {
  if (!grid) return true;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
  for (let i = 1; i <= steps; i++) {
    if (circleHitsWall(grid, x0 + (dx * i) / steps, y0 + (dy * i) / steps, radius)) return false;
  }
  return true;
}

// Scene glue (not pure): Arcade moves bodies in world.update but only syncs
// sprites from bodies in world postUpdate — which runs AFTER scene.update.
// A resolve running in scene.update therefore MUST read body positions
// (fresh) rather than sprite positions (one step stale), and MUST write
// the body (the authority postUpdate syncs from). Reading sprites makes
// the resolve accept stale-open positions while the fresh body carries
// the penetration through postUpdate into the render.
export function bodyCenter(body) {
  if (!body || !body.position) return null;
  return { x: body.position.x + body.halfWidth, y: body.position.y + body.halfHeight };
}

// Re-sync an Arcade body after its sprite was teleported by a wall
// resolve. Arcade overwrites sprite positions from bodies every step,
// so moving the sprite alone would be lost. Origin-aware: the frame
// top-left sits at position minus origin*size (the player rotates about
// its eye at origin (0.5, 0.66)), with the body centered in the frame.
export function syncBodyToSprite(sprite) {
  const body = sprite?.body;
  if (!body || !body.position) return;
  const w = sprite.width ?? body.width;
  const h = sprite.height ?? body.height;
  const ox = sprite.originX ?? 0.5;
  const oy = sprite.originY ?? 0.5;
  const fx = sprite.x - ox * w;
  const fy = sprite.y - oy * h;
  body.position.set(fx + (w - body.width) / 2, fy + (h - body.height) / 2);
  if (body.prev) body.prev.set(body.position.x, body.position.y);
  // prevFrame is the baseline World.postUpdate diffs against (sprite +=
  // position - prevFrame, same frame, before the next step can re-snapshot
  // it). Leave it stale and a reused bullet catapults by (new - old spot)
  // one tick after firing, then dies instantly of range — invisible shots.
  if (body.prevFrame) body.prevFrame.set(body.position.x, body.position.y);
}
