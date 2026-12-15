// Pooled projectiles. Port of Projectile.cs: bullets fly straight from
// their spawn point and die past `range` or outside the world.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import { WORLD_HEIGHT, WORLD_WIDTH } from '../logic/paths.js';
import { bodyCenter, isSolid, syncBodyToSprite } from '../logic/collision.js';

// Default range/damage from the Projectile(Vector2, Vector2, Texture2D)
// constructor — the one all creep shots use.
export const DEFAULT_ENEMY_RANGE = 200;
export const DEFAULT_ENEMY_DAMAGE = 5;

export class ProjectilePool {
  constructor(scene, { max = 300 } = {}) {
    this.scene = scene;
    this.group = scene.physics.add.group({
      defaultKey: 'bullet-player',
      maxSize: max,
    });
    // Hooks the scene wires to its own targets:
    //   onPlayerBulletHit(bullet, targetSprite)
    //   onEnemyBulletHit(bullet, playerSprite)
    this.onPlayerBulletHit = null;
    this.onEnemyBulletHit = null;
  }

  fire({ x, y, angle, speed, range, damage, isPlayer, texture, source }) {
    const bullet = this.group.get(x, y, texture);
    if (!bullet) return null; // pool exhausted — drop the shot, never crash
    // Never trust pooled state: pin the sprite to the muzzle explicitly
    // (group.get() has been observed skipping the reposition on reuse),
    // switch + resize for mixed tiers, then resync the body before the
    // same-frame wall/range check can read stale coords.
    bullet.setPosition(x, y);
    bullet.setTexture(texture);
    if (bullet.body) bullet.body.setSize(bullet.width, bullet.height);
    syncBodyToSprite(bullet);
    bullet.setActive(true).setVisible(true);
    if (bullet.body) bullet.body.setEnable(true);
    bullet.isPlayer = isPlayer;
    bullet.damage = damage;
    bullet.range = range;
    bullet.source = source ?? 'enemy';
    bullet.startX = x;
    bullet.startY = y;
    bullet.setRotation(angle);
    bullet.setDepth(5);
    this.scene.physics.velocityFromRotation(angle, speed, bullet.body.velocity);
    return bullet;
  }

  kill(bullet) {
    bullet.body.stop();
    this.group.killAndHide(bullet);
    bullet.body.setEnable(false);
  }

  update(walls = null) {
    for (const bullet of this.group.getChildren()) {
      if (!bullet.active) continue;
      const dx = bullet.x - bullet.startX;
      const dy = bullet.y - bullet.startY;
      const outOfRange = dx * dx + dy * dy > bullet.range * bullet.range;
      const outOfWorld =
        bullet.x < 0 || bullet.y < 0 || bullet.x > WORLD_WIDTH || bullet.y > WORLD_HEIGHT;
      // Port of Projectile fCollisionWithMap: shots die on walls. Reads
      // the body (fresh — sprites are one step stale in scene.update).
      const at = bodyCenter(bullet.body) ?? bullet;
      const inWall = walls !== null && isSolid(walls, at.x, at.y);
      if (outOfRange || outOfWorld || inWall) this.kill(bullet);
    }
  }

  aliveCount() {
    return this.group.countActive(true);
  }

  // Overlap vs the player sprite; only enemy bullets trigger the hook.
  collideWithPlayer(playerSprite, onHit) {
    this.scene.physics.add.overlap(this.group, playerSprite, (a, b) => {
      const bullet = a.isPlayer === undefined ? b : a;
      if (bullet.isPlayer || !bullet.active) return;
      onHit(bullet);
    });
  }

  // Overlap vs a hostile group (creeps, towers, barracks...); only player
  // bullets trigger the hook with (bullet, targetSprite).
  collideWithHostiles(hostileGroup, onHit) {
    this.scene.physics.add.overlap(this.group, hostileGroup, (a, b) => {
      const bullet = a.isPlayer !== undefined ? a : b;
      const target = bullet === a ? b : a;
      if (!bullet.isPlayer || !bullet.active || !target.active) return;
      onHit(bullet, target);
    });
  }
}
