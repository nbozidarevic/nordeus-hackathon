import { TOWER_FIRE_INTERVAL_S, TOWER_RANGE_PX, TOWER_SIZE } from '../logic/waves.js';
import { HEALTH_BAR_SECONDS } from '../entities/creeps.js';
import { PLAYER_TOPLEFT_OFFSET } from '../entities/player.js';
import { HP_BAR } from '../fx/colors.js';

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
    // One shared layer for the Building.cs 5s-after-hit HP bars.
    this.healthGfx = scene.add.graphics().setDepth(6);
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
      body.setDepth(6); // InGameScreen order: buildings above shots, below creeps
      this.list.push({
        sprite: body,
        hp: t.hp,
        maxHp: t.hp,
        size: TOWER_SIZE,
        guardian: !!t.guardian,
        fireTimer: 0,
        lastHitAt: -99,
        x: t.x, // top-left, for the original's top-left range anchor
        y: t.y,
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
      // Range check stays top-left to top-left like the original
      // (player.absolutePosition - this.absolutePosition), with layout
      // x/y already top-lefts — centers would shift edge cases.
      const dx = playerX - PLAYER_TOPLEFT_OFFSET.x - t.x;
      const dy = playerY - PLAYER_TOPLEFT_OFFSET.y - t.y;
      if (Math.hypot(dx, dy) > TOWER_RANGE_PX) continue;
      if (Math.hypot(dx, dy) < 0.1) continue;
      // Aim is center to player eye (Tower.Fire aims player + (25,33)
      // minus tower center, and playerX/Y already is the eye). Aiming
      // along the top-left delta skews close-range shots by 10-20°.
      this.enemyShots(t.cx, t.cy, Math.atan2(playerY - t.cy, playerX - t.cx));
    }
    this.drawHealth(this.scene.time.now / 1000);
  }

  // Building.cs HP bars: black Widthx7 frame above the tower, green fill
  // (red at <=20%), shown 5s after a hit. Shared layer, redrawn per frame.
  drawHealth(nowSeconds) {
    const gfx = this.healthGfx;
    gfx.clear();
    for (const t of this.list) {
      if (t.hp <= 0 || t.hp >= t.maxHp) continue;
      if (nowSeconds - t.lastHitAt > HEALTH_BAR_SECONDS) continue;
      const x = t.cx - TOWER_SIZE / 2;
      const y = t.cy - TOWER_SIZE / 2 - 14;
      const frac = t.hp / t.maxHp;
      gfx.fillStyle(HP_BAR.frame, 1).fillRect(x, y, TOWER_SIZE, 7);
      gfx.fillStyle(frac > 0.2 ? HP_BAR.green : HP_BAR.red, 1);
      gfx.fillRect(x + 1, y + 1, (TOWER_SIZE - 2) * frac, 5);
    }
  }

  // Applies damage; returns true if the tower died from this hit.
  damage(tower, amount) {
    if (!tower || tower.hp <= 0) return false;
    tower.hp -= amount;
    tower.lastHitAt = this.scene.time.now / 1000;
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
