import { ITEMS, buyItem } from '../logic/shop.js';
import { UI_SCALE, uiRootPos } from '../display.js';

// Shop overlay on the original shop.png art: B toggles, 1-6 buy via logic
// buyItem. Position + scale follow Shop.cs (d = min(viewport)/1500, pinned
// top-right over a 50% black underlay). The art's baked prices/names carry
// the info — including its quirks ("HELP POTION", "1880$", "NECKLACE") —
// exactly as shipped in 2013; the code prices (Shop.cs) rule at checkout.
//
// Two deliberate kindnesses vs the original: bought/unaffordable cells dim,
// and failed buys keep the panel open with the reason (the original closed
// silently). The game keeps running while shopping, like the original.
//
// Usage:
//   this.shop = new ShopPanel({
//     scene: this,
//     getState: () => ({ money, health, maxHealth, owned }),
//     applyPurchase: (result) => { ... },  // writes result back to the player
//     onToggle: (open) => { ... },         // optional hook
//   });
const REASONS = {
  'already-owned': 'Already owned',
  'not-enough-money': 'Not enough gold',
  'already-full': 'HP already full',
  'unknown-item': 'Unknown item',
};

// Shop.cs at 720p: d = 720/1500, art 878x1556 top-right.
const SCALE = 720 / 1500; // 0.48
const ART_W = 878;
const ART_H = 1556;
const PANEL_W = ART_W * SCALE; // 421
const PANEL_H = ART_H * SCALE; // 747 (27px bleed off-screen, like the original)
const PANEL_X = 1280 - PANEL_W; // 859
// Cell grid in art pixels (measured off the blue rules): cols x, rows y.
const COLS = [109, 329, 549, 769];
const ROWS = [398, 618, 838];

export class ShopPanel {
  constructor({ scene, getState, applyPurchase, onToggle, onPurchase }) {
    this.scene = scene;
    this.getState = getState;
    this.applyPurchase = applyPurchase;
    this.onToggle = onToggle ?? (() => {});
    this.onPurchase = onPurchase ?? (() => {});
    this.open = false;
    this.container = null;
    this.message = null;
    this.goldText = null;
    this.dims = [];

    scene.input.keyboard.on('keydown-B', () => this.toggle());
    scene.input.keyboard.on('keydown-E', () => this.toggle());
    // Digit keys via the raw event: Phaser's 'keydown-<name>' strings are
    // unreliable for numbers ('keydown-1' never fires), but event.key is.
    scene.input.keyboard.on('keydown', (event) => {
      if (!this.open) return;
      const slot = ['1', '2', '3', '4', '5', '6'].indexOf(event.key);
      if (slot >= 0) this.buy(slot);
    });

    // Touch-only SHOP toggle (top-right): phones have no B key. Lives in
    // its own pinned container so it survives panel open/close.
    this.buttonContainer = null;
    if (scene.sys.game.device.input.touch) {
      const at = uiRootPos(scene);
      this.buttonContainer = scene.add.container(at.x, at.y).setDepth(1500).setScrollFactor(1);
      const btn = scene.add
        .text(1264, 12, '◎ SHOP', {
          fontFamily: 'Inter, sans-serif', fontSize: '22px', color: '#f5b301', fontStyle: 'bold', resolution: UI_SCALE,
        })
        .setOrigin(1, 0)
        .setScrollFactor(1)
        .setDepth(1500)
        .setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => this.toggle());
      this.buttonContainer.add(btn);
    }
  }

  get isOpen() {
    return this.open;
  }

  toggle(force) {
    const next = force ?? !this.open;
    if (next === this.open) return;
    this.open = next;
    if (next) {
      this.render();
    } else {
      this.container?.destroy(true);
      this.container = null;
      this.dims = [];
    }
    this.onToggle(this.open);
  }

  close() {
    this.toggle(false);
  }

  buy(slot) {
    const item = ITEMS[slot];
    const { money, health, maxHealth, owned } = this.getState();
    const result = buyItem({ item, money, health, maxHealth, owned });
    this.onPurchase(item, result);
    if (result.ok) {
      this.applyPurchase(result);
      this.message.setText(`${item.name} purchased!`);
      this.message.setColor('#46c93a');
    } else {
      // Stays open on failure — the fix vs the original.
      this.message.setText(REASONS[result.reason] ?? result.reason);
      this.message.setColor('#c9333b');
    }
    this.refresh();
  }

  cellRect(i) {
    const c = i % 3;
    const r = Math.floor(i / 3);
    return {
      x: PANEL_X + COLS[c] * SCALE,
      y: ROWS[r] * SCALE,
      w: (COLS[c + 1] - COLS[c]) * SCALE,
      h: (ROWS[r + 1] - ROWS[r]) * SCALE,
    };
  }

  render() {
    const s = this.scene;
    const depth = 2000;
    const at = uiRootPos(s);
    this.container = s.add.container(at.x, at.y).setDepth(depth).setScrollFactor(1);

    // 50% black underlay, then the art (or a text fallback without it).
    const under = s.add.rectangle(PANEL_X, 0, PANEL_W, PANEL_H, 0x000000, 0.5).setOrigin(0, 0);
    this.container.add(under);
    if (s.textures.exists('shop-art')) {
      const art = s.add.image(PANEL_X, 0, 'shop-art').setOrigin(0, 0).setDisplaySize(PANEL_W, PANEL_H);
      this.container.add(art);
    }
    this.dims = [];
    for (let i = 0; i < 6; i++) {
      const { x, y, w, h } = this.cellRect(i);
      const dim = s.add.rectangle(x, y, w, h, 0x000000, 0.6).setOrigin(0, 0).setVisible(false);
      this.container.add(dim);
      this.dims.push(dim);
      // Tappable cells (touch has no number keys; harmless on desktop).
      const zone = s.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.buy(i));
      this.container.add(zone);
    }

    // Gold + message live in the art's empty black tail (content ends ~y402).
    const cx = PANEL_X + PANEL_W / 2;
    this.goldText = s.add
      .text(cx, 440, '', { fontFamily: 'Inter, sans-serif', fontSize: '22px', color: '#f5b301', fontStyle: 'bold', resolution: UI_SCALE })
      .setOrigin(0.5);
    this.message = s.add
      .text(cx, 478, 'B to close, 1-6 to buy', { fontFamily: 'Inter, sans-serif', fontSize: '18px', color: '#f4f1ea', resolution: UI_SCALE })
      .setOrigin(0.5);
    this.container.add([this.goldText, this.message]);
    this.fallbackRows = null;
    if (!s.textures.exists('shop-art')) {
      // Text fallback: names + prices over the underlay.
      this.fallbackRows = ITEMS.map((item, i) => {
        const row = s.add
          .text(PANEL_X + 30, 120 + i * 60, `${i + 1}. ${item.name} — ◎${item.price}`, {
            fontFamily: 'Inter, sans-serif', fontSize: '20px', color: '#f4f1ea', resolution: UI_SCALE,
          });
        this.container.add(row);
        return row;
      });
    }
    this.refresh();
    this.container.setScrollFactor(1);
    for (const child of this.container.list) child.setScrollFactor?.(1);
  }

  refresh() {
    if (!this.open) return;
    const { money, owned } = this.getState();
    this.goldText.setText(`◎ ${money}`);
    ITEMS.forEach((item, i) => {
      const has = !item.consumable && owned.includes(item.key);
      const canAfford = item.price <= money;
      this.dims[i]?.setVisible(has || !canAfford);
      this.fallbackRows?.[i]?.setColor(has || !canAfford ? '#5a6b7d' : '#f4f1ea');
    });
  }
}
