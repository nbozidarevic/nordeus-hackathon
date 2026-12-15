import { mainBarracksVulnerable } from '../logic/modes.js';
import { HEALTH_BAR_SECONDS } from '../entities/creeps.js';
import {
  BARRACK_SIZE,
  MAIN_BARRACK_SIZE,
  MAX_CREEPS,
  SPAWN_INTERVAL_S,
  slotBudget,
} from '../logic/waves.js';
import { HP_BAR } from '../fx/colors.js';

// Enemy barracks: static arcade-physics bodies with HP that spawn a creep
// wave every 15s via an injected callback the scene provides.
//
// Usage:
//   this.barracks = new Barracks({
//     scene: this,
//     spawnCreeps: (barrack, budget) => {...},  // one wave at cx/cy, up to budget creeps
//     guardiansAlive: () => this.towers.guardiansAlive, // gates the main barracks
//   });
//   this.barracks.create(layout.barracks);
//   this.barracks.update(dt, liveCreeps);
// Player-bullet hits route through barracks.damage(barrack, dmg); the main
// barracks ignores damage while any guardian stands (modes.js rule).
export class Barracks {
  constructor({ scene, spawnCreeps, guardiansAlive, firstWaveDelay = 0 }) {
    this.scene = scene;
    this.spawnCreeps = spawnCreeps;
    this.guardiansAlive = guardiansAlive ?? (() => 0);
    // Seconds to hold the first wave. The original spawns instantly
    // (timer starts full); quest delays it so new players survive 30s.
    this.firstWaveDelay = firstWaveDelay;
    this.group = null;
    // Live records: { sprite, hp, maxHp, main, spawnTimer, cx, cy }.
    this.list = [];
    // Rotates the spawn order every wave tick so leftover cap slots
    // don't always fall to the same barracks.
    this.spawnCursor = 0;
  }

  create(layout) {
    const scene = this.scene;
    this.group = scene.physics.add.staticGroup();
    // One shared layer for the Building.cs 5s-after-hit HP bars.
    this.healthGfx = scene.add.graphics().setDepth(6);
    this.list = [];

    for (const b of layout) {
      const key = b.main ? 'barracks-main' : 'barracks';
      const size = b.main ? MAIN_BARRACK_SIZE : BARRACK_SIZE;
      const cx = b.x + size / 2;
      const cy = b.y + size / 2;
      let body;
      if (scene.textures.exists(key)) {
        body = scene.add.sprite(cx, cy, key);
        body.setDisplaySize(size, size);
      } else {
        // Generated fallback: dark red block, bone outline for the main one.
        body = scene.add.rectangle(cx, cy, size, size, 0x7a1f24);
        body.setStrokeStyle(8, b.main ? 0xf4f1ea : 0x0b0b0d);
      }
      body.setDepth(6); // InGameScreen order: buildings above shots, below creeps
      this.group.add(body);
      if (body.body) body.body.updateFromGameObject?.();
      this.list.push({
        sprite: body,
        hp: b.hp,
        maxHp: b.hp,
        size,
        lastHitAt: -99,
        main: !!b.main,
        // Original starts the timer full (first wave at once); a delay
        // holds it back so the player gets breathing room.
        spawnTimer: Math.max(0, SPAWN_INTERVAL_S - this.firstWaveDelay),
        cx,
        cy,
      });
      body.setData('barrackRef', this.list[this.list.length - 1]);
    }
    return this.list;
  }

  // creepCount is the live global count; each firing barrack gets a
  // fair budget of the free cap slots (slotBudget) in rotated order.
  update(dt, creepCount = 0) {
    const firing = [];
    for (const b of this.list) {
      if (b.hp <= 0) continue;
      b.spawnTimer += dt;
      if (b.spawnTimer >= SPAWN_INTERVAL_S) {
        b.spawnTimer = 0;
        firing.push(b);
      }
    }
    if (firing.length > 0) {
      const budget = slotBudget(MAX_CREEPS - creepCount, firing.length);
      for (let k = 0; k < firing.length; k++) {
        this.spawnCreeps(firing[(this.spawnCursor + k) % firing.length], budget);
      }
      this.spawnCursor = (this.spawnCursor + 1) % Math.max(1, firing.length);
    }
    this.drawHealth(this.scene.time.now / 1000);
  }

  // Building.cs HP bars: black Widthx7 frame above the barracks, green
  // fill (red at <=20%), shown 5s after a hit. Shared layer, per frame.
  drawHealth(nowSeconds) {
    const gfx = this.healthGfx;
    gfx.clear();
    for (const b of this.list) {
      if (b.hp <= 0 || b.hp >= b.maxHp) continue;
      if (nowSeconds - b.lastHitAt > HEALTH_BAR_SECONDS) continue;
      const x = b.cx - b.size / 2;
      const y = b.cy - b.size / 2 - 14;
      const frac = b.hp / b.maxHp;
      gfx.fillStyle(HP_BAR.frame, 1).fillRect(x, y, b.size, 7);
      gfx.fillStyle(frac > 0.2 ? HP_BAR.green : HP_BAR.red, 1);
      gfx.fillRect(x + 1, y + 1, (b.size - 2) * frac, 5);
    }
  }

  isVulnerable(barrack) {
    if (!barrack.main) return true;
    return mainBarracksVulnerable({ guardianTowersAlive: this.guardiansAlive() });
  }

  // Applies damage; returns 'invulnerable' | 'alive' | 'dead'.
  damage(barrack, amount) {
    if (!barrack || barrack.hp <= 0) return 'dead';
    if (!this.isVulnerable(barrack)) return 'invulnerable';
    barrack.hp -= amount;
    barrack.lastHitAt = this.scene.time.now / 1000;
    if (barrack.hp > 0) {
      barrack.sprite.setTintFill?.(0xffffff);
      this.scene.time.delayedCall(60, () => barrack.sprite.clearTint?.());
      return 'alive';
    }
    barrack.hp = 0;
    const wasMain = barrack.main;
    barrack.sprite.destroy();
    this.list = this.list.filter((b) => b !== barrack);
    this.scene.events.emit('barracks-down', { main: wasMain, left: this.alive });
    return 'dead';
  }

  get alive() {
    return this.list.length;
  }

  get mainAlive() {
    return this.list.some((b) => b.main && b.hp > 0);
  }
}
