// Preloader + router. Loads all shared art (maps, bullets, sheets, UI art)
// once, then routes: a ?mode= deep link auto-starts that mode exactly once
// per page load, otherwise the logo splash leads into the menu.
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
    this.load.image('info-bar', 'assets/sprites/info-bar.png');
    this.load.image('shop-art', 'assets/sprites/shop.png');
    this.load.image('main-menu', 'assets/sprites/main-menu.png');
    this.load.image('logo', 'assets/sprites/logo.png');
    this.load.image('congrats', 'assets/sprites/congrats.png');
    this.load.image('game-over', 'assets/sprites/game-over.png');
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
    // Deep-link support (?mode=quest|rush): skips logo + menu on first load.
    // Useful for sharing a mode directly and for automated smoke tests.
    if (linkedMode === 'quest' || linkedMode === 'rush') {
      const mode = linkedMode;
      linkedMode = null;
      this.scene.start('game', { mode });
      return;
    }
    this.scene.start('logo');
  }
}
