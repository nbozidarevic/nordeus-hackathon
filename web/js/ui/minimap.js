// Corner minimap, faithful to MiniMap.cs: the original 220x220 art at the
// original scale (min(viewport)/1000 = 0.72 at 720p -> 158px), pinned to
// the BOTTOM-LEFT, map dimmed to 50%, dots drawn as rects — towers blue,
// barracks pink, creeps red 3x3, player green 3x3. No viewport rect (the
// original has none). Phaser is a global, never imported.
//
// Wiring (integrator):
//   // preload(): this.load.image('minimap-quest', 'assets/maps/quest-minimap.png');
//   //            this.load.image('minimap-rush', 'assets/maps/rush-minimap.png');
//   this.minimap = new Minimap({ scene: this, mode: this.modeKey });
//   // in update():
//   this.minimap.update({
//     playerX: this.player.x, playerY: this.player.y,
//     worldW: WORLD_WIDTH, worldH: WORLD_HEIGHT,
//     towers: alive towers as { x, y, size }, // blue rects
//     barracks: alive barracks as { x, y, size }, // pink rects
//     creepGroup: this.creeps.group, // live creeps as red 3x3
//   });
import { uiRootPos } from '../display.js';
// MiniMap.cs: d = min(ViewportY, ViewportX)/1000, art 220x220 at (0, H-h).
const ART = 220;
const SCALE = 720 / 1000;
const SIZE = Math.round(ART * SCALE); // 158
const DEPTH = 1100;

export class Minimap {
  constructor({ scene, mode = 'quest' }) {
    this.scene = scene;
    this.mode = mode;
    this.x = 0;
    this.y = 720 - SIZE; // 562
    this.w = SIZE;
    this.h = SIZE;

    const key = mode === 'rush' ? 'minimap-rush' : 'minimap-quest';
    if (scene.textures.exists(key)) {
      this.bg = scene.add
        .image(this.x + this.w / 2, this.y + this.h / 2, key)
        .setDisplaySize(this.w, this.h)
        .setAlpha(0.5);
    } else {
      this.bg = scene.add.rectangle(
        this.x + this.w / 2,
        this.y + this.h / 2,
        this.w,
        this.h,
        0x0b0b0d
      );
      this.bg.setStrokeStyle(2, 0x1e6fb8);
    }
    this.bg.setScrollFactor(1).setDepth(DEPTH);
    this.gfx = scene.add.graphics().setScrollFactor(1).setDepth(DEPTH + 1);
    // One world-locked container, re-pinned to the camera scroll by
    // GameScene (scrollFactor-0 breaks under camera zoom); bg then dots.
    const at = uiRootPos(scene);
    this.container = scene.add.container(at.x, at.y).setDepth(DEPTH).setScrollFactor(1);
    this.container.add([this.bg, this.gfx]);
  }

  toMap(px, py, worldW, worldH) {
    const mx = this.x + (Math.max(0, Math.min(worldW, px)) / worldW) * this.w;
    const my = this.y + (Math.max(0, Math.min(worldH, py)) / worldH) * this.h;
    return { x: mx, y: my };
  }

  dot(x, y, w, h) {
    // Rect dots centered on the mapped point, matching the stretched
    // footprint rects MiniMap.cs draws (no circle AA at this size).
    this.gfx.fillRect(x - w / 2, y - h / 2, w, h);
  }

  update({
    playerX = 0,
    playerY = 0,
    worldW = 1,
    worldH = 1,
    towers = [],
    barracks = [],
    creepGroup = null,
  } = {}) {
    const g = this.gfx;
    g.clear();

    // Towers (blue) and barracks (pink) as footprint-scaled rects.
    g.fillStyle(0x2f6df6, 1);
    for (const h of towers) {
      if (!h || typeof h.x !== 'number' || typeof h.y !== 'number') continue;
      const m = this.toMap(h.x, h.y, worldW, worldH);
      const s = Math.max(3, ((h.size || 160) / worldW) * this.w);
      this.dot(m.x, m.y, s, s);
    }
    g.fillStyle(0xff9ebb, 1);
    for (const h of barracks) {
      if (!h || typeof h.x !== 'number' || typeof h.y !== 'number') continue;
      const m = this.toMap(h.x, h.y, worldW, worldH);
      const s = Math.max(3, ((h.size || 244) / worldW) * this.w);
      this.dot(m.x, m.y, s, s);
    }

    // Creep dots (red 3x3). Iterates the live group — zero per-frame alloc.
    if (creepGroup) {
      g.fillStyle(0xc9333b, 1);
      for (const c of creepGroup.getChildren()) {
        if (!c.active) continue;
        const m = this.toMap(c.x, c.y, worldW, worldH);
        this.dot(m.x, m.y, 3, 3);
      }
    }

    // Player dot (playerMinimap.png green 3x3).
    const p = this.toMap(playerX, playerY, worldW, worldH);
    g.fillStyle(0x22b14c, 1);
    this.dot(p.x, p.y, 3, 3);
  }

  destroy() {
    this.container?.destroy(true);
    this.container = null;
  }
}
