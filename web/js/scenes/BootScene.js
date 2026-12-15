// Title screen. The original hid Quest/Rush behind left- vs right-click on
// the menu image; here both modes are explicit buttons. Also preloads the
// shared map + bullet art so the game scene never waits on it.

// A ?mode= deep link auto-starts that mode exactly once per page load, so
// quitting back to the menu afterwards shows the menu instead of looping.
import { UI_SCALE } from '../display.js';

let linkedMode = new URLSearchParams(window.location.search).get('mode');

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    this.load.image('map-quest', 'assets/maps/quest.png');
    this.load.image('map-rush', 'assets/maps/rush.png');
    this.load.image('minimap-quest', 'assets/maps/quest-minimap.png');
    this.load.image('minimap-rush', 'assets/maps/rush-minimap.png');
    this.load.image('bullet-player', 'assets/sprites/bullet01.png');
    this.load.image('bullet-player-2', 'assets/sprites/bullet02.png');
    this.load.image('bullet-player-3', 'assets/sprites/bullet03.png');
    this.load.image('bullet-tower', 'assets/sprites/tower-bullet.png');
    this.load.image('bullet-enemy', 'assets/sprites/triangle-bullet.png');
    this.load.image('bullet-cloud', 'assets/sprites/cloud-bullet.png');
    this.load.image('range-ring', 'assets/sprites/range.png');
    this.load.image('item-1', 'assets/sprites/1.png');
    this.load.image('item-2', 'assets/sprites/2.png');
    this.load.image('item-3', 'assets/sprites/3.png');
    this.load.image('item-4', 'assets/sprites/4.png');
    this.load.image('item-5', 'assets/sprites/5.png');
    this.load.image('item-6', 'assets/sprites/6.png');
    // Original 2013 animation sheets (animated in-game via fx/anims.js).
    this.load.spritesheet('player', 'assets/sprites/player_sprite.png', { frameWidth: 50, frameHeight: 50 });
    this.load.spritesheet('creep-fourway', 'assets/sprites/4way-sprite.png', { frameWidth: 50, frameHeight: 50 });
    this.load.spritesheet('creep-cloud', 'assets/sprites/cloud-sprite.png', { frameWidth: 70, frameHeight: 70 });
    this.load.spritesheet('creep-blade', 'assets/sprites/blade-sprite.png', { frameWidth: 100, frameHeight: 100 });
    this.load.spritesheet('tower', 'assets/sprites/tower_sprite.png', { frameWidth: 160, frameHeight: 160 });
    this.load.spritesheet('tower-main', 'assets/sprites/tower_glavna_sprite.png', { frameWidth: 160, frameHeight: 160 });
    this.load.spritesheet('barracks', 'assets/sprites/barrack-sprite.png', { frameWidth: 244, frameHeight: 244 });
    this.load.image('barracks-main', 'assets/sprites/barrackGlavni.png');
    this.load.json('grid-quest', 'assets/maps/quest.grid.json');
  }

  create() {
    // Deep-link support (?mode=quest|rush): skips the menu on first load.
    // Useful for sharing a mode directly and for automated smoke tests.
    if (linkedMode === 'quest' || linkedMode === 'rush') {
      const mode = linkedMode;
      linkedMode = null;
      this.scene.start('game', { mode });
      return;
    }

    const cx = 640;
    // One x2 container (on hidpi) so the 1280x720-authored menu fills the
    // 2x backbuffer at full device sharpness.
    const ui = this.add.container(0, 0).setScale(UI_SCALE);

    const title = this.add
      .text(cx, 180, 'SEESAW', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '96px',
        color: '#f4f1ea',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(cx, 250, "Nordeus Hackathon 2013 remake  ·  shoot-'em-up + tower defense", {
        fontFamily: 'Inter, sans-serif',
        fontSize: '22px',
        color: '#1e6fb8',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    const quest = this.add
      .text(cx, 360, '▶  QUEST', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '48px',
        color: '#46c93a',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    quest.on('pointerdown', () => this.scene.start('game', { mode: 'quest' }));

    const rush = this.add
      .text(cx, 440, '▶  RUSH', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '48px',
        color: '#c9333b',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    rush.on('pointerdown', () => this.scene.start('game', { mode: 'rush' }));

    const controls = this.add
      .text(cx, 560, 'WASD / arrows — move    ·    mouse — aim    ·    hold click — shoot    ·    B — shop    ·    Esc — menu', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '18px',
        color: '#f4f1ea',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    const credit = this.add
      .text(
        cx,
        660,
        'Original 2013 team — code: Nenad Božidarević, Nikola Stojiljković, Dušan Zdravković · design: Nemanja Manjenčić',
        { fontFamily: 'Inter, sans-serif', fontSize: '15px', color: '#5a6b7d', resolution: UI_SCALE }
      )
      .setOrigin(0.5);

    ui.add([title, subtitle, quest, rush, controls, credit]);
  }
}
