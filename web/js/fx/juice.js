// Juice: screen shake, hit-stop, hit-flash, particle bursts, damage numbers,
// muzzle sparks, and the level-up camera punch. One instance per scene, owned
// by GameScene; every method no-ops when the scene is inactive so hooks can
// fire safely during shutdown or scene transitions.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import {
  DAMAGE_LIFETIME_S,
  DAMAGE_RISE_PX_S,
  MAX_DAMAGE_NUMBERS,
  MAX_SHAKE_PX,
  clampHitStopMs,
  evictIndex,
  shakeMagnitude,
  traumaAfter,
} from './tuning.js';
import { UI_SCALE } from '../display.js';

const SOFT_CIRCLE_KEY = 'fx-soft-circle';
const BURST_POOL_SIZE = 4;
const FLASH_MS = 60;
const LEVEL_UP_ZOOM = 1.06;
const LEVEL_UP_HALF_MS = 100;

export class Juice {
  /**
   * @param {Phaser.Scene} scene — the scene to shake, flash, and spawn in.
   * Heavy objects (particle emitters, text pool) build lazily on first use
   * so constructing this in create() costs nothing when juice never fires.
   */
  constructor(scene) {
    this.scene = scene;
    this.trauma = 0;
    this.hitStopState = { depth: 0, wePaused: false };
    this.bursts = null;
    this.burstCursor = 0;
    this.numbers = null;
    this.spawnClock = 0;
  }

  /** False once the scene shuts down; every effect checks this first. */
  get active() {
    const sys = this.scene?.sys;
    if (sys && typeof sys.isActive === 'function') return sys.isActive();
    return !!this.scene;
  }

  /**
   * Add trauma-driven camera shake. amount01 is 0..1 (values above 1 clamp);
   * repeated hits stack. Decays to still in update(dt).
   */
  shake(amount01) {
    if (!this.active) return;
    if (!Number.isFinite(amount01) || amount01 <= 0) return;
    this.trauma = Math.min(1, this.trauma + amount01);
  }

  /**
   * Freeze physics for ms milliseconds (hit-stop). Composes with the shop
   * and any other pauser: nested calls stack on a counter, the world is only
   * paused when nobody else holds it, and only the outermost expiry resumes.
   */
  hitStop(ms) {
    if (!this.active) return;
    const clamped = clampHitStopMs(ms);
    if (clamped <= 0) return;
    const world = this.scene?.physics?.world;
    if (!world) return;
    this.hitStopState.depth += 1;
    if (this.hitStopState.depth === 1) {
      const alreadyPaused = world.isPaused === true;
      this.hitStopState.wePaused = !alreadyPaused;
      if (!alreadyPaused && typeof world.pause === 'function') world.pause();
    }
    this.scene.time.delayedCall(clamped, () => {
      this.hitStopState.depth = Math.max(0, this.hitStopState.depth - 1);
      if (this.hitStopState.depth === 0 && this.hitStopState.wePaused) {
        this.hitStopState.wePaused = false;
        if (this.active && typeof world.resume === 'function') world.resume();
      }
    });
  }

  /**
   * White hit-flash on a sprite/shape for 60ms. Guards tint support
   * (Rectangle and Sprite both have it; meshes may not) and skips destroyed
   * or missing targets.
   */
  flash(target) {
    if (!this.active) return;
    if (!target || typeof target.setTintFill !== 'function') return;
    if (target.active === false) return;
    target.setTintFill(0xffffff);
    this.scene.time.delayedCall(FLASH_MS, () => {
      if (target.active !== false && typeof target.clearTint === 'function') {
        target.clearTint();
      }
    });
  }

  /**
   * Pooled particle explosion at (x, y). Emission round-robins across 4
   * emitters so overlapping bursts never cut each other off.
   * @param {object} opts — { color: 0x tint, count, speed: px/s max }
   */
  burst(x, y, { color = 0xffffff, count = 12, speed = 260 } = {}) {
    if (!this.active) return;
    const emitter = this.nextBurstEmitter();
    if (!emitter) return;
    if (typeof emitter.setParticleTint === 'function') emitter.setParticleTint(color);
    if (typeof emitter.setSpeed === 'function') emitter.setSpeed({ min: speed * 0.35, max: speed });
    emitter.explode(count, x, y);
  }

  /**
   * Floating damage number: Inter-bold text that rises and fades over 0.9s.
   * Pool-capped at ~20 live; the oldest is recycled past the cap.
   */
  damageNumber(x, y, amount, color = '#ffffff') {
    if (!this.active) return;
    const pool = this.numberPool();
    if (!pool) return;
    const slot = evictIndex(pool.map((entry) => ({ active: entry.life > 0, age: entry.age })));
    if (slot < 0) return;
    const entry = pool[slot];
    entry.age = ++this.spawnClock;
    entry.life = DAMAGE_LIFETIME_S;
    entry.text
      .setText(String(Math.round(amount)))
      .setColor(color)
      .setPosition(x, y)
      .setAlpha(1)
      .setVisible(true);
  }

  /**
   * Muzzle spark: a short gold/white puff fired along angle. Implemented as
   * a small burst plus a brief scale pop on the shared emitter config.
   */
  muzzle(x, y, angle) {
    if (!this.active) return;
    const emitter = this.nextBurstEmitter();
    if (!emitter) return;
    if (typeof emitter.setParticleTint === 'function') emitter.setParticleTint(0xf5b301);
    if (typeof emitter.setSpeed === 'function') emitter.setSpeed({ min: 60, max: 220 });
    if (typeof emitter.setAngle === 'function') {
      const deg = (angle * 180) / Math.PI;
      emitter.setAngle({ min: deg - 25, max: deg + 25 });
    }
    emitter.explode(5, x, y);
    if (typeof emitter.setAngle === 'function') emitter.setAngle({ min: 0, max: 360 });
  }

  /**
   * Level-up camera punch: zoom to 1.06x the base zoom and back over 200ms.
   * Restores the base zoom exactly (2 on hidpi, 1 otherwise); safe to call
   * mid-shake (shake uses offset, not zoom).
   *
   * The way back runs on a timer, not the zoom-in's onUpdate: overlapping
   * pops replace the effect so its completion callback never fires (and
   * `progress === 1` is float-rare anyway), which used to wedge the zoom
   * at 1.06x — cropping the world and pushing the minimap/HUD off-view.
   * Absolute targets converge no matter how pops overlap.
   */
  levelUpPop() {
    if (!this.active) return;
    const cam = this.scene?.cameras?.main;
    if (!cam || typeof cam.zoomTo !== 'function') return;
    cam.zoomTo(UI_SCALE * LEVEL_UP_ZOOM, LEVEL_UP_HALF_MS, 'Sine.easeIn');
    this.scene.time.delayedCall(LEVEL_UP_HALF_MS, () => {
      if (!this.active) return;
      cam.zoomTo(UI_SCALE, LEVEL_UP_HALF_MS, 'Sine.easeOut');
    });
  }

  /**
   * Per-frame tick; the integrator calls this from Scene.update with dt in
   * seconds. Decays trauma and applies the camera offset, animates damage
   * numbers. No-op when the scene is inactive.
   */
  update(dt) {
    if (!this.active) return;
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;

    if (this.trauma > 0) {
      this.trauma = traumaAfter(this.trauma, step);
      const cam = this.scene?.cameras?.main;
      if (cam && typeof cam.setOffset === 'function') {
        if (this.trauma <= 0) {
          cam.setOffset(0, 0);
        } else {
          const mag = shakeMagnitude(this.trauma, MAX_SHAKE_PX);
          cam.setOffset((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
        }
      }
    }

    if (this.numbers && step > 0) {
      for (const entry of this.numbers) {
        if (entry.life <= 0) continue;
        entry.life -= step;
        if (entry.life <= 0) {
          entry.text.setVisible(false);
          continue;
        }
        entry.text.y -= DAMAGE_RISE_PX_S * step;
        entry.text.setAlpha(entry.life / DAMAGE_LIFETIME_S);
      }
    }
  }

  // -- lazy pools ----------------------------------------------------------

  ensureSoftCircle() {
    const textures = this.scene?.textures;
    if (!textures || textures.exists(SOFT_CIRCLE_KEY)) return textures?.exists(SOFT_CIRCLE_KEY);
    const gfx = this.scene.make?.graphics?.({ x: 0, y: 0 }, false);
    if (!gfx) return false;
    // Soft dot: stacked white circles fading outward (no shader needed).
    gfx.fillStyle(0xffffff, 0.25);
    gfx.fillCircle(16, 16, 15);
    gfx.fillStyle(0xffffff, 0.5);
    gfx.fillCircle(16, 16, 10);
    gfx.fillStyle(0xffffff, 1);
    gfx.fillCircle(16, 16, 6);
    gfx.generateTexture(SOFT_CIRCLE_KEY, 32, 32);
    gfx.destroy();
    return true;
  }

  nextBurstEmitter() {
    if (!this.ensureSoftCircle()) return null;
    if (!this.bursts) {
      this.bursts = [];
      for (let i = 0; i < BURST_POOL_SIZE; i++) {
        const emitter = this.scene.add?.particles?.(0, 0, SOFT_CIRCLE_KEY, {
          emitting: false,
          lifespan: 450,
          scale: { start: 1, end: 0 },
          speed: 260,
        });
        if (!emitter) return null;
        emitter.setDepth(30);
        this.bursts.push(emitter);
      }
    }
    const emitter = this.bursts[this.burstCursor % this.bursts.length];
    this.burstCursor += 1;
    return emitter;
  }

  numberPool() {
    if (!this.numbers) {
      this.numbers = [];
      for (let i = 0; i < MAX_DAMAGE_NUMBERS; i++) {
        const text = this.scene.add?.text(-100, -100, '', {
          fontFamily: 'Inter, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#0b0b0d',
          strokeThickness: 6,
          resolution: UI_SCALE,
        });
        if (!text) return null;
        text.setDepth(40).setOrigin(0.5).setVisible(false);
        this.numbers.push({ text, life: 0, age: 0 });
      }
    }
    return this.numbers;
  }
}
