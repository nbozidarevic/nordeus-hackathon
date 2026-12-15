// Gameplay scene: wires combat (player, creeps, projectiles), buildings
// (towers, barracks), HUD, shop, juice, audio, tutorial, pause, minimap,
// and win/lose transitions for both modes.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import { WORLD_HEIGHT, WORLD_WIDTH } from '../logic/paths.js';
import { UI_SCALE, uiRootPos } from '../display.js';
import { CREEP_TYPES, creepHealthAt, creepSpeedMult } from '../entities/creeps.js';
import { circleHitsWall, makeWallGrid } from '../logic/collision.js';
import { baseDamageAt } from '../logic/progression.js';
import { bonusOf } from '../logic/shop.js';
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
import { Juice } from '../fx/juice.js';
import { createCombatAnims, playIdle } from '../fx/anims.js';
import { Mixer } from '../audio/mixer.js';
import { Synth } from '../audio/synth.js';
import { Music } from '../audio/music.js';
import { Tutorial } from '../ui/tutorial.js';
import { PauseMenu } from '../ui/pause.js';
import { Minimap } from '../ui/minimap.js';
import { TouchSticks } from '../ui/touch.js';
import {
  QUEST_FIRST_WAVE_DELAY_S,
  RUSH_FIRST_WAVE_DELAY_S,
  SPAWN_RADIUS,
  TOWER_SHOT_RANGE_PX,
  creepTypeFor,
  layoutFor,
  pathGroupFor,
  shouldSpawn,
  spawnableCount,
  waveSizeAt,
} from '../logic/waves.js';

// Enemy shots fly 5px/frame @60fps in the original (Projectile defaults).
const ENEMY_SHOT_SPEED = 300;
const LOW_HP_FRACTION = 0.3;
// Towers volley every 0.15s; cap their sound well below that rate.
const TOWER_SOUND_SECONDS = 0.4;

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
    createCombatAnims(this);
    this.juice = new Juice(this);

    // Audio starts on the first gesture (autoplay policy) with the
    // mode's music loop. Strictly once: separate pointer/key listeners
    // used to each start it, so the first shot restarted the song.
    this.mixer = new Mixer();
    this.synth = new Synth(this.mixer);
    this.music = new Music(this.mixer);
    let audioUnlocked = false;
    const unlockAudio = () => {
      if (audioUnlocked) return;
      audioUnlocked = true;
      this.mixer.unlock();
      this.music.start(modeKey);
    };
    this.input.once('pointerdown', unlockAudio);
    this.input.keyboard.once('keydown', unlockAudio);

    this.drawBackdrop();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    // Quest walls (rush has none): baked bit-grid, null-safe everywhere.
    this.walls = modeKey === 'quest' ? makeWallGrid(this.cache.json.get('grid-quest')) : null;

    this.projectiles = new ProjectilePool(this);

    const start = PLAYER_STARTS[modeKey];
    this.touch = new TouchSticks(this);
    this.player = new Player(this, start.x, start.y, {
      projectiles: this.projectiles,
      runState: this.runState,
      owned: [...mode.freeItems],
      maxHealth: mode.playerHealth,
      touch: this.touch,
    });
    playIdle(this.player.sprite, 'player');

    this.creeps = new CreepManager(this, {
      projectiles: this.projectiles,
      player: this.player,
      runState: this.runState,
      rush: this.isRush,
    });

    const layout = layoutFor(modeKey);
    this.lastTowerSound = 0;
    this.towers = new Towers({
      scene: this,
      enemyShots: (x, y, angle) => this.fireTowerShot(x, y, angle),
    });
    this.towers.create(layout.towers);
    for (const t of this.towers.list) {
      playIdle(t.sprite, t.guardian ? 'tower-main' : 'tower');
    }

    this.barracks = new Barracks({
      scene: this,
      spawnCreeps: (barrack, budget) => this.spawnWave(barrack, budget),
      guardiansAlive: () => this.towers.guardiansAlive,
      firstWaveDelay: this.isRush ? RUSH_FIRST_WAVE_DELAY_S : QUEST_FIRST_WAVE_DELAY_S,
    });
    this.barracks.create(layout.barracks);
    this.barracks.list.forEach((record, index) => {
      record.pathGroup = pathGroupFor(modeKey, index);
      if (!record.main) playIdle(record.sprite, 'barracks');
    });

    this.hud = new Hud({ scene: this });
    this.minimap = new Minimap({ scene: this, mode: modeKey });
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
      onToggle: (open) => {
        if (open) {
          this.tutorial?.notifyShopOpened();
          this.synth.play('uiClick');
        }
      },
      onPurchase: (item, result) => {
        if (!result.ok) {
          this.synth.play('uiClick');
        } else if (item.key === 'potion') {
          this.synth.play('potionDrink');
        } else {
          this.synth.play('shopBuy');
        }
      },
    });
    this.tutorial = new Tutorial({ scene: this });
    this.pause = new PauseMenu({
      scene: this,
      onShow: () => this.mixer.suspend('pause'),
      onResume: () => this.mixer.resume('pause'),
      onQuit: () => {
        this.mixer.resume('pause');
        this.scene.start('menu');
      },
      getMuted: () => this.mixer.muted,
      toggleMute: () => this.mixer.toggleMute(),
      closeShop: () => this.shop.close(),
      getVolumes: () => ({ ...this.mixer.volumes }),
      setVolumes: (v) => this.mixer.setVolumes(v),
    });
    // M mutes anywhere; the pause menu handles M while it is open.
    this.input.keyboard.on('keydown-M', () => {
      if (!this.pause.isOpen) this.mixer.toggleMute();
    });
    // Web-native pillar: tab blur pauses the run.
    this.game.events.on('blur', () => {
      if (!this.over) this.pause.openMenu();
    });

    // Solid buildings: the player can't walk through towers or barracks
    // (port of Player fCollisionWithTower/Barrack).
    this.physics.add.collider(this.player.sprite, this.towers.group);
    this.physics.add.collider(this.player.sprite, this.barracks.group);

    this.projectiles.collideWithPlayer(this.player.sprite, (bullet) => {
      const died = this.player.takeHit(bullet.damage, bullet.source ?? 'enemy-shot');
      this.projectiles.kill(bullet);
      if (died) this.endRun(false);
    });
    this.projectiles.collideWithHostiles(this.creeps.group, (bullet, creep) => {
      const died = this.creeps.takeHit(creep, bullet.damage, this.time.now / 1000);
      this.projectiles.kill(bullet);
      this.synth.play('enemyHit');
      if (died) {
        this.juice.burst(creep.x, creep.y, { color: 0xc9333b, count: 16 });
        this.juice.shake(0.35);
        this.juice.hitStop(60);
        this.synth.play('enemyDie');
        this.tutorial.notifyKill();
      } else {
        this.juice.flash(creep);
        this.juice.damageNumber(creep.x, creep.y - 30, bullet.damage, '#f5b301');
      }
    });
    this.projectiles.collideWithHostiles(this.towers.group, (bullet, target) => {
      const destroyed = this.towers.damage(target.getData('towerRef'), bullet.damage);
      this.projectiles.kill(bullet);
      this.synth.play('enemyHit');
      if (destroyed) {
        this.juice.burst(target.x, target.y, { color: 0xf5b301, count: 24 });
        this.juice.shake(0.5);
        this.juice.hitStop(120);
        this.synth.play('explosion');
      }
    });
    this.projectiles.collideWithHostiles(this.barracks.group, (bullet, target) => {
      const record = target.getData('barrackRef');
      const outcome = this.barracks.damage(record, bullet.damage);
      // The gated main barracks is shot clean through, like the original.
      if (outcome === 'invulnerable') return;
      this.projectiles.kill(bullet);
      this.synth.play('enemyHit');
      if (outcome === 'dead') {
        this.juice.burst(target.x, target.y, { color: record.main ? 0xf4f1ea : 0xc9333b, count: 32 });
        this.juice.shake(0.6);
        this.juice.hitStop(120);
        this.synth.play('explosion');
      }
    });

    // Locked follow clamped to the map, like updateScreenPosition.
    // Zoomed 2x on hidpi so the 1280x720 view fills a 2x backbuffer.
    // Camera zoom breaks scrollFactor-0 rendering (a Phaser gotcha), so the
    // UI roots are world-locked containers re-pinned to the camera scroll
    // on every follow update instead — same visible result, zoom-safe.
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    cam.setZoom(UI_SCALE);
    cam.startFollow(this.player.sprite, false, 1, 1);
    cam.on('followupdate', () => this.syncUiRoots());
    this.syncUiRoots();

    this.events.once('shutdown', () => {
      this.over = true;
      this.music.stop();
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
      source: 'tower-shot',
    });
    const now = this.time.now / 1000;
    if (now - this.lastTowerSound >= TOWER_SOUND_SECONDS) {
      this.lastTowerSound = now;
      this.synth.play('towerShot');
    }
  }

  // One barrack wave: up to 7 creeps scattered around the barrack center,
  // types and paths rotating like Barrack.SpawnCreeps. Size and health ramp
  // gently with run time (remake difficulty — see waveSizeAt/creepHealthAt);
  // in rush, health and speed also scale with the player level at about
  // half the player's own growth (quest balance stays fixed).
  // Budget caps this wave's fair share of free cap slots (Barracks splits
  // them across every firing barrack so none starves once capped).
  spawnWave(barrack, budget = Infinity) {
    if (!shouldSpawn(this.creeps.aliveCount())) return;
    const elapsed = this.runState?.runTimeSeconds() ?? 0;
    const count = Math.min(spawnableCount(this.creeps.aliveCount(), waveSizeAt(elapsed)), budget);
    const level = this.isRush ? this.player.level : 1;
    const hp = creepHealthAt(elapsed, level);
    const speedMult = this.isRush ? creepSpeedMult(level) : 1;
    const { start, count: pathCount } = barrack.pathGroup ?? pathGroupFor(this.modeKey, 0);
    for (let i = 0; i < count; i++) {
      const type = creepTypeFor(i);
      const position = this.scatterPosition(barrack.cx, barrack.cy, CREEP_TYPES[type].size / 2);
      if (!position) continue;
      const pathIndex = this.isRush ? 0 : start + (i % pathCount);
      const creep = this.creeps.spawn(type, position.x, position.y, pathIndex, hp, speedMult);
      if (creep) playIdle(creep, type);
    }
  }

  scatterPosition(cx, cy, radius = 20) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * SPAWN_RADIUS;
      const x = Math.max(0, Math.min(WORLD_WIDTH - 1, cx + Math.cos(angle) * dist));
      const y = Math.max(0, Math.min(WORLD_HEIGHT - 1, cy + Math.sin(angle) * dist));
      if (this.walls && circleHitsWall(this.walls, x, y, radius)) continue;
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
    if (this.over) return;
    // Re-pin every frame (not just on followupdate): zoom sweeps such as
    // the level-up punch move the view without scrolling, and the roots
    // would otherwise drift until the player moves.
    this.syncUiRoots();
    // Overlays freeze the world but never the HUD — readouts stay live.
    // Player followers (range ring, health bar) also stay live so shop
    // purchases reflect the moment they're bought, not on close.
    if (this.shop.isOpen || this.pause.isOpen) {
      this.refreshHud();
      this.player.syncFollowers(0);
      return;
    }
    const dt = Math.min(delta / 1000, 0.05);
    // Foolproof death check: ends the run no matter which damage path
    // landed the killing blow (bullets, blade melee, or anything future).
    if (!this.player.alive) {
      this.endRun(false);
      return;
    }
    // Physics already stepped this frame (it runs on UPDATE, before
    // scene.update): resolve the new positions against walls first, then
    // let entities steer. All three are null-safe no-ops in rush.
    this.player.resolveWalls(this.walls);
    this.creeps.resolveWalls(this.walls);
    this.touch.update();
    this.player.update(time, delta);
    this.creeps.update(time, delta, time / 1000);
    this.projectiles.update(this.walls);
    this.towers.update(dt, this.player.x, this.player.y);
    this.barracks.update(dt, this.creeps.aliveCount());
    this.juice.update(dt);
    this.tutorial.update(time);
    this.refreshHud();
    this.checkWin();
  }

  refreshHud() {
    this.hud.update({
      health: this.player.health,
      level: this.player.level,
      money: this.player.money,
      xp: this.player.experience,
      xpNext: this.player.nextLevel,
      owned: this.player.owned,
      // StatsBar.cs damage readout: base+bonus, bare.
      damage: `${baseDamageAt(this.player.level)}+${bonusOf(this.player.owned, 'dmgIncrement')}`,
    });
    const isLowHp = this.player.health / this.player.maxHealth < LOW_HP_FRACTION;
    this.hud.showLowHp(isLowHp);
    this.music.setTension(isLowHp);
    this.minimap.update({
      playerX: this.player.x,
      playerY: this.player.y,
      worldW: WORLD_WIDTH,
      worldH: WORLD_HEIGHT,
      towers: this.towers.list.filter((t) => t.hp > 0).map((t) => ({ x: t.cx, y: t.cy, size: t.size })),
      barracks: this.barracks.list.filter((b) => b.hp > 0).map((b) => ({ x: b.cx, y: b.cy, size: b.size })),
      creepGroup: this.creeps.group,
    });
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
    this.music.stop();
    this.synth.play(win ? 'winFanfare' : 'gameOver');
    this.scene.start('end', {
      result: win ? 'win' : 'lose',
      mode: this.modeKey,
      stats: {
        level: this.player.level,
        kills: this.runState.kills,
        gold: this.runState.moneyEarned,
        timeMs: this.runState.runTimeSeconds() * 1000,
        lastDamageSource: this.runState.lastDamageSource,
        money: this.player.money,
        guardiansAlive: this.towers.guardiansAlive,
      },
    });
  }

  // Re-pin the world-locked UI roots to the compensated camera anchor.
  // Runs on every camera follow update (during cameras.render, before the
  // draw), so the 1280x720-authored UI always covers exactly the visible
  // view. See uiRootPos for the anchor math.
  syncUiRoots() {
    const at = uiRootPos(this);
    const roots = [
      this.hud?.container,
      this.hud?.vigContainer,
      this.minimap?.container,
      this.tutorial?.container,
      this.shop?.container,
      this.shop?.buttonContainer,
      this.touch?.container,
      this.pause?.container,
    ];
    for (const root of roots) root?.setPosition(at.x, at.y);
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
