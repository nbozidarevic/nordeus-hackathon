// In-game HUD: all text + generated shapes, no art assets needed.
// Fixed to the camera (scrollFactor 0), survives 100+ entities by design.
//
// Usage:
//   this.hud = new Hud({ scene: this });
//   this.hud.update({ health, maxHealth, level, mode, guardiansAlive,
//                     barracksAlive, money, xp, xpNext, owned, timeMs });

// Short display names for owned-item keys (never show raw keys).
const ITEM_SHORT = {
  potion: 'Potion',
  blaster: 'Blaster',
  boots: 'Boots',
  necklace: 'Necklace',
  goggles: 'Goggles',
  booster: 'Booster',
};

export class Hud {
  constructor({ scene }) {
    this.scene = scene;
    const s = scene;
    const depth = 1000;
    const pin = (obj) => obj.setScrollFactor(0).setDepth(depth);

    // Top-left: HP bar + level badge.
    this.hpBack = pin(s.add.rectangle(16, 16, 260, 22, 0x0b0b0d).setOrigin(0, 0));
    this.hpFill = pin(s.add.rectangle(18, 18, 256, 18, 0x46c93a).setOrigin(0, 0));
    this.hpText = pin(
      s.add.text(16, 42, '', { fontFamily: 'Inter, sans-serif', fontSize: '16px', color: '#f4f1ea' })
    );
    this.levelBadge = pin(
      s.add.text(290, 14, '', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '24px',
        color: '#f5b301',
        fontStyle: 'bold',
      })
    );

    // Top-center: objective tracker.
    this.objective = pin(
      s.add
        .text(640, 16, '', { fontFamily: 'Inter, sans-serif', fontSize: '22px', color: '#f4f1ea', fontStyle: 'bold' })
        .setOrigin(0.5, 0)
    );

    // Top-right: money + minimap placeholder.
    this.moneyText = pin(
      s.add
        .text(1264, 16, '', { fontFamily: 'Inter, sans-serif', fontSize: '22px', color: '#f5b301', fontStyle: 'bold' })
        .setOrigin(1, 0)
    );
    this.minimap = pin(s.add.rectangle(1264, 48, 140, 100, 0x12283f).setOrigin(1, 0));
    this.minimap.setStrokeStyle(2, 0x1e6fb8);

    // Bottom-center: XP bar + item icons (text glyphs).
    this.xpBack = pin(s.add.rectangle(490, 686, 300, 14, 0x12283f).setOrigin(0, 0));
    this.xpBack.setStrokeStyle(1, 0x1e6fb8);
    this.xpFill = pin(s.add.rectangle(491, 687, 0, 12, 0x1e6fb8).setOrigin(0, 0));
    this.itemsText = pin(
      s.add
        .text(640, 656, '', { fontFamily: 'Inter, sans-serif', fontSize: '18px', color: '#f4f1ea' })
        .setOrigin(0.5, 0)
    );

    // Low-HP vignette: full-screen red border, hidden by default.
    this.vignette = pin(s.add.rectangle(640, 360, 1280, 720));
    this.vignette.setStrokeStyle(48, 0xc9333b, 0.85);
    this.vignette.setFillStyle(0xc9333b, 0);
    this.vignette.setVisible(false);
  }

  showLowHp(on) {
    this.vignette.setVisible(!!on);
  }

  update(state) {
    const {
      health = 0,
      maxHealth = 1,
      level = 1,
      mode = 'quest',
      guardiansAlive = 0,
      guardiansTotal = 4,
      barracksAlive = 0,
      money = 0,
      xp = 0,
      xpNext = 1,
      owned = [],
    } = state;

    const hpFrac = Math.max(0, Math.min(1, health / maxHealth));
    this.hpFill.width = 256 * hpFrac;
    this.hpFill.setFillStyle(hpFrac < 0.3 ? 0xc9333b : 0x46c93a);
    this.hpText.setText(`HP ${Math.max(0, Math.ceil(health))}/${maxHealth}`);
    this.levelBadge.setText(`Lv ${level}`);

    if (mode === 'rush') {
      this.objective.setText(`Barracks left ${barracksAlive}`);
    } else if (guardiansAlive > 0) {
      this.objective.setText(
        `Guardian towers ${guardiansTotal - guardiansAlive}/${guardiansTotal}`
      );
    } else {
      this.objective.setText('Destroy the main barracks!');
    }

    this.moneyText.setText(`◎ ${money}`);

    const xpFrac = Math.max(0, Math.min(1, xp / xpNext));
    this.xpFill.width = 298 * xpFrac;
    this.itemsText.setText(owned.length ? owned.map((k) => `[${ITEM_SHORT[k] ?? k}]`).join(' ') : '');
  }

  destroy() {
    for (const obj of [
      this.hpBack,
      this.hpFill,
      this.hpText,
      this.levelBadge,
      this.objective,
      this.moneyText,
      this.minimap,
      this.xpBack,
      this.xpFill,
      this.itemsText,
      this.vignette,
    ]) {
      obj.destroy();
    }
  }
}
