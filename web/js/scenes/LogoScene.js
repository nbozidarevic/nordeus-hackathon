// Logo splash, faithful to LogoScreen.cs: the SEE SAW eyeball centered on
// the menu blue, shown 3s before the menu. Click skips (a kindness — the
// original only had the timer).
import { UI_SCALE } from '../display.js';

const BLUE = 0x1c75bc; // the 1x1 blueBackground all original screens use

export class LogoScene extends Phaser.Scene {
  constructor() {
    super('logo');
  }

  create() {
    this.cameras.main.setBackgroundColor('#1c75bc');
    const ui = this.add.container(0, 0).setScale(UI_SCALE);

    // Fit-scale the 1281x961 art (720/961 = 0.749 -> 959x720), centered
    // with the original's -50 x offset.
    const scale = Math.min(1280 / 1281, 720 / 961);
    const art = this.add.image(640 - 50, 360, 'logo');
    art.setDisplaySize(1281 * scale, 961 * scale);
    ui.add(art);

    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      this.scene.start('menu');
    };
    this.time.delayedCall(3000, go);
    this.input.once('pointerdown', go);
  }
}
