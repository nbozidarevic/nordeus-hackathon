// Minimal dual-stick touch controls: left half = move stick, right half =
// aim + fire stick (fires while deflected past the deadzone). Dynamic
// origins at touchdown, rendered as translucent base + knob. Inert on
// desktop (pointer1/2 never go down without touch). Phaser is a global.
//
// The player consumes state each frame: move {x,y} (active when the left
// stick is held), aimAngle + firing (right stick past FIRE_MAG).
import { UI_SCALE, uiRootPos } from '../display.js';
import { stickVector } from '../logic/touch.js';

const RADIUS = 60; // game px
const FIRE_MAG = 0.25; // right-stick deflection that holds the trigger
const DEPTH = 1500;

export class TouchSticks {
  constructor(scene) {
    this.scene = scene;
    scene.input.addPointer(2);
    // pointerId -> { side: 'move'|'aim', ox, oy }
    this.sticks = new Map();
    this.move = { x: 0, y: 0 };
    this.moveActive = false;
    this.aimAngle = 0;
    this.aimActive = false;
    this.firing = false;

    const at = uiRootPos(scene);
    this.container = scene.add.container(at.x, at.y).setDepth(DEPTH).setScrollFactor(1);
    this.gfx = scene.add.graphics().setScrollFactor(1).setDepth(DEPTH);
    this.container.add(this.gfx);
  }

  get anyDown() {
    return this.sticks.size > 0;
  }

  halfWidth() {
    return (this.scene.cameras.main?.width ?? 1280) / 2;
  }

  update() {
    const pointers = [this.scene.input.pointer1, this.scene.input.pointer2].filter(Boolean);
    const seen = new Set();
    for (const p of pointers) {
      if (!p.isDown) continue;
      seen.add(p.id);
      // Pointer coords are backbuffer px; the stick layer is authored in
      // 1280x720 logical coords like all screen-space UI.
      const sx = p.x / UI_SCALE;
      const sy = p.y / UI_SCALE;
      let st = this.sticks.get(p.id);
      if (!st) {
        st = { side: p.x < this.halfWidth() ? 'move' : 'aim', ox: sx, oy: sy };
        this.sticks.set(p.id, st);
      }
      st.x = sx;
      st.y = sy;
    }
    for (const id of [...this.sticks.keys()]) {
      if (!seen.has(id)) this.sticks.delete(id);
    }

    this.moveActive = false;
    this.aimActive = false;
    this.firing = false;
    for (const st of this.sticks.values()) {
      const v = stickVector(st.ox, st.oy, st.x ?? st.ox, st.y ?? st.oy, RADIUS);
      st.vx = v.x;
      st.vy = v.y;
      if (st.side === 'move') {
        this.move = { x: v.x, y: v.y };
        this.moveActive = v.mag > 0;
      } else {
        this.aimActive = v.mag > 0;
        this.firing = v.mag >= FIRE_MAG;
        if (this.aimActive) this.aimAngle = Math.atan2(v.y, v.x);
      }
    }
    this.draw();
  }

  draw() {
    const g = this.gfx;
    g.clear();
    for (const st of this.sticks.values()) {
      g.fillStyle(0xf4f1ea, 0.22);
      g.fillCircle(st.ox, st.oy, RADIUS);
      g.lineStyle(2, 0xf4f1ea, 0.4);
      g.strokeCircle(st.ox, st.oy, RADIUS);
      g.fillStyle(st.side === 'aim' && this.firing ? 0xc9333b : 0xf4f1ea, 0.55);
      g.fillCircle(st.ox + (st.vx ?? 0) * RADIUS, st.oy + (st.vy ?? 0) * RADIUS, 24);
    }
  }

  destroy() {
    this.container?.destroy(true);
    this.container = null;
  }
}
