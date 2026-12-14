// Title screen. The original hid Quest/Rush behind left- vs right-click on
// the menu image; here both modes are explicit buttons.
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    const cx = 640;

    this.add
      .text(cx, 180, 'SEESAW', { fontSize: '96px', color: '#f4f1ea', fontStyle: 'bold' })
      .setOrigin(0.5);

    this.add
      .text(cx, 250, "Nordeus Hackathon 2012 remake  ·  shoot-'em-up + tower defense", {
        fontSize: '22px',
        color: '#1e6fb8',
      })
      .setOrigin(0.5);

    const quest = this.add
      .text(cx, 360, '▶  QUEST', { fontSize: '48px', color: '#46c93a' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    quest.on('pointerdown', () => this.scene.start('game', { mode: 'quest' }));

    const rush = this.add
      .text(cx, 440, '▶  RUSH', { fontSize: '48px', color: '#c9333b' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    rush.on('pointerdown', () => this.scene.start('game', { mode: 'rush' }));

    this.add
      .text(cx, 560, 'WASD / arrows — move    ·    mouse — aim    ·    hold click — shoot    ·    B — shop    ·    Esc — menu', {
        fontSize: '18px',
        color: '#f4f1ea',
      })
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        660,
        'Original 2012 team: Nenad Božidarević · Nikola Stojiljković · Dušan Zdravković (code) · Nemanja Manjenčić (design)',
        { fontSize: '15px', color: '#5a6b7d' }
      )
      .setOrigin(0.5);
  }
}
