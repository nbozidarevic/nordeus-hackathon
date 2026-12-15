// Title screen on the original main-menu.png art: menu blue fullscreen,
// the 763x878 art fit-scaled (720/878 = 0.82 -> 626x720) and centered.
// LEFT click starts Quest, RIGHT click starts Rush, exactly like the
// original — the art's mouse (left button QUEST, right button RUSH)
// depicts the binding.
import { UI_SCALE } from '../display.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create() {
    this.cameras.main.setBackgroundColor('#1c75bc');
    const ui = this.add.container(0, 0).setScale(UI_SCALE);

    const scale = Math.min(1280 / 763, 720 / 878);
    const w = 763 * scale;
    const art = this.add.image(640, 0, 'main-menu').setOrigin(0.5, 0);
    art.setDisplaySize(w, 878 * scale);
    ui.add(art);

    const hint = this.add
      .text(640, 560, 'LEFT click — QUEST      ·      RIGHT click — RUSH', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '20px',
        color: '#f4f1ea',
        fontStyle: 'bold',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);
    const controls = this.add
      .text(640, 610, 'WASD / arrows — move    ·    mouse — aim    ·    hold click — shoot    ·    B — shop    ·    Esc — menu', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '16px',
        color: '#f4f1ea',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);
    const credit = this.add
      .text(
        640,
        660,
        'Original 2013 team — code: Nenad Božidarević, Nikola Stojiljković, Dušan Zdravković · design: Nemanja Manjenčić',
        { fontFamily: 'Inter, sans-serif', fontSize: '14px', color: '#8fa8bf', resolution: UI_SCALE }
      )
      .setOrigin(0.5);
    ui.add([hint, controls, credit]);

    this.input.mouse?.disableContextMenu();
    const isTouch = this.sys.game.device.input.touch;
    if (isTouch) hint.setText('tap LEFT half — QUEST      ·      tap RIGHT half — RUSH');
    this.input.on('pointerdown', (pointer) => {
      // Touch has no right button, so taps pick by half; mouse keeps the
      // original left/right-button binding.
      const rush = pointer.wasTouch
        ? pointer.x >= this.cameras.main.width / 2
        : pointer.rightButtonDown() || pointer.middleButtonDown?.();
      this.scene.start('game', { mode: rush ? 'rush' : 'quest' });
    });
  }
}
