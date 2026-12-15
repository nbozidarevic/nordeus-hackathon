// Title screen. The original hid Quest/Rush behind left- vs right-click on
// the menu image; here both modes are explicit buttons. Also preloads the
// shared map + bullet art so the game scene never waits on it.

// A ?mode= deep link auto-starts that mode exactly once per page load, so
// quitting back to the menu afterwards shows the menu instead of looping.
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
    this.load.image('bullet-tower', 'assets/sprites/tower-bullet.png');
    this.load.image('bullet-enemy', 'assets/sprites/triangle-bullet.png');
    this.load.image('bullet-cloud', 'assets/sprites/cloud-bullet.png');
    // Original 2012 animation sheets (animated in-game via fx/anims.js).
    this.load.spritesheet('player', 'assets/sprites/player_sprite.png', { frameWidth: 50, frameHeight: 50 });
    this.load.spritesheet('creep-fourway', 'assets/sprites/4way-sprite.png', { frameWidth: 50, frameHeight: 50 });
    this.load.spritesheet('creep-cloud', 'assets/sprites/cloud-sprite.png', { frameWidth: 70, frameHeight: 70 });
    this.load.spritesheet('creep-blade', 'assets/sprites/blade-sprite.png', { frameWidth: 100, frameHeight: 100 });
    this.load.spritesheet('tower', 'assets/sprites/tower_sprite.png', { frameWidth: 160, frameHeight: 160 });
    this.load.spritesheet('tower-main', 'assets/sprites/tower_glavna_sprite.png', { frameWidth: 160, frameHeight: 160 });
    this.load.spritesheet('barracks', 'assets/sprites/barrack-sprite.png', { frameWidth: 244, frameHeight: 244 });
    this.load.image('barracks-main', 'assets/sprites/barrackGlavni.png');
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

    this.add
      .text(cx, 180, 'SEESAW', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '96px',
        color: '#f4f1ea',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 250, "Nordeus Hackathon 2012 remake  ·  shoot-'em-up + tower defense", {
        fontFamily: 'Inter, sans-serif',
        fontSize: '22px',
        color: '#1e6fb8',
      })
      .setOrigin(0.5);

    const quest = this.add
      .text(cx, 360, '▶  QUEST', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '48px',
        color: '#46c93a',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    quest.on('pointerdown', () => this.scene.start('game', { mode: 'quest' }));

    const rush = this.add
      .text(cx, 440, '▶  RUSH', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '48px',
        color: '#c9333b',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    rush.on('pointerdown', () => this.scene.start('game', { mode: 'rush' }));

    this.add
      .text(cx, 560, 'WASD / arrows — move    ·    mouse — aim    ·    hold click — shoot    ·    B — shop    ·    Esc — menu', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '18px',
        color: '#f4f1ea',
      })
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        660,
        'Original 2012 team: Nenad Božidarević · Nikola Stojiljković · Dušan Zdravković (code) · Nemanja Manjenčić (design)',
        { fontFamily: 'Inter, sans-serif', fontSize: '15px', color: '#5a6b7d' }
      )
      .setOrigin(0.5);
  }
}
