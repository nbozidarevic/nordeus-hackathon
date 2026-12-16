// Creeps. Port of Creep.cs + FourWayCreep.cs + CloudCreep.cs +
// BladeCreep.cs: waypoint patrols (there-and-back), player chase, and
// per-type attacks. Speeds convert px/frame @60fps to px/second.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import { CONTROL_POINTS, CONTROL_POINT_RADIUS, PATHS, pingPong } from '../logic/paths.js';
import {
  bodyCenter,
  circleHitsWall,
  hasLineOfSight,
  slideMove,
  syncBodyToSprite,
} from '../logic/collision.js';
import { DEFAULT_ENEMY_DAMAGE, DEFAULT_ENEMY_RANGE } from './projectiles.js';
import { HP_BAR } from '../fx/colors.js';

export const MAX_CREEPS = 100; // InGameScreen.MaxNumberOfCreeps
export const CREEP_BASE_DAMAGE = 3; // Unit default; added to hits taken (Unit.hit)
export const CREEP_HEALTH = 100; // Unit default
export const CREEP_DROP_EXP = 73; // Unit default
export const CREEP_DROP_MONEY = 93; // Unit default
export const CREEP_AGGRO_RANGE = 500; // quest chase radius in Creep.Update
export const CREEP_CONTACT_RANGE = 50; // fCollisionWithPlayer stops movement
export const HEALTH_BAR_SECONDS = 5; // shouldDrawHealth window after a hit
// Separation weight: neighbor push vs the chase heading (unit vector).
// Spreads a stacked pack into a ring without stalling the approach.
export const SEPARATION_WEIGHT = 0.6;

// Rush scaling (remake difficulty): +10 HP per minute of run time plus
// +15 per player level — half the player's own +29/level, so the player
// still outpaces the pack but the pack doesn't fall over. Pure for tests.
export function creepHealthAt(elapsedSeconds, playerLevel = 1) {
  return (
    CREEP_HEALTH +
    Math.floor(Math.max(0, elapsedSeconds) / 60) * 10 +
    Math.max(0, playerLevel - 1) * 15
  );
}

// Rush speed scaling: +2% move speed per player level, capped at +30%.
// Small on purpose — speed is the most frustrating stat to chase.
export function creepSpeedMult(playerLevel = 1) {
  return Math.min(1.3, 1 + Math.max(0, playerLevel - 1) * 0.02);
}

// Separation steering: push away from neighbors within `radius`, weighted
// by closeness (1 at contact, 0 at the rim). Keeps the pack from stacking
// on one pixel when every creep chases the same point. Pure for tests.
export function separationAt(x, y, others, radius) {
  let px = 0;
  let py = 0;
  if (!(radius > 0)) return { x: 0, y: 0 };
  const r2 = radius * radius;
  for (const o of others) {
    const dx = x - o.x;
    const dy = y - o.y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r2 || d2 < 0.0001) continue;
    const d = Math.sqrt(d2);
    const w = (1 - d / radius) / d;
    px += dx * w;
    py += dy * w;
  }
  return { x: px, y: py };
}

// Unstick steering: a heading perpendicular to `desired` whose first step
// lands in the open (tries `side`, then the other side, at 40px and 80px
// lookaheads). Null when hemmed in — the creep keeps grinding. Pure.
export function detourAngle(grid, x, y, desired, radius, side = 1) {
  for (const reach of [40, 80]) {
    for (const s of [side, -side]) {
      const a = desired + (s * Math.PI) / 2;
      if (!circleHitsWall(grid, x + Math.cos(a) * reach, y + Math.sin(a) * reach, radius)) {
        return a;
      }
    }
  }
  return null;
}

const PX_PER_SECOND_PER_FRAME_PX = 60; // original ran movement per frame @60fps

// speed: px/frame from each creep's constructor. projSpeed: px/frame for its
// shots, with the rush-mode value the original swaps in.
export const CREEP_TYPES = {
  fourway: {
    texture: 'creep-fourway',
    size: 50,
    speed: 2,
    range: 300,
    fireDelay: 1.0,
    projSpeed: 5,
    rushProjSpeed: 2,
    bullet: 'bullet-enemy',
    aimed: false,
  },
  cloud: {
    texture: 'creep-cloud',
    size: 70,
    speed: 2,
    range: 550,
    fireDelay: 0.5,
    projSpeed: 5,
    rushProjSpeed: 3,
    bullet: 'bullet-cloud',
    aimed: true,
  },
  blade: {
    texture: 'creep-blade',
    size: 100,
    speed: 4,
    range: 50, // Width/2 — melee reach
    fireDelay: 0.25,
    meleeDamage: 5,
    aimed: false,
  },
};

export class CreepManager {
  constructor(scene, { projectiles, player = null, runState = null, rush = false } = {}) {
    this.scene = scene;
    this.projectiles = projectiles;
    this.player = player;
    this.runState = runState;
    this.rush = rush;
    this.group = scene.physics.add.group({ maxSize: MAX_CREEPS });
    this.healthGfx = scene.add.graphics().setDepth(11);
    this.grid = null; // refreshed by resolveWalls every frame (update reads it)
  }

  setPlayer(player) {
    this.player = player;
  }

  aliveCount() {
    return this.group.countActive(true);
  }

  // The barracks agent calls this; honours the 100-creep cap by refusing.
  spawn(type, x, y, pathIndex = 0, health = CREEP_HEALTH, speedMult = 1) {
    const cfg = CREEP_TYPES[type];
    if (!cfg) return null;
    const path = PATHS[pathIndex] ?? PATHS[0];
    const creep = this.group.get(x, y, cfg.texture);
    if (!creep) return null;
    creep.setActive(true).setVisible(true);
    creep.setTexture(cfg.texture);
    creep.setDepth(6);
    creep.setRotation(0);
    if (creep.body) {
      creep.body.setEnable(true);
      creep.body.stop();
      creep.body.setSize(cfg.size, cfg.size);
      creep.body.setCollideWorldBounds(true);
    }
    creep.creepType = type;
    creep.cfg = cfg;
    creep.route = pingPong(path.nodes);
    creep.nodeIndex = 0;
    creep.preX = x;
    creep.preY = y;
    creep.health = health;
    creep.maxHealth = health;
    creep.speedMult = speedMult;
    creep.fireTimer = Math.random() * cfg.fireDelay;
    creep.lastHit = -100;
    creep.creepRef = this;
    // Unstick state (reset every spawn — the pool recycles these objects).
    creep.wallHit = false;
    creep.stuckTimer = 0;
    creep.lastD = Infinity;
    creep.detourUntil = -1;
    creep.detourAngle = 0;
    creep.detourSide = Math.random() < 0.5 ? 1 : -1;
    return creep;
  }

  kill(creep) {
    creep.body.stop();
    this.group.killAndHide(creep);
    creep.body.setEnable(false);
  }

  // Unit.hit quirk, kept 1:1: the victim's own base damage is added to the
  // incoming shot. Returns true if the creep died.
  takeHit(creep, damage, timeSeconds) {
    creep.health -= damage + CREEP_BASE_DAMAGE;
    creep.lastHit = timeSeconds;
    if (creep.health <= 0) {
      this.kill(creep);
      this.player?.gainFromKill(CREEP_DROP_EXP, CREEP_DROP_MONEY);
      return true;
    }
    return false;
  }

  // Wall resolve: a creep whose post-physics position touches a wall
  // slides along it axis-by-axis (same slideMove as the player) instead
  // of dead-stopping — full reverts wedge chasers on corners forever.
  // Only a fully blocked creep holds position and backtracks one route
  // node (the Creep.cs wall block, wrapping like the original). Reads
  // bodies (fresh — sprites are one step stale in scene.update).
  // No-op without a grid (rush).
  resolveWalls(grid) {
    this.grid = grid ?? null;
    if (!grid) return;
    for (const creep of this.group.getChildren()) {
      if (!creep.active) continue;
      const at = bodyCenter(creep.body) ?? { x: creep.x, y: creep.y };
      const r = creep.cfg.size / 2;
      if (!circleHitsWall(grid, at.x, at.y, r)) {
        creep.preX = at.x;
        creep.preY = at.y;
        creep.wallHit = false;
        continue;
      }
      const to = slideMove(grid, creep.preX, creep.preY, at.x, at.y, r);
      creep.wallHit = to.x !== at.x || to.y !== at.y;
      if (to.x === creep.preX && to.y === creep.preY) {
        creep.setPosition(creep.preX, creep.preY);
        creep.nodeIndex = (creep.nodeIndex - 1 + creep.route.length) % creep.route.length;
      } else {
        creep.setPosition(to.x, to.y);
        creep.preX = to.x;
        creep.preY = to.y;
      }
      syncBodyToSprite(creep);
    }
  }

  update(_time, delta, timeSeconds) {
    const dt = delta / 1000;
    const player = this.player;
    const px = player?.x ?? 0;
    const py = player?.y ?? 0;
    const playerAlive = player?.alive ?? false;
    // Neighbor positions, collected once for separation steering.
    const bodies = this.group
      .getChildren()
      .filter((c) => c.active)
      .map((c) => ({ x: c.x, y: c.y }));

    for (const creep of this.group.getChildren()) {
      if (!creep.active) continue;
      const cfg = creep.cfg;
      const speed = cfg.speed * PX_PER_SECOND_PER_FRAME_PX * (creep.speedMult ?? 1);
      const distToPlayer = Math.hypot(px - creep.x, py - creep.y);

      // Attack: the timer resets every interval even out of range
      // (Creep.cs), so creeps never fire instantly on approach.
      creep.fireTimer += dt;
      if (creep.fireTimer > cfg.fireDelay) {
        creep.fireTimer = 0;
        if (playerAlive && distToPlayer < cfg.range) this.fire(creep, px, py);
      }

      // Move: rush creeps always chase; quest creeps chase within 500px,
      // else walk their waypoint route. Contact with the player holds them.
      if (!playerAlive || distToPlayer < CREEP_CONTACT_RANGE) {
        creep.body.stop();
        creep.stuckTimer = 0;
        creep.detourUntil = -1;
        continue;
      }
      let tx;
      let ty;
      if (this.rush || distToPlayer < CREEP_AGGRO_RANGE) {
        tx = px;
        ty = py;
      } else {
        const pointId = creep.route[creep.nodeIndex];
        const wp = CONTROL_POINTS[pointId];
        if (Math.hypot(wp.x - creep.x, wp.y - creep.y) < CONTROL_POINT_RADIUS) {
          creep.nodeIndex = (creep.nodeIndex + 1) % creep.route.length;
        }
        const next = CONTROL_POINTS[creep.route[creep.nodeIndex]];
        tx = next.x;
        ty = next.y;
      }
      // Unstick: grinding a wall without closing in steers a perpendicular
      // detour (alternating sides) until the straight line clears — no more
      // wedging on corners. Sliding in resolveWalls handles the rest.
      const desired = Math.atan2(ty - creep.y, tx - creep.x);
      const d = Math.hypot(tx - creep.x, ty - creep.y);
      if (
        creep.detourUntil >= 0 &&
        (timeSeconds >= creep.detourUntil ||
          hasLineOfSight(this.grid, creep.x, creep.y, tx, ty, cfg.size / 2))
      ) {
        creep.detourUntil = -1;
      }
      if (creep.detourUntil < 0) {
        if (creep.wallHit && d >= creep.lastD - 1) creep.stuckTimer += dt;
        else creep.stuckTimer = 0;
        creep.lastD = d;
        if (creep.stuckTimer > 0.75) {
          // Side persists across triggers (wall-following commits to one
          // way around); flipping it each time would oscillate in place.
          // detourAngle itself falls through to the other side when the
          // preferred one is shut.
          const det = detourAngle(this.grid, creep.x, creep.y, desired, cfg.size / 2, creep.detourSide);
          creep.stuckTimer = 0;
          if (det !== null) {
            creep.detourAngle = det;
            creep.detourUntil = timeSeconds + 0.9;
          }
        }
      }
      const aim = creep.detourUntil >= 0 ? creep.detourAngle : desired;
      // Separation: blend a push away from close neighbors into the aim
      // so the pack rings the target instead of stacking on one pixel.
      const sep = separationAt(creep.x, creep.y, bodies, cfg.size);
      const ax = Math.cos(aim) + sep.x * SEPARATION_WEIGHT;
      const ay = Math.sin(aim) + sep.y * SEPARATION_WEIGHT;
      this.scene.physics.moveTo(creep, creep.x + ax * 100, creep.y + ay * 100, speed);

      // No code spin: the blade-idle sheet's 30 frames ARE the spin sequence.
    }

    this.drawHealthBars(timeSeconds);
  }

  fire(creep, px, py) {
    const cfg = creep.cfg;
    if (creep.creepType === 'blade') {
      // BladeCreep.Fire deals 5 direct damage, bypassing Unit.hit.
      if (this.player && dist(creep, px, py) < cfg.range) {
        this.player.takeDirectDamage(cfg.meleeDamage, 'blade');
      }
      return;
    }
    if (!this.projectiles) return;
    const projSpeed =
      (this.rush ? cfg.rushProjSpeed : cfg.projSpeed) * PX_PER_SECOND_PER_FRAME_PX;
    if (cfg.aimed) {
      const dx = px - creep.x;
      const dy = py - creep.y;
      if (Math.hypot(dx, dy) < 0.1) return;
      this.projectiles.fire({
        x: creep.x,
        y: creep.y,
        angle: Math.atan2(dy, dx),
        speed: projSpeed,
        range: DEFAULT_ENEMY_RANGE,
        damage: DEFAULT_ENEMY_DAMAGE,
        isPlayer: false,
        texture: cfg.bullet,
        source: 'creep-shot',
      });
    } else {
      // FourWayCreep fires one shot along each cardinal axis.
      for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        this.projectiles.fire({
          x: creep.x,
          y: creep.y,
          angle,
          speed: projSpeed,
          range: DEFAULT_ENEMY_RANGE,
          damage: DEFAULT_ENEMY_DAMAGE,
          isPlayer: false,
          texture: cfg.bullet,
          source: 'creep-shot',
        });
      }
    }
  }

  drawHealthBars(nowSeconds) {
    const gfx = this.healthGfx;
    gfx.clear();
    for (const creep of this.group.getChildren()) {
      if (!creep.active) continue;
      if (nowSeconds - creep.lastHit >= HEALTH_BAR_SECONDS) continue;
      const w = creep.cfg.size;
      const frac = Math.max(0, creep.health / creep.maxHealth);
      // Fresh body, not the one-step-stale sprite (bars trail + pop on
      // turns otherwise — same staleness as the wall resolves above).
      const at = bodyCenter(creep.body) ?? creep;
      const x = at.x - w / 2;
      const y = at.y - creep.cfg.size / 2 - 10;
      gfx.fillStyle(HP_BAR.frame, 1);
      gfx.fillRect(x, y, w, 7);
      gfx.fillStyle(frac > 0.2 ? HP_BAR.green : HP_BAR.red, 1);
      gfx.fillRect(x + 1, y + 1, (w - 2) * frac, 5);
    }
  }
}

function dist(creep, px, py) {
  return Math.hypot(px - creep.x, py - creep.y);
}
