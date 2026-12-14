// Gameplay scene: wires combat (player, creeps, projectiles), buildings
// (towers, barracks), HUD, shop, and win/lose transitions for both modes.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import { WORLD_HEIGHT, WORLD_WIDTH } from '../logic/paths.js';
import { modeByKey, questWon, rushWon } from '../logic/modes.js';
import { PLAYER_STARTS, RunState } from '../state.js';
import { ensureCombatTextures } from '../entities/textures.js';
import { Player } from '../entities/player.js';
import { CreepManager } from '../entities/creeps.js';
import { DEFAULT_ENEMY_DAMAGE, ProjectilePool } from '../entities/projectiles.js';
import { Towers } from '../buildings/towers.js';
import { Barracks } from '../buildings/barracks.js';
import { Hud } from '../ui/hud.js';
import { ShopPanel } from '../ui/shop.js';
import {
  SPAWN_PER_WAVE,
  SPAWN_RADIUS,
  TOWER_SHOT_RANGE_PX,
  creepTypeFor,
  layoutFor,
  pathGroupFor,
  shouldSpawn,
  spawnableCount,
} from '../logic/waves.js';

// Enemy shots fly 5px/frame @60fps in the original (Projectile defaults).
const ENEMY_SHOT_SPEED = 300;
const LOW_HP_FRACTION = 0.3;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  create(data) {
    const modeKey = data?.mode === 'rush' ? 'rush' : 'quest';
    const mode = modeByKey(modeKey);
    this.modeKey = modeKey;
    this.isRush = modeKey === 'rush';
    this.over = false;

    this.runState = new RunState(modeKey);
    this.events.on('guardian-down', () => this.runState.onGuardianDown());

    ensureCombatTextures(this);
    this.drawBackdrop();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.projectiles = new ProjectilePool(this);

    const start = PLAYER_STARTS[modeKey];
    this.player = new Player(this, start.x, start.y, {
      projectiles: this.projectiles,
      runState: this.runState,
      owned: [...mode.freeItems],
      maxHealth: mode.playerHealth,
    });

    this.creeps = new CreepManager(this, {
      projectiles: this.projectiles,
      player: this.player,
      runState: this.runState,
      rush: this.isRush,
    });

    const layout = layoutFor(modeKey);
    this.towers = new Towers({
      scene: this,
      enemyShots: (x, y, angle) => this.fireTowerShot(x, y, angle),
    });
    this.towers.create(layout.towers);

    this.barracks = new Barracks({
      scene: this,
      spawnCreeps: (barrack) => this.spawnWave(barrack),
      guardiansAlive: () => this.towers.guardiansAlive,
    });
    this.barracks.create(layout.barracks);
    this.barracks.list.forEach((record, index) => {
      record.pathGroup = pathGroupFor(modeKey, index);
    });

    this.hud = new Hud({ scene: this });
    this.shop = new ShopPanel({
      scene: this,
      getState: () => ({
        money: this.player.money,
        health: this.player.health,
        maxHealth: this.player.maxHealth,
        owned: this.player.owned,
      }),
      applyPurchase: (result) => {
        this.player.money = result.money;
        this.player.health = result.health;
        this.player.owned = [...result.owned];
      },
    });

    this.projectiles.collideWithPlayer(this.player.sprite, (bullet) => {
      const died = this.player.takeHit(bullet.damage, 'enemy-shot');
      this.projectiles.kill(bullet);
      if (died) this.endRun(false);
    });
    this.projectiles.collideWithHostiles(this.creeps.group, (bullet, creep) => {
      this.creeps.takeHit(creep, bullet.damage, this.time.now / 1000);
      this.projectiles.kill(bullet);
    });
    this.projectiles.collideWithHostiles(this.towers.group, (bullet, target) => {
      this.towers.damage(target.getData('towerRef'), bullet.damage);
      this.projectiles.kill(bullet);
    });
    this.projectiles.collideWithHostiles(this.barracks.group, (bullet, target) => {
      const outcome = this.barracks.damage(target.getData('barrackRef'), bullet.damage);
      // The gated main barracks is shot clean through, like the original.
      if (outcome !== 'invulnerable') this.projectiles.kill(bullet);
    });

    // Locked follow clamped to the map, like updateScreenPosition.
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    cam.startFollow(this.player.sprite, false, 1, 1);

    this.input.keyboard.on('keydown-ESC', () => {
      if (this.shop.isOpen) this.shop.close();
      else this.scene.start('boot');
    });
    this.events.once('shutdown', () => {
      this.over = true;
    });
  }

  fireTowerShot(x, y, angle) {
    this.projectiles.fire({
      x,
      y,
      angle,
      speed: ENEMY_SHOT_SPEED,
      range: TOWER_SHOT_RANGE_PX,
      damage: DEFAULT_ENEMY_DAMAGE,
      isPlayer: false,
      texture: 'bullet-tower',
    });
  }

  // One barrack wave: up to 7 creeps scattered around the barrack center,
  // types and paths rotating like Barrack.SpawnCreeps.
  spawnWave(barrack) {
    if (!shouldSpawn(this.creeps.aliveCount())) return;
    const count = spawnableCount(this.creeps.aliveCount(), SPAWN_PER_WAVE);
    const { start, count: pathCount } = barrack.pathGroup ?? pathGroupFor(this.modeKey, 0);
    for (let i = 0; i < count; i++) {
      const type = creepTypeFor(i);
      const position = this.scatterPosition(barrack.cx, barrack.cy);
      if (!position) continue;
      const pathIndex = this.isRush ? 0 : start + (i % pathCount);
      this.creeps.spawn(type, position.x, position.y, pathIndex);
    }
  }

  scatterPosition(cx, cy) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * SPAWN_RADIUS;
      const x = Math.max(0, Math.min(WORLD_WIDTH - 1, cx + Math.cos(angle) * dist));
      const y = Math.max(0, Math.min(WORLD_HEIGHT - 1, cy + Math.sin(angle) * dist));
      if (!this.creepNear(x, y, 40)) return { x, y };
    }
    return null;
  }

  creepNear(x, y, radius) {
    for (const creep of this.creeps.group.getChildren()) {
      if (!creep.active) continue;
      if (Math.hypot(creep.x - x, creep.y - y) < radius) return true;
    }
    return false;
  }

  update(time, delta) {
    if (this.over || this.shop.isOpen) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.player.update(time, delta);
    this.creeps.update(time, delta, time / 1000);
    this.projectiles.update();
    this.towers.update(dt, this.player.x, this.player.y);
    this.barracks.update(dt);
    this.hud.update({
      health: this.player.health,
      maxHealth: this.player.maxHealth,
      level: this.player.level,
      mode: this.modeKey,
      guardiansAlive: this.towers.guardiansAlive,
      guardiansTotal: 4,
      barracksAlive: this.barracks.alive,
      money: this.player.money,
      xp: this.player.experience,
      xpNext: this.player.nextLevel,
      owned: this.player.owned,
    });
    this.hud.showLowHp(this.player.health / this.player.maxHealth < LOW_HP_FRACTION);
    this.checkWin();
  }

  checkWin() {
    const won = this.isRush
      ? rushWon({
          barracksAlive: this.barracks.alive,
          creepsAlive: this.creeps.aliveCount(),
          projectilesAlive: this.projectiles.aliveCount(),
        })
      : questWon({ mainBarracksAlive: this.barracks.mainAlive });
    if (won) this.endRun(true);
  }

  endRun(win) {
    if (this.over) return;
    this.over = true;
    this.scene.start('end', {
      result: win ? 'win' : 'lose',
      mode: this.modeKey,
      stats: {
        level: this.player.level,
        kills: this.runState.kills,
        gold: this.runState.moneyEarned,
        timeMs: this.runState.runTimeSeconds() * 1000,
      },
    });
  }

  drawBackdrop() {
    const key = this.isRush ? 'map-rush' : 'map-quest';
    if (this.textures.exists(key)) {
      this.add
        .image(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, key)
        .setDisplaySize(WORLD_WIDTH, WORLD_HEIGHT)
        .setDepth(-10);
    } else {
      this.add
        .rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0x12283f)
        .setDepth(-10);
    }
    const edge = this.add.graphics().setDepth(-9);
    edge.lineStyle(6, 0xc9333b, 1);
    edge.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }
}
