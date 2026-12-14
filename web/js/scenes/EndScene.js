// Win/lose screen. Receives { result: 'win' | 'lose', stats, mode } via
// scene.start data. R/Space retries the same mode, Esc returns to the menu.
export class EndScene extends Phaser.Scene {
  constructor() {
    super('end');
  }

  init(data) {
    this.result = data?.result === 'win' ? 'win' : 'lose';
    this.stats = data?.stats ?? {};
    this.mode = data?.mode === 'rush' ? 'rush' : 'quest';
  }

  formatTime(ms) {
    const total = Math.max(0, Math.floor((ms ?? 0) / 1000));
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  create() {
    const cx = 640;
    const won = this.result === 'win';
    const { level = 1, kills = 0, gold = 0, timeMs = 0 } = this.stats;

    this.cameras.main.setBackgroundColor(won ? '#0e2a1a' : '#12283f');

    this.add
      .text(cx, 190, won ? 'VICTORY!' : 'GAME OVER', {
        fontSize: '96px',
        color: won ? '#46c93a' : '#c9333b',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 270, `${this.mode === 'rush' ? 'RUSH' : 'QUEST'} MODE`, {
        fontSize: '24px',
        color: '#f4f1ea',
      })
      .setOrigin(0.5);

    const lines = [
      `Time survived   ${this.formatTime(timeMs)}`,
      `Level reached   ${level}`,
      `Kills           ${kills}`,
      `Gold earned     ◎ ${gold}`,
    ];
    this.add
      .text(cx, 400, lines, {
        fontSize: '28px',
        color: '#f4f1ea',
        lineSpacing: 10,
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 590, 'R / Space — retry      ·      Esc — menu', {
        fontSize: '22px',
        color: '#f5b301',
      })
      .setOrigin(0.5);

    this.input.keyboard.on('keydown-R', () => this.retry());
    this.input.keyboard.on('keydown-SPACE', () => this.retry());
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('boot'));
  }

  retry() {
    this.scene.start('game', { mode: this.mode });
  }
}
