// Gameplay scene. Placeholder shell — full mechanics land in the next stage.
export class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  create(data) {
    const mode = data?.mode === 'rush' ? 'rush' : 'quest';
    this.registry.set('mode', mode);

    this.add
      .text(640, 300, mode === 'rush' ? 'RUSH MODE' : 'QUEST MODE', {
        fontSize: '64px',
        color: '#f4f1ea',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(640, 380, 'Gameplay arrives in the next stage — Esc returns to the menu', {
        fontSize: '20px',
        color: '#1e6fb8',
      })
      .setOrigin(0.5);

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('boot'));
  }
}
