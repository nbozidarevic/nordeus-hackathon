// Pure dual-stick math (tested in node; ui/touch.js binds it to Phaser).
// Sticks are dynamic-origin: touchdown sets the origin, drag deflects.

/**
 * Normalized stick deflection for a drag from origin to (x, y).
 * @returns {{x, y, mag}} — x/y in -1..1 (clamped to the radius circle),
 * mag 0..1, forced to 0 inside the deadzone.
 */
export function stickVector(ox, oy, x, y, radius = 60, deadzone = 0.15) {
  const dx = (x - ox) / radius;
  const dy = (y - oy) / radius;
  const len = Math.hypot(dx, dy);
  if (len < deadzone) return { x: 0, y: 0, mag: 0 };
  const clamped = Math.min(1, len);
  const nx = (dx / len) * clamped;
  const ny = (dy / len) * clamped;
  return { x: nx, y: ny, mag: clamped };
}
