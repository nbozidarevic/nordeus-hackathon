// Corner minimap: readable-at-chaos navigation. Phaser is a global,
// never imported. Camera-pinned, depth 1100 (above the HUD at 1000).
//
// Fixed 140x100 at top-right, exactly over Hud's navy placeholder rect
// (x 1124..1264, y 48..148): this module draws OVER it, so the
// integrator does not need to remove the placeholder — though removing
// it is also fine.
//
// Background: 'minimap-quest' / 'minimap-rush' texture when the
// integrator has preloaded assets/maps/{quest,rush}-minimap.png under
// that key; otherwise a navy rect with a blue border. Dots + viewport
// are redrawn on a Graphics layer every update().
//
// Wiring (integrator):
//   // preload(): this.load.image('minimap-quest', 'assets/maps/quest-minimap.png');
//   //            this.load.image('minimap-rush', 'assets/maps/rush-minimap.png');
//   this.minimap = new Minimap({ scene: this, mode: this.modeKey });
//   // in update():
//   this.minimap.update({
//     playerX: this.player.x, playerY: this.player.y,
//     worldW: WORLD_WIDTH, worldH: WORLD_HEIGHT,
//     camX: this.cameras.main.scrollX, camY: this.cameras.main.scrollY,
//     viewW: 1280, viewH: 720,
//     towers: alive tower centers as { x, y }, // drawn blue (MiniMap.cs)
//     barracks: alive barrack centers as { x, y }, // drawn pink
//     creepGroup: this.creeps.group, // live creeps drawn as red dots
//   });
import { uiRootPos } from '../display.js';
const WIDTH = 140;
const HEIGHT = 100;
const DEPTH = 1100;
// Hud placeholder: rectangle(1264, 48, 140, 100) origin (1, 0).
const RIGHT = 1264;
const TOP = 48;

export class Minimap {
  constructor({ scene, mode = 'quest' }) {
    this.scene = scene;
    this.mode = mode;
    this.x = RIGHT - WIDTH; // 1124
    this.y = TOP; // 48
    this.w = WIDTH;
    this.h = HEIGHT;

    const key = mode === 'rush' ? 'minimap-rush' : 'minimap-quest';
    if (scene.textures.exists(key)) {
      // MiniMap.cs draws the map at 50% so the dots pop; same here.
      this.bg = scene.add
        .image(this.x + this.w / 2, this.y + this.h / 2, key)
        .setDisplaySize(this.w, this.h)
        .setAlpha(0.55);
    } else {
      this.bg = scene.add.rectangle(
        this.x + this.w / 2,
        this.y + this.h / 2,
        this.w,
        this.h,
        0x12283f
      );
      this.bg.setStrokeStyle(2, 0x1e6fb8);
    }
    this.bg.setScrollFactor(1).setDepth(DEPTH);
    this.gfx = scene.add.graphics().setScrollFactor(1).setDepth(DEPTH + 1);
    // One world-locked container, re-pinned to the camera scroll by
    // GameScene (scrollFactor-0 breaks under camera zoom); bg then dots,
    // like the old depth order.
    const at = uiRootPos(scene);
    this.container = scene.add.container(at.x, at.y).setDepth(DEPTH).setScrollFactor(1);
    this.container.add([this.bg, this.gfx]);
  }

  toMap(px, py, worldW, worldH) {
    const mx = this.x + (Math.max(0, Math.min(worldW, px)) / worldW) * this.w;
    const my = this.y + (Math.max(0, Math.min(worldH, py)) / worldH) * this.h;
    return { x: mx, y: my };
  }

  update({
    playerX = 0,
    playerY = 0,
    worldW = 1,
    worldH = 1,
    camX = 0,
    camY = 0,
    viewW = 1280,
    viewH = 720,
    towers = [],
    barracks = [],
    creepGroup = null,
  } = {}) {
    const g = this.gfx;
    g.clear();

    // Viewport rect (white, translucent).
    const tl = this.toMap(camX, camY, worldW, worldH);
    const br = this.toMap(camX + viewW, camY + viewH, worldW, worldH);
    g.lineStyle(1, 0xf4f1ea, 0.8);
    g.strokeRect(tl.x, tl.y, Math.max(2, br.x - tl.x), Math.max(2, br.y - tl.y));

    // MiniMap.cs colors: towers blue, barracks pink, creeps red 3x3.
    // (All-red dots were invisible on our red maps; the dimmed bg + the
    // original split palette fix that.)
    g.fillStyle(0x2f6df6, 1);
    for (const h of towers) {
      if (!h || typeof h.x !== 'number' || typeof h.y !== 'number') continue;
      const m = this.toMap(h.x, h.y, worldW, worldH);
      g.fillCircle(m.x, m.y, 2.5);
    }
    g.fillStyle(0xff9ebb, 1);
    for (const h of barracks) {
      if (!h || typeof h.x !== 'number' || typeof h.y !== 'number') continue;
      const m = this.toMap(h.x, h.y, worldW, worldH);
      g.fillCircle(m.x, m.y, 2.5);
    }

    // MiniMap.cs creep dots (red 3x3): smaller than buildings so the two
    // read apart. Iterates the live group — zero per-frame alloc.
    if (creepGroup) {
      g.fillStyle(0xc9333b, 0.85);
      for (const c of creepGroup.getChildren()) {
        if (!c.active) continue;
        const m = this.toMap(c.x, c.y, worldW, worldH);
        g.fillCircle(m.x, m.y, 1.5);
      }
    }

    // Player dot (bone white with gold ring).
    const p = this.toMap(playerX, playerY, worldW, worldH);
    g.fillStyle(0xf4f1ea, 1);
    g.fillCircle(p.x, p.y, 3);
    g.lineStyle(1, 0xf5b301, 1);
    g.strokeCircle(p.x, p.y, 4);
  }

  destroy() {
    this.container?.destroy(true);
    this.container = null;
  }
}
