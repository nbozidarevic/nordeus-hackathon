// Win/lose screen. Receives { result: 'win' | 'lose', stats, mode } via
// scene.start data. R/Space retries the same mode, Esc returns to the menu.
// Losses show a cause-named hint so every death teaches something.
import { hintFor } from '../logic/hints.js';
import { UI_SCALE } from '../display.js';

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
    // One x2 container (on hidpi) so the 1280x720-authored layout fills
    // the 2x backbuffer at full device sharpness.
    const ui = this.add.container(0, 0).setScale(UI_SCALE);

    const title = this.add
      .text(cx, 190, won ? 'VICTORY!' : 'GAME OVER', {
        fontFamily: '"Archivo Black", sans-serif',
        fontSize: '96px',
        color: won ? '#46c93a' : '#c9333b',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    const modeLine = this.add
      .text(cx, 270, `${this.mode === 'rush' ? 'RUSH' : 'QUEST'} MODE`, {
        fontFamily: 'Inter, sans-serif',
        fontSize: '24px',
        color: '#f4f1ea',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    const lines = [
      `Time survived   ${this.formatTime(timeMs)}`,
      `Level reached   ${level}`,
      `Kills           ${kills}`,
      `Gold earned     ◎ ${gold}`,
    ];
    const stats = this.add
      .text(cx, 400, lines, {
        fontFamily: 'Inter, sans-serif',
        fontSize: '28px',
        color: '#f4f1ea',
        lineSpacing: 10,
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    let hintText = null;
    if (!won) {
      const hint = hintFor({
        lastDamageSource: this.stats.lastDamageSource ?? null,
        money: this.stats.money ?? 0,
        level,
        guardiansAlive: this.stats.guardiansAlive ?? 0,
        mode: this.mode,
      });
      hintText = this.add
        .text(cx, 540, hint, {
          fontFamily: 'Inter, sans-serif',
          fontSize: '20px',
          color: '#46c93a',
          align: 'center',
          wordWrap: { width: 900 },
          resolution: UI_SCALE,
        })
        .setOrigin(0.5);
    }

    const retry = this.add
      .text(cx, 620, 'R / Space — retry      ·      Esc — menu', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '22px',
        color: '#f5b301',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    ui.add(hintText ? [title, modeLine, stats, hintText, retry] : [title, modeLine, stats, retry]);

    this.input.keyboard.on('keydown-R', () => this.retry());
    this.input.keyboard.on('keydown-SPACE', () => this.retry());
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('boot'));
  }

  retry() {
    this.scene.start('game', { mode: this.mode });
  }
}
