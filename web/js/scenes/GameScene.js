// Gameplay scene: wires the combat core (player, creeps, projectiles),
// a clamped camera follow (port of updateScreenPosition), and the
// win/lose hooks. Runs standalone before buildings/HUD/assets land by
// using generated placeholder textures and a drawn backdrop.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import { WORLD_HEIGHT, WORLD_WIDTH } from '../logic/paths.js';
import { modeByKey, questWon, rushWon } from '../logic/modes.js';
import { PLAYER_STARTS, RunState } from '../state.js';
import { ensureCombatTextures } from '../entities/textures.js';
import { Player } from '../entities/player.js';
import { CreepManager } from '../entities/creeps.js';
import { ProjectilePool } from '../entities/projectiles.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  create(data) {
    const modeKey = data?.mode === 'rush' ? 'rush' : 'quest';
    const mode = modeByKey(modeKey);
    this.registry.set('mode', modeKey);

    this.runState = new RunState(modeKey);
    this.isRush = modeKey === 'rush';
    this.over = false;

    // Buildings/HUD land later; until the buildings agent reports in,
    // win checks stay off so the scene can't "win" while empty.
    this.buildingsReady = false;
    this.buildingStatus = { mainBarracksAlive: true, barracksAlive: 0 };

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
    this.spawnAmbientCreeps();

    this.projectiles.collideWithPlayer(this.player.sprite, (bullet) => {
      const died = this.player.takeHit(bullet.damage, 'creep-shot');
      this.projectiles.kill(bullet);
      if (died) this.endRun(false);
    });
    this.projectiles.collideWithHostiles(this.creeps.group, (bullet, creep) => {
      this.creeps.takeHit(creep, bullet.damage, this.time.now / 1000);
      this.projectiles.kill(bullet);
    });

    // Locked follow clamped to the map, like updateScreenPosition.
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    cam.startFollow(this.player.sprite, false, 1, 1);

    // Esc/pause is handled elsewhere; game-over and victory go out as
    // scene events for later wiring (HUD, game-over screen).
    this.events.once('shutdown', () => {
      this.over = true;
    });
  }

  // Called by the buildings agent once barracks/towers exist. Status shape:
  // { mainBarracksAlive: bool, barracksAlive: int }.
  notifyBuildings(status) {
    this.buildingsReady = true;
    Object.assign(this.buildingStatus, status);
  }

  update(time, delta) {
    if (this.over) return;
    this.player.update(time, delta);
    this.creeps.update(time, delta, time / 1000);
    this.projectiles.update();
    this.checkWin();
  }

  checkWin() {
    if (!this.buildingsReady) return;
    const won = this.isRush
      ? rushWon({
          barracksAlive: this.buildingStatus.barracksAlive,
          creepsAlive: this.creeps.aliveCount(),
          projectilesAlive: this.projectiles.aliveCount(),
        })
      : questWon({ mainBarracksAlive: this.buildingStatus.mainBarracksAlive });
    if (won) this.endRun(true);
  }

  endRun(win) {
    if (this.over) return;
    this.over = true;
    const stats = {
      win,
      mode: this.registry.get('mode'),
      kills: this.runState.kills,
      expEarned: this.runState.expEarned,
      moneyEarned: this.runState.moneyEarned,
      lastDamageSource: this.runState.lastDamageSource,
      runTimeSeconds: this.runState.runTimeSeconds(),
      level: this.player.level,
    };
    this.events.emit(win ? 'win' : 'gameover', stats);
  }

  // A few ambient creeps so combat is live before barracks land. Quest
  // patrols use real waypoint paths; rush spawns chase the player.
  spawnAmbientCreeps() {
    if (this.isRush) {
      this.creeps.spawn('fourway', 1623, 2023, 0);
      this.creeps.spawn('cloud', 2423, 2023, 1);
      this.creeps.spawn('blade', 2023, 1623, 0);
    } else {
      this.creeps.spawn('fourway', 140, 2688, 0);
      this.creeps.spawn('cloud', 1350, 2850, 2);
      this.creeps.spawn('blade', 1715, 3050, 6);
    }
  }

  drawBackdrop() {
    const gfx = this.add.graphics();
    gfx.fillStyle(0x12283f, 1); // Abyss Navy
    gfx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    gfx.lineStyle(1, 0x1b3a5c, 1);
    for (let x = 0; x <= WORLD_WIDTH; x += 256) gfx.lineBetween(x, 0, x, WORLD_HEIGHT);
    for (let y = 0; y <= WORLD_HEIGHT; y += 256) gfx.lineBetween(0, y, WORLD_WIDTH, y);
    gfx.lineStyle(6, 0xc9333b, 1); // Territory Red world edge
    gfx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    gfx.setDepth(-10);
  }
}
