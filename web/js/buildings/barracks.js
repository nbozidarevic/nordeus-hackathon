import { mainBarracksVulnerable } from '../logic/modes.js';
import { BARRACK_SIZE, SPAWN_INTERVAL_S } from '../logic/waves.js';

// Enemy barracks: static arcade-physics bodies with HP that spawn a creep
// wave every 15s via an injected callback the scene provides.
//
// Usage:
//   this.barracks = new Barracks({
//     scene: this,
//     spawnCreeps: (barrack) => {...},          // spawn one wave at barrack.cx/cy
//     guardiansAlive: () => this.towers.guardiansAlive, // gates the main barracks
//   });
//   this.barracks.create(layout.barracks);
//   this.barracks.update(dt);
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
  }

  create(layout) {
    const scene = this.scene;
    this.group = scene.physics.add.staticGroup();
    this.list = [];

    for (const b of layout) {
      const key = b.main ? 'barracks-main' : 'barracks';
      const cx = b.x + BARRACK_SIZE / 2;
      const cy = b.y + BARRACK_SIZE / 2;
      let body;
      if (scene.textures.exists(key)) {
        body = scene.add.sprite(cx, cy, key);
        body.setDisplaySize(BARRACK_SIZE, BARRACK_SIZE);
      } else {
        // Generated fallback: dark red block, bone outline for the main one.
        body = scene.add.rectangle(cx, cy, BARRACK_SIZE, BARRACK_SIZE, 0x7a1f24);
        body.setStrokeStyle(8, b.main ? 0xf4f1ea : 0x0b0b0d);
      }
      this.group.add(body);
      if (body.body) body.body.updateFromGameObject?.();
      this.list.push({
        sprite: body,
        hp: b.hp,
        maxHp: b.hp,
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

  update(dt) {
    for (const b of this.list) {
      if (b.hp <= 0) continue;
      b.spawnTimer += dt;
      if (b.spawnTimer >= SPAWN_INTERVAL_S) {
        b.spawnTimer = 0;
        this.spawnCreeps(b);
      }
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
