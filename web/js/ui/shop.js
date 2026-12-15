import { ITEMS, buyItem } from '../logic/shop.js';
import { UI_SCALE, uiRootPos } from '../display.js';

// Shop overlay: B toggles, 1-6 buy via logic buyItem. Text-only panel that
// pauses physics while open. Unlike the original (which closed the shop on
// a failed purchase), failed buys keep the panel open and show the reason.
//
// Usage:
//   this.shop = new ShopPanel({
//     scene: this,
//     getState: () => ({ money, health, maxHealth, owned }),
//     applyPurchase: (result) => { ... },  // writes result back to the player
//     onToggle: (open) => { ... },         // optional HUD refresh hook
//   });
const REASONS = {
  'already-owned': 'Already owned',
  'not-enough-money': 'Not enough gold',
  'already-full': 'HP already full',
  'unknown-item': 'Unknown item',
};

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

    scene.input.keyboard.on('keydown-B', () => this.toggle());
    scene.input.keyboard.on('keydown-E', () => this.toggle());
    // Digit keys via the raw event: Phaser's 'keydown-<name>' strings are
    // unreliable for numbers ('keydown-1' never fires), but event.key is.
    scene.input.keyboard.on('keydown', (event) => {
      if (!this.open) return;
      const slot = ['1', '2', '3', '4', '5', '6'].indexOf(event.key);
      if (slot >= 0) this.buy(slot);
    });
  }

  get isOpen() {
    return this.open;
  }

  toggle(force) {
    const next = force ?? !this.open;
    if (next === this.open) return;
    this.open = next;
    if (next) {
      this.scene.physics.pause();
      this.render();
    } else {
      this.scene.physics.resume();
      this.container?.destroy(true);
      this.container = null;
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

  statLine(item) {
    const parts = [];
    if (item.dmgIncrement) parts.push(`+${item.dmgIncrement} dmg`);
    if (item.speedIncrement) parts.push(`+${item.speedIncrement} spd`);
    if (item.range) parts.push(`+${item.range} rng`);
    if (item.fireSpeedAmplify) parts.push(`x${item.fireSpeedAmplify} fire rate`);
    if (item.expAmplify) parts.push(`+${Math.round(item.expAmplify * 100)}% xp`);
    if (item.hpRegeneration) parts.push(`+${item.hpRegeneration} hp now`);
    if (item.consumable) parts.push('consumable');
    return parts.join(' · ');
  }

  render() {
    const s = this.scene;
    const depth = 2000;
    const at = uiRootPos(s);
    this.container = s.add.container(at.x, at.y).setDepth(depth).setScrollFactor(1);

    const bg = s.add.rectangle(640, 360, 640, 520, 0x0b0b0d, 0.95);
    bg.setStrokeStyle(3, 0xf5b301);
    const title = s.add
      .text(640, 130, 'SHOP  (B to close, 1-6 to buy)', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '28px',
        color: '#f5b301',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);
    this.goldText = s.add
      .text(640, 170, '', { fontFamily: 'Inter, sans-serif', fontSize: '22px', color: '#f4f1ea', resolution: UI_SCALE })
      .setOrigin(0.5);
    this.message = s.add
      .text(640, 570, '', { fontFamily: 'Inter, sans-serif', fontSize: '20px', color: '#f4f1ea', resolution: UI_SCALE })
      .setOrigin(0.5);

    this.container.add([bg, title, this.goldText, this.message]);
    this.rows = [];
    this.icons = [];
    for (let i = 0; i < ITEMS.length; i++) {
      // Original per-item art (1-6.png), guarded if the texture is missing.
      if (s.textures.exists(`item-${i + 1}`)) {
        const icon = s.add.image(330, 215 + i * 58 + 20, `item-${i + 1}`);
        icon.setDisplaySize(40, 40);
        this.container.add(icon);
        this.icons.push(icon);
      } else {
        this.icons.push(null);
      }
      const row = s.add.text(360, 215 + i * 58, '', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '20px',
        color: '#f4f1ea',
        lineSpacing: 2,
        resolution: UI_SCALE,
      });
      this.container.add(row);
      this.rows.push(row);
    }
    this.refresh();
    this.container.setScrollFactor(1);
    for (const child of this.container.list) child.setScrollFactor?.(1);
  }

  refresh() {
    if (!this.open) return;
    const { money, owned } = this.getState();
    this.goldText.setText(`Gold: ◎ ${money}`);
    ITEMS.forEach((item, i) => {
      const has = !item.consumable && owned.includes(item.key);
      const tag = has ? '[OWNED]' : `◎${item.price}`;
      this.rows[i].setText(
        `${i + 1}. ${item.name} — ${tag}\n   ${this.statLine(item)}`
      );
      const canAfford = item.price <= money;
      this.rows[i].setColor(has || !canAfford ? '#5a6b7d' : '#f4f1ea');
      this.icons[i]?.setAlpha(has || !canAfford ? 0.45 : 1);
    });
  }
}
