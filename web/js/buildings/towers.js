import { TOWER_FIRE_INTERVAL_S, TOWER_RANGE_PX, TOWER_SIZE } from '../logic/waves.js';

// Enemy towers: static arcade-physics bodies that shoot the player when in
// range. Firing cadence/range come from logic/waves.js (Tower.cs port).
//
// Usage (GameScene owns the scene + projectile pool):
//   this.towers = new Towers({ scene: this, enemyShots: (x, y, angle) => {...} });
//   this.towers.create(layout.towers);   // layout from waves.layoutFor(mode)
//   this.towers.update(dt, player.x, player.y);
// The scene must route player-bullet hits here via towers.damage(tower, dmg).
export class Towers {
  constructor({ scene, enemyShots }) {
    this.scene = scene;
    this.enemyShots = enemyShots;
    this.group = null;
    // Live tower records: { sprite, hp, maxHp, guardian, fireTimer, cx, cy }.
    this.list = [];
  }

  create(layout) {
    const scene = this.scene;
    this.group = scene.physics.add.staticGroup();
    this.list = [];

    for (const t of layout) {
      const key = t.guardian ? 'tower-main' : 'tower';
      const cx = t.x + TOWER_SIZE / 2;
      const cy = t.y + TOWER_SIZE / 2;
      let body;
      if (scene.textures.exists(key)) {
        body = scene.add.sprite(cx, cy, key);
        body.setDisplaySize(TOWER_SIZE, TOWER_SIZE);
      } else {
        // Generated fallback: red diamond-ish block, gold ring for guardians.
        body = scene.add.rectangle(cx, cy, TOWER_SIZE, TOWER_SIZE, 0xc9333b);
        body.setStrokeStyle(6, t.guardian ? 0xf5b301 : 0x0b0b0d);
      }
      this.group.add(body);
      if (body.body) body.body.updateFromGameObject?.();
      this.list.push({
        sprite: body,
        hp: t.hp,
        maxHp: t.hp,
        guardian: !!t.guardian,
        fireTimer: 0,
        cx,
        cy,
      });
      body.setData('towerRef', this.list[this.list.length - 1]);
    }
    return this.list;
  }

  update(dt, playerX, playerY) {
    for (const t of this.list) {
      if (t.hp <= 0) continue;
      t.fireTimer += dt;
      if (t.fireTimer < TOWER_FIRE_INTERVAL_S) continue;
      t.fireTimer = 0;
      const dx = playerX - t.cx;
      const dy = playerY - t.cy;
      if (Math.hypot(dx, dy) > TOWER_RANGE_PX) continue;
      if (Math.hypot(dx, dy) < 0.1) continue;
      this.enemyShots(t.cx, t.cy, Math.atan2(dy, dx));
    }
  }

  // Applies damage; returns true if the tower died from this hit.
  damage(tower, amount) {
    if (!tower || tower.hp <= 0) return false;
    tower.hp -= amount;
    if (tower.hp > 0) {
      tower.sprite.setTintFill?.(0xffffff);
      this.scene.time.delayedCall(60, () => tower.sprite.clearTint?.());
      return false;
    }
    tower.hp = 0;
    const wasGuardian = tower.guardian;
    tower.sprite.destroy();
    this.list = this.list.filter((t) => t !== tower);
    if (wasGuardian) this.scene.events.emit('guardian-down', this.guardiansAlive);
    return true;
  }

  get guardiansAlive() {
    return this.list.filter((t) => t.guardian && t.hp > 0).length;
  }

  get towersAlive() {
    return this.list.length;
  }
}
