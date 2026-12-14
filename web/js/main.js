import { BootScene } from './scenes/BootScene.js';
import { GameScene } from './scenes/GameScene.js';

// 1280x720 logical resolution, scale-fit to the window (matches the original).
// eslint-disable-next-line no-undef
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#0b0b0d',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  fps: { target: 60 },
  scene: [BootScene, GameScene],
});

export default game;
