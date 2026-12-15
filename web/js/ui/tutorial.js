// First-run onboarding prompt queue ("playable in 30 seconds" pillar).
// Phaser is a global, never imported. All text uses Inter/Archivo.
//
// Steps, shown one at a time bottom-center above the XP bar:
//   1. 'Move with WASD'            — advances after >100px displacement
//   2. 'Aim with mouse, hold CLICK to shoot' — advances on first kill
//   3. 'B opens the shop — items make you stronger' — advances once the
//      shop has opened
//   4. Objective banner, shown 4s, then the tutorial finishes.
//
// Wiring (integrator):
//   this.tutorial = new Tutorial({ scene: this });
//   // in update(): this.tutorial.update(time);
//   // movement is auto-tracked from scene.player {x,y} when present;
//   // otherwise call this.tutorial.notifyMoved(player.x, player.y);
//   // kills:  runState.onKill is the natural hook -> tutorial.notifyKill()
//   // shop:   ShopPanel onToggle(open) -> if (open) tutorial.notifyShopOpened()
//   // level:  player.levelUp -> tutorial.notifyLevelUp() (toast, non-blocking)
//
// Skip: press T or click the prompt to skip the current step. Finishing
// (or skipping through) all steps persists 'seesaw-tutorial-seen' in
// localStorage, so returning players never see the prompts again.
// Esc is NOT a skip key — Esc opens the pause menu.
import { UI_SCALE, uiRootPos } from '../display.js';

export const TUTORIAL_SEEN_KEY = 'seesaw-tutorial-seen';
const MOVE_THRESHOLD_PX = 100;
const BANNER_MS = 4000;
const DEPTH = 1500;

const STEP_TEXTS = [
  'Move with WASD',
  'Aim with mouse, hold CLICK to shoot',
  'B opens the shop — items make you stronger',
];

// Touch variants (the sticks replace keys/mouse; the SHOP button replaces B).
const STEP_TEXTS_TOUCH = [
  'Drag the LEFT stick to move',
  'Drag the RIGHT stick to aim + fire',
  'Tap ◎ SHOP up top — items make you stronger',
];

function hasSeen() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(TUTORIAL_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage?.setItem(TUTORIAL_SEEN_KEY, '1');
  } catch {
    // Private browsing etc. — tutorial just replays next run.
  }
}

export class Tutorial {
  constructor({ scene }) {
    this.scene = scene;
    this.steps = scene.sys.game.device.input.touch ? STEP_TEXTS_TOUCH : STEP_TEXTS;
    this.stepIndex = 0;
    this.done = hasSeen();
    this.startX = null;
    this.startY = null;
    this.bannerStart = 0;
    this.toastUntil = 0;

    const at = uiRootPos(scene);
    this.container = scene.add.container(at.x, at.y).setDepth(DEPTH).setScrollFactor(1);
    const pin = (obj) => {
      this.container.add(obj);
      return obj.setScrollFactor(1).setDepth(DEPTH);
    };

    this.pill = pin(scene.add.rectangle(640, 606, 560, 44, 0x0b0b0d, 0.85));
    this.pill.setStrokeStyle(2, 0xf5b301);
    this.prompt = pin(
      scene.add
        .text(640, 606, '', {
          fontFamily: 'Inter, sans-serif',
          fontSize: '22px',
          color: '#f4f1ea',
          fontStyle: 'bold',
          resolution: UI_SCALE,
        })
        .setOrigin(0.5)
    );
    this.skipHint = pin(
      scene.add
        .text(640, 632, 'T or click to skip', {
          fontFamily: 'Inter, sans-serif',
          fontSize: '14px',
          color: '#5a6b7d',
          resolution: UI_SCALE,
        })
        .setOrigin(0.5, 0)
    );
    this.toast = pin(
      scene.add
        .text(640, 560, '', {
          fontFamily: 'Inter, sans-serif',
          fontSize: '20px',
          color: '#46c93a',
          fontStyle: 'bold',
          resolution: UI_SCALE,
        })
        .setOrigin(0.5)
    );
    this.toast.setVisible(false);

    this.prompt.setInteractive({ useHandCursor: true });
    this.prompt.on('pointerdown', () => this.skip());
    this.pill.setInteractive({ useHandCursor: true });
    this.pill.on('pointerdown', () => this.skip());
    scene.input.keyboard.on('keydown-T', () => this.skip());

    if (this.done) this.hideAll();
    else this.showStep();
  }

  get isDone() {
    return this.done;
  }

  objectiveText() {
    return this.scene.modeKey === 'rush'
      ? 'RUSH: destroy every barracks — survive the swarm!'
      : 'QUEST: topple the 4 guardian towers, then the main barracks!';
  }

  showStep() {
    if (this.done) return;
    if (this.stepIndex < this.steps.length) {
      this.prompt.setText(this.steps[this.stepIndex]);
    } else {
      // Step 4: objective banner.
      this.prompt.setText(this.objectiveText());
      this.bannerStart = this.scene.time?.now ?? 0;
    }
    this.setVisible(true);
  }

  setVisible(v) {
    this.pill.setVisible(v);
    this.prompt.setVisible(v);
    this.skipHint.setVisible(v);
  }

  hideAll() {
    this.setVisible(false);
    this.toast.setVisible(false);
  }

  advance() {
    if (this.done) return;
    this.stepIndex += 1;
    if (this.stepIndex > this.steps.length) {
      this.finish();
    } else {
      this.showStep();
    }
  }

  // T key or click: skip the current step (never rewinds).
  skip() {
    this.advance();
  }

  finish() {
    this.done = true;
    this.hideAll();
    markSeen();
  }

  // Movement hook: displacement from the first reported position.
  // The integrator may call this every frame, or rely on the automatic
  // scene.player tracking in update().
  notifyMoved(x, y) {
    if (this.done || this.stepIndex !== 0) return;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    if (this.startX === null) {
      this.startX = x;
      this.startY = y;
      return;
    }
    if (Math.hypot(x - this.startX, y - this.startY) > MOVE_THRESHOLD_PX) this.advance();
  }

  notifyKill() {
    if (this.done || this.stepIndex !== 1) return;
    this.advance();
  }

  notifyShopOpened() {
    if (this.done || this.stepIndex !== 2) return;
    this.advance();
  }

  // Non-blocking level-up toast; never advances the queue.
  notifyLevelUp() {
    if (this.done) return;
    this.toast.setText('Level up! +HP, +damage');
    this.toast.setVisible(true);
    this.toastUntil = (this.scene.time?.now ?? 0) + 2500;
  }

  update(time) {
    if (this.done) return;
    // Yield to overlays: the shop/pause panels cover this area.
    if (this.scene.shop?.isOpen || this.scene.pause?.isOpen) {
      this.setVisible(false);
      return;
    }
    this.setVisible(true);
    const now = typeof time === 'number' ? time : this.scene.time?.now ?? 0;

    // Auto-track movement from the player when the integrator doesn't
    // call notifyMoved with coordinates (GameScene exposes player.x/y).
    if (this.stepIndex === 0) {
      const p = this.scene.player;
      if (p && typeof p.x === 'number' && typeof p.y === 'number') this.notifyMoved(p.x, p.y);
    }

    // Objective banner shows for 4s, then the tutorial completes.
    if (this.stepIndex === this.steps.length && now - this.bannerStart >= BANNER_MS) {
      this.finish();
      return;
    }

    if (this.toast.visible && now >= this.toastUntil) this.toast.setVisible(false);
  }

  destroy() {
    this.scene.input.keyboard.off('keydown-T', () => this.skip());
    this.container?.destroy(true);
    this.container = null;
  }
}
