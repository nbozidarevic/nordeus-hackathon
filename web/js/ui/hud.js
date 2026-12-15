// Bottom stats strip, faithful to StatsBar.cs: a translucent black bar with
// the original info-bar.png labels and white value text (HP bare, XP
// "n / m", LEVEL bare, DAMAGE "base+bonus", MONEY bare), plus owned item
// icons (50px art at 0.52 scale). No top HUD — the original has none.
// Phaser is a global, never imported.
//
// Usage:
//   this.hud = new Hud({ scene: this });
//   this.hud.update({ health, level, xp, xpNext, money, owned, damage });
import { UI_SCALE, uiRootPos } from '../display.js';

// StatsBar.cs at 720p (d = 720/1000 = 0.72): strip height 40*d,
// info panel 601*d wide starting at minimap width + 20.
const SCALE = 720 / 1000;
const STRIP_H = Math.round(40 * SCALE); // 29
const STRIP_Y = 720 - STRIP_H; // 691
const MMAP_W = 158; // minimap width; the strip starts here
const PANEL_X = MMAP_W + 20;
const PANEL_W = Math.round(601 * SCALE); // 433
// Text top: Inter 15px digit ink centers 7.5px below it (measured off the
// rendered canvas), and the art's label glyphs center at strip+14.04 —
// so 698 lands both on the strip middle (705.5).
const TEXT_Y = 698;
const POS = {
  hp: MMAP_W + 95 * SCALE, // 226
  exp: MMAP_W + 230 * SCALE, // 324
  level: MMAP_W + 405 * SCALE, // 450
  dmg: MMAP_W + 525 * SCALE, // 536
  money: MMAP_W + 640 * SCALE, // 619
};
// Item icons: x0 = 1000*d, art 50px at (d-0.2) scale, 3px gaps.
const ITEM_X0 = 1000 * SCALE; // 720
const ITEM_SCALE = SCALE - 0.2; // 0.52 -> 26px
const ITEM_STEP = 50 * ITEM_SCALE + 3; // 29
const ITEM_Y = Math.round(720 - 39 * SCALE); // 692
const ITEM_KEY = { potion: 1, blaster: 2, boots: 3, necklace: 4, goggles: 5, booster: 6 };

export class Hud {
  constructor({ scene }) {
    this.scene = scene;
    const s = scene;
    const depth = 1000;
    // One world-locked container, re-pinned to the camera scroll by
    // GameScene (scrollFactor-0 breaks under camera zoom).
    const at = uiRootPos(s);
    this.container = s.add.container(at.x, at.y).setDepth(depth).setScrollFactor(1);
    const pin = (obj) => {
      this.container.add(obj);
      return obj.setScrollFactor(1).setDepth(depth);
    };

    // Translucent black strip behind the panel + values.
    this.strip = pin(s.add.rectangle(MMAP_W, STRIP_Y, 1280 - MMAP_W, STRIP_H, 0x000000, 0.5).setOrigin(0, 0));
    // Original label art (HP | XP | LEVEL | DAMAGE | MONEY).
    if (s.textures.exists('info-bar')) {
      this.panel = pin(s.add.image(PANEL_X, STRIP_Y, 'info-bar').setOrigin(0, 0).setDisplaySize(PANEL_W, STRIP_H));
    }

    const style = { fontFamily: 'Inter, sans-serif', fontSize: '15px', color: '#ffffff', resolution: UI_SCALE };
    this.hpText = pin(s.add.text(POS.hp, TEXT_Y, '', style));
    this.expText = pin(s.add.text(POS.exp, TEXT_Y, '', style));
    this.levelText = pin(s.add.text(POS.level, TEXT_Y, '', style));
    this.dmgText = pin(s.add.text(POS.dmg, TEXT_Y, '', style));
    this.moneyText = pin(s.add.text(POS.money, TEXT_Y, '', style));

    // Owned item icons (the potion is consumable — never shown, like the
    // original, which only draws player.items).
    this.icons = [];
    for (let i = 0; i < 6; i++) {
      const icon = s.add.image(ITEM_X0 + i * ITEM_STEP, ITEM_Y, 'item-1').setOrigin(0, 0);
      icon.setScale(ITEM_SCALE);
      icon.setVisible(false);
      pin(icon);
      this.icons.push(icon);
    }

    // Low-HP vignette (a kindness the original lacks): full-screen red
    // border below 30% HP, hidden by default. Its own layer UNDER the
    // strip/minimap (depth 999 vs 1000+) so the red edge never tints UI.
    this.vigContainer = s.add.container(at.x, at.y).setDepth(999).setScrollFactor(1);
    this.vignette = s.add.rectangle(640, 360, 1280, 720);
    this.vignette.setStrokeStyle(48, 0xc9333b, 0.85);
    this.vignette.setFillStyle(0xc9333b, 0);
    this.vignette.setScrollFactor(1).setDepth(999);
    this.vignette.setVisible(false);
    this.vigContainer.add(this.vignette);
  }

  showLowHp(on) {
    this.vignette.setVisible(!!on);
  }

  update(state) {
    const {
      health = 0,
      level = 1,
      money = 0,
      xp = 0,
      xpNext = 1,
      owned = [],
      damage = '',
    } = state;

    this.hpText.setText(`${Math.max(0, Math.ceil(health))}`);
    this.expText.setText(`${Math.floor(xp)} / ${xpNext}`);
    this.levelText.setText(`${level}`);
    this.dmgText.setText(damage);
    this.moneyText.setText(`${money}`);

    const shown = owned.filter((k) => k !== 'potion');
    this.icons.forEach((icon, i) => {
      const key = shown[i];
      if (key && ITEM_KEY[key]) {
        icon.setTexture(`item-${ITEM_KEY[key]}`).setVisible(true);
      } else {
        icon.setVisible(false);
      }
    });
  }

  destroy() {
    this.container?.destroy(true);
    this.container = null;
    this.vigContainer?.destroy(true);
    this.vigContainer = null;
  }
}
