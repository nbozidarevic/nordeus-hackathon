// Win/lose screen on the original congrats.png / game-over.png art,
// centered on the menu blue like WinScreen.cs / GameOverScreen.cs, with a
// run-stats block underneath (a kindness — the original shows art only).
// Space/Esc/click return to the menu (Space like the original); R retries.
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

    this.cameras.main.setBackgroundColor('#1c75bc');
    // One x2 container (on hidpi) so the 1280x720-authored layout fills
    // the 2x backbuffer at full device sharpness.
    const ui = this.add.container(0, 0).setScale(UI_SCALE);

    // Fit-scale the art (both ~660x240, drawn 1:1 at 720p), centered.
    const key = won ? 'congrats' : 'game-over';
    const tex = this.textures.get(key);
    const tw = tex.source[0]?.width || 660;
    const th = tex.source[0]?.height || 240;
    const scale = Math.min(1, 1280 / tw, 720 / th);
    const art = this.add.image(cx, 150, key).setDisplaySize(tw * scale, th * scale);

    const modeLine = this.add
      .text(cx, 300, `${this.mode === 'rush' ? 'RUSH' : 'QUEST'} MODE`, {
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
      .text(cx, 420, lines, {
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
        .text(cx, 560, hint, {
          fontFamily: 'Inter, sans-serif',
          fontSize: '20px',
          color: '#0b0b0d',
          align: 'center',
          wordWrap: { width: 900 },
          resolution: UI_SCALE,
        })
        .setOrigin(0.5);
    }

    const retry = this.add
      .text(cx, 650, 'R — retry      ·      Space / Esc / click — menu', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '22px',
        color: '#f5b301',
        resolution: UI_SCALE,
      })
      .setOrigin(0.5);

    ui.add(hintText ? [art, modeLine, stats, hintText, retry] : [art, modeLine, stats, retry]);

    this.input.keyboard.on('keydown-R', () => this.retry());
    this.input.keyboard.on('keydown-SPACE', () => this.scene.start('menu'));
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('menu'));
    this.input.on('pointerdown', () => this.scene.start('menu'));
  }

  retry() {
    this.scene.start('game', { mode: this.mode });
  }
}
