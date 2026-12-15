import { BootScene } from './scenes/BootScene.js';
import { LogoScene } from './scenes/LogoScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { EndScene } from './scenes/EndScene.js';
import { GAME_HEIGHT, GAME_WIDTH } from './display.js';
import { preloadSong } from './audio/music.js';

// Song bytes start loading with the page (not the game) so the first
// gesture only pays for decode. Fire-and-forget: start() retries.
preloadSong().catch(() => {});

// Wait for the vendored display/body fonts so canvas text renders in them
// on the first paint. Falls back to system fonts if loading fails.
try {
  await Promise.all([
    document.fonts.load('96px "Archivo Black"'),
    document.fonts.load('400 22px Inter'),
    document.fonts.load('700 22px Inter'),
  ]);
} catch {
  // ignored — system fonts will do
}

// 1280x720 logical resolution (2x pixels on hidpi, see display.js),
// scale-fit to the window (matches the original).
// eslint-disable-next-line no-undef
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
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
  scene: [BootScene, LogoScene, MenuScene, GameScene, EndScene],
});

// Probe hook for automated verification (?debug=1 exposes the instance).
if (new URLSearchParams(window.location.search).has('debug')) {
  window.__seesaw = game;
}

export default game;
