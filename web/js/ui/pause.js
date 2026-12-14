// Pause menu overlay. Phaser is a global, never imported.
// All text uses Inter/Archivo. Camera-pinned, depth 3000 (above the
// shop panel at 2000 and the HUD at 1000).
//
// Keys (documented for the integrator + players):
//   Esc or P — toggle pause (resume when open)
//   Q        — quit to menu (only while paused)
//   M        — toggle mute (only while paused; also clickable text)
// Buttons are clickable too: RESUME, QUIT TO MENU, and the mute line.
//
// Behavior: opening pauses physics; scene updates stop because the
// integrator gates GameScene.update on `pause.isOpen` exactly like the
// shop (`if (this.over || this.shop.isOpen || this.pause.isOpen) return`).
//
// Wiring (integrator):
//   this.pause = new PauseMenu({
//     scene: this,
//     onResume: () => {},
//     onQuit: () => this.scene.start('boot'),
//     getMuted: () => this.sound.mute,
//     toggleMute: () => { this.sound.mute = !this.sound.mute; },
//   });
//   // Replace GameScene's keydown-ESC handler (-> 'boot') with the menu:
//   // it must NOT quit-to-boot directly anymore, or Esc can never resume.
//   // On tab blur: this.pause.open() (web-native pillar).
//
// If the shop is open when pause opens, the shop is closed first so the
// two overlays never stack (pass closeShop, or the integrator handles it).
const DEPTH = 3000;

function makeButton(scene, x, y, label, onClick) {
  const btn = scene.add
    .text(x, y, label, {
      fontFamily: '"Archivo Black", sans-serif',
      fontSize: '30px',
      color: '#f4f1ea',
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(DEPTH + 1);
  btn.setInteractive({ useHandCursor: true });
  btn.on('pointerover', () => btn.setColor('#f5b301'));
  btn.on('pointerout', () => btn.setColor('#f4f1ea'));
  btn.on('pointerdown', onClick);
  return btn;
}

export class PauseMenu {
  constructor({ scene, onResume, onQuit, getMuted, toggleMute, closeShop }) {
    this.scene = scene;
    this.onResume = onResume ?? (() => {});
    this.onQuit = onQuit ?? (() => {});
    this.getMuted = getMuted ?? (() => false);
    this.toggleMute = toggleMute ?? (() => {});
    this.closeShop = closeShop ?? null;
    this.open = false;
    this.container = null;
    this.muteText = null;

    scene.input.keyboard.on('keydown-ESC', () => this.toggle());
    scene.input.keyboard.on('keydown-P', () => this.toggle());
    scene.input.keyboard.on('keydown-Q', () => {
      if (this.open) this.quit();
    });
    scene.input.keyboard.on('keydown-M', () => {
      if (this.open) this.flipMute();
    });
  }

  get isOpen() {
    return this.open;
  }

  toggle(force) {
    const next = force ?? !this.open;
    if (next === this.open) return;
    if (next) this.show();
    else this.hide();
  }

  openMenu() {
    this.toggle(true);
  }

  close() {
    this.toggle(false);
  }

  show() {
    this.open = true;
    if (this.closeShop) this.closeShop();
    this.scene.physics.pause();
    this.render();
  }

  hide() {
    this.open = false;
    this.scene.physics.resume();
    this.container?.destroy(true);
    this.container = null;
    this.muteText = null;
    this.onResume();
  }

  quit() {
    // Resume physics so the next scene never inherits a paused world.
    this.open = false;
    this.scene.physics.resume();
    this.container?.destroy(true);
    this.container = null;
    this.muteText = null;
    this.onQuit();
  }

  flipMute() {
    this.toggleMute();
    this.refreshMute();
  }

  refreshMute() {
    if (this.muteText) {
      this.muteText.setText(this.getMuted() ? 'Sound: OFF  (M)' : 'Sound: ON  (M)');
    }
  }

  render() {
    const s = this.scene;
    this.container = s.add.container(0, 0).setDepth(DEPTH).setScrollFactor(0);

    const dim = s.add.rectangle(640, 360, 1280, 720, 0x0b0b0d, 0.78);
    const panel = s.add.rectangle(640, 360, 480, 380, 0x0b0b0d, 0.95);
    panel.setStrokeStyle(3, 0xf5b301);
    const title = s.add
      .text(640, 230, 'PAUSED', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '52px',
        color: '#f5b301',
      })
      .setOrigin(0.5);

    const resume = makeButton(s, 640, 330, 'RESUME  (Esc)', () => this.close());
    const quit = makeButton(s, 640, 395, 'QUIT TO MENU  (Q)', () => this.quit());

    this.muteText = s.add
      .text(640, 470, '', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '22px',
        color: '#f4f1ea',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 1);
    this.muteText.setInteractive({ useHandCursor: true });
    this.muteText.on('pointerover', () => this.muteText.setColor('#f5b301'));
    this.muteText.on('pointerout', () => this.muteText.setColor('#f4f1ea'));
    this.muteText.on('pointerdown', () => this.flipMute());
    this.refreshMute();

    this.container.add([dim, panel, title, resume, quit, this.muteText]);
    this.container.setScrollFactor(0);
    for (const child of this.container.list) child.setScrollFactor?.(0);
  }

  destroy() {
    this.container?.destroy(true);
    this.container = null;
  }
}
