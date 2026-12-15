// Player ship. Port of Player.cs: WASD/arrows movement, mouse aim,
// hold-to-fire, HP/XP/levels from progression.js plus shop.js bonuses.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import {
  BASE_SPEED_TICKS,
  HEALTH_PER_LEVEL,
  STARTING_MONEY,
  baseDamageAt,
  bulletDamage,
  fireInterval,
  maxHealthAt,
  rangeAt,
  rollDamage,
  speedPxPerSecond,
  xpForNextLevel,
  xpGain,
} from '../logic/progression.js';
import { bonusOf, itemByKey } from '../logic/shop.js';
import { playPlayerFire, stopToIdle } from '../fx/anims.js';
import { HP_BAR } from '../fx/colors.js';
import { UI_SCALE } from '../display.js';
import { bodyCenter, slideMove, syncBodyToSprite } from '../logic/collision.js';

// The original moves the bullet (5 + speed - 2) px per frame at 60fps.
const PX_PER_SECOND_PER_FRAME_PX = 60;
const MUZZLE_OFFSET = 33; // spawn shots a ship-length ahead, like Player.Fire
const LEVEL_UP_SECONDS = 2.0;
const WALL_RADIUS = 25; // half the 50px ship, for wall collision

// Offset from the sprite position (the eye, via origin) to the frame
// top-left — the original's absolutePosition. Towers anchor range here.
export const PLAYER_TOPLEFT_OFFSET = { x: 25, y: 33 };

export class Player {
  constructor(scene, x, y, { projectiles, runState, owned = [], maxHealth = null, touch = null } = {}) {
    this.scene = scene;
    this.projectiles = projectiles;
    this.runState = runState;
    this.touch = touch;
    this.owned = [...owned];

    this.level = 1;
    this.experience = 0;
    this.money = STARTING_MONEY;
    this.nextLevel = xpForNextLevel(this.level);
    this.maxHealth = maxHealth ?? maxHealthAt(this.level);
    this.health = this.maxHealth;

    this.sprite = scene.physics.add.sprite(x, y, 'player');
    // Eye pivot (25, 33): the original rotates, aims, and spawns shots
    // from the eye, so the origin pins it to the sprite position.
    this.sprite.setOrigin(25 / 50, 33 / 50);
    this.sprite.setDepth(10);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.playerRef = this;
    // Pre-physics position for wall resolves (GameScene calls
    // resolveWalls before update, when positions are post-step), in
    // frame-center coordinates (the spawn is the eye, eyeDy below).
    this.preX = x;
    this.preY = y - (this.sprite.originY - 0.5) * this.sprite.height;

    this.cursors = scene.input.keyboard.createCursorKeys();
    this.wasd = scene.input.keyboard.addKeys('W,A,S,D');
    this.fireTimer = 0;
    this.firingShown = false;

    // Floating health bar: black frame, red underlay, green fill.
    this.barBg = scene.add.rectangle(x, y - 40, 50, 7, HP_BAR.frame).setDepth(11);
    this.barRed = scene.add.rectangle(x, y - 40, 48, 5, HP_BAR.red).setDepth(12);
    // Left-anchored + scaled: resizing a centered shape would swing both
    // edges, but scale-about-origin(0) pins the left edge exactly.
    this.barGreen = scene.add.rectangle(x, y - 40, 48, 5, HP_BAR.green).setDepth(13);
    this.barGreen.setOrigin(0, 0.5);

    this.levelUpText = scene.add
      .text(x + 65, y + 15, 'LEVEL UP!!!', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '22px',
        color: '#ffffff',
        fontStyle: 'bold',
        resolution: UI_SCALE,
      })
      .setDepth(20)
      .setVisible(false);
    this.levelUpTimer = 0;

    // Range ring (Map.cs): the original range.png stretched to a
    // 2*(range+50) box around the ship. Guarded: hidden without art.
    this.rangeRing = scene.textures.exists('range-ring')
      ? scene.add.image(x, y, 'range-ring').setDepth(9)
      : null;
    this.syncRangeRing();
  }

  // Keep the ring centered on the ship's frame center (Map.cs anchors on
  // drawVector + Width/2, not the eye) and sized to the current range stat
  // (it grows with levels and Goggles).
  syncRangeRing() {
    if (!this.rangeRing) return;
    const d = (this.shotRange() + 50) * 2;
    const c = this.shipCenter();
    this.rangeRing.setPosition(c.x, c.y);
    this.rangeRing.setDisplaySize(d, d);
  }

  get alive() {
    return this.health > 0;
  }

  get x() {
    return this.sprite.x;
  }

  get y() {
    return this.sprite.y;
  }

  speedTicks() {
    return BASE_SPEED_TICKS + bonusOf(this.owned, 'speedIncrement');
  }

  fireDelay() {
    return fireInterval(this.owned.map((k) => itemByKey(k)?.fireSpeedAmplify ?? 0));
  }

  shotRange() {
    return rangeAt(this.level) + bonusOf(this.owned, 'range');
  }

  shotDamage() {
    return bulletDamage(this.level, bonusOf(this.owned, 'dmgIncrement'));
  }

  shotSpeed() {
    return (5 + this.speedTicks() - 2) * PX_PER_SECOND_PER_FRAME_PX;
  }

  // Wall resolve (port of Player fCollisionWithMap response): slide the
  // post-physics position against the pre-step one, axis by axis. Reads
  // the BODY (fresh — sprites are one step stale in scene.update).
  // Everything here is in frame-center coordinates; the sprite position
  // (the eye) sits eyeDy below the center, converted on assignment.
  // No-op without a grid (rush).
  resolveWalls(grid) {
    if (!grid) return;
    const s = this.sprite;
    const at = bodyCenter(s.body) ?? { x: s.x, y: s.y - this.eyeDy() };
    const to = slideMove(grid, this.preX, this.preY, at.x, at.y, WALL_RADIUS);
    this.preX = to.x;
    this.preY = to.y;
    if (to.x === at.x && to.y === at.y) return;
    s.setPosition(to.x, to.y + this.eyeDy());
    syncBodyToSprite(s);
  }

  // Sprite position (eye) minus frame center, from the origin. Zero for
  // centered sprites; 8px for the ship's (0.5, 0.66) eye origin.
  eyeDy() {
    return (this.sprite.originY - 0.5) * this.sprite.height;
  }

  // Fresh frame center for followers (bars, ring, level-up text). Sprites
  // are one step stale in scene.update (they sync in postUpdate), so
  // followers pinned to sprite.x trail the render by a frame and pop on
  // every direction change; the body already stepped this frame.
  shipCenter() {
    return bodyCenter(this.sprite.body) ?? { x: this.sprite.x, y: this.sprite.y - this.eyeDy() };
  }

  // Bullet tier from Player.Fire: tier 2 at level 5, tier 3 at level 10 or
  // with any bonus damage. Placeholders share one texture with a tint.
  shotTier() {
    if (this.level >= 10 || bonusOf(this.owned, 'dmgIncrement') > 0) return 3;
    if (this.level >= 5) return 2;
    return 1;
  }

  update(_time, delta) {
    if (!this.alive) return;
    const dt = delta / 1000;

    let dx = 0;
    let dy = 0;
    if (this.cursors.left.isDown || this.wasd.A.isDown) dx -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) dx += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) dy -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) dy += 1;
    if (dx !== 0 && dy !== 0) {
      dx *= Math.SQRT1_2; // 0.707 diagonal factor from Player.Update
      dy *= Math.SQRT1_2;
    }
    // Touch move stick overrides keys while deflected.
    if (this.touch?.moveActive) {
      dx = this.touch.move.x;
      dy = this.touch.move.y;
    }
    const speed = speedPxPerSecond(this.speedTicks());
    this.sprite.setVelocity(dx * speed, dy * speed);

    this.fireTimer += dt;
    // Touch owns aim + trigger while any stick is down (a move-stick
    // touch must not steer or fire the ship); otherwise mouse rules.
    let firing;
    if (this.touch?.anyDown) {
      firing = this.touch.firing;
      if (this.touch.aimActive) {
        const aim = this.touch.aimAngle;
        this.sprite.setRotation(aim + Math.PI / 2);
        if (firing && this.fireTimer >= this.fireDelay()) {
          this.fireTimer = 0;
          this.fire(this.sprite.x + Math.cos(aim) * this.shotRange(), this.sprite.y + Math.sin(aim) * this.shotRange());
        }
      }
    } else {
      // Aim: placeholder art faces up, so rotate aim angle by +90°.
      const pointer = this.scene.input.activePointer;
      const world = pointer.positionToCamera(this.scene.cameras.main);
      const aim = Math.atan2(world.y - this.sprite.y, world.x - this.sprite.x);
      this.sprite.setRotation(aim + Math.PI / 2);
      firing = pointer.leftButtonDown() && !pointer.wasTouch;
      if (firing && this.fireTimer >= this.fireDelay()) {
        this.fireTimer = 0;
        this.fire(world.x, world.y);
      }
    }
    if (firing && !this.firingShown) {
      this.firingShown = true;
      playPlayerFire(this.sprite);
    } else if (!firing && this.firingShown) {
      this.firingShown = false;
      stopToIdle(this.sprite, 'player');
    }
    if (firing && this.fireTimer >= this.fireDelay()) {
      this.fireTimer = 0;
      this.fire(world.x, world.y);
    }
    this.syncFollowers(dt);
  }

  // Range ring + health bar + level-up text follow the ship (fresh
  // center, not the one-step-stale sprite — see shipCenter). Split out
  // so shop purchases (range, heals) reflect instantly while the shop
  // overlay freezes the rest of the world.
  syncFollowers(dt) {
    this.syncRangeRing();
    const frac = Math.max(0, this.health / this.maxHealth);
    const c = this.shipCenter();
    const ex = c.x;
    const ey = c.y + this.eyeDy();
    this.barBg.setPosition(ex, ey - 40);
    this.barRed.setPosition(ex, ey - 40);
    this.barGreen.setPosition(ex - 24, ey - 40);
    this.barGreen.setScale(frac, 1);

    if (this.levelUpText.visible) {
      this.levelUpTimer += dt;
      this.levelUpText.setPosition(ex + 65, ey + 15);
      if (this.levelUpTimer > LEVEL_UP_SECONDS) {
        this.levelUpText.setVisible(false);
        this.levelUpTimer = 0;
      }
    }
  }

  fire(targetX, targetY) {
    if (!this.projectiles) return;
    const dx = targetX - this.sprite.x;
    const dy = targetY - this.sprite.y;
    if (Math.hypot(dx, dy) < 0.1) return;
    const angle = Math.atan2(dy, dx);
    const tier = this.shotTier();
    const bullet = this.projectiles.fire({
      x: this.sprite.x + Math.cos(angle) * MUZZLE_OFFSET,
      y: this.sprite.y + Math.sin(angle) * MUZZLE_OFFSET,
      angle,
      speed: this.shotSpeed(),
      range: this.shotRange(),
      // Rolled per shot: the stat is the max, the dice shave up to half.
      damage: rollDamage(this.shotDamage()),
      isPlayer: true,
      texture: tier === 3 ? 'bullet-player-3' : tier === 2 ? 'bullet-player-2' : 'bullet-player',
    });
    if (bullet) {
      bullet.clearTint();
      this.scene.juice?.muzzle(bullet.x, bullet.y, angle);
      this.scene.synth?.play('shoot');
    }
  }

  // Unit.hit quirk, kept 1:1: the victim's own base damage is added to the
  // incoming shot, so enemy bullets sting more as the player levels up.
  // Returns true if this hit killed the player.
  takeHit(damage, source = 'enemy') {
    this.health -= damage + baseDamageAt(this.level);
    this.runState?.onDamaged(source);
    this.scene.juice?.shake(0.5);
    this.scene.juice?.flash(this.sprite);
    this.scene.synth?.play('playerHurt');
    this.scene.mixer?.duckMusic(-8, 120);
    this.scene.mixer?.unduckMusic();
    if (this.health <= 0) {
      this.health = 0;
      this.sprite.setVelocity(0, 0);
      return true;
    }
    return false;
  }

  // Flat damage with no Unit.hit quirk (BladeCreep.Fire deals 5 direct).
  // Returns true if this hit killed the player.
  takeDirectDamage(amount, source = 'enemy') {
    this.health -= amount;
    this.runState?.onDamaged(source);
    this.scene.juice?.shake(0.35);
    this.scene.juice?.flash(this.sprite);
    this.scene.synth?.play('playerHurt');
    if (this.health <= 0) {
      this.health = 0;
      this.sprite.setVelocity(0, 0);
      return true;
    }
    return false;
  }

  // Port of GetExperienceAndMoney: bank the drops, level up on threshold.
  gainFromKill(dropExp, dropMoney) {
    this.money += dropMoney;
    const amps = this.owned.map((k) => itemByKey(k)?.expAmplify ?? 0);
    this.experience += xpGain(dropExp, amps);
    this.runState?.onKill({ exp: dropExp, money: dropMoney });
    // One level per kill like the original (`if`, not `while`); the
    // remainder carries toward the next threshold instead of resetting.
    if (this.experience >= this.nextLevel) {
      this.levelUp();
    }
  }

  levelUp() {
    this.level += 1;
    this.nextLevel = xpForNextLevel(this.level);
    // UpdateHP grows max HP by +29 (never recomputed: rush starts at 500).
    this.maxHealth = this.maxHealth + HEALTH_PER_LEVEL;
    this.health = Math.min(this.maxHealth, this.health + HEALTH_PER_LEVEL);
    this.levelUpText.setVisible(true);
    this.levelUpTimer = 0;
    this.scene.juice?.levelUpPop();
    this.scene.synth?.play('levelUp');
    this.scene.tutorial?.notifyLevelUp();
  }
}
