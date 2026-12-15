// Shared per-run state: mode, guardian towers, kill/XP/money counters, and
// the last thing that hurt the player (for "every death teaches" hints).
// Plain class — no Phaser or DOM dependencies.

import { modeByKey } from './logic/modes.js';

// Player spawn positions as sprite positions (the eye at frame (25, 33),
// which the origin pins to the position). The original Player ctor sets
// top-left (1109, 3065) in quest and (2048-25, 2048-25) in rush.
export const PLAYER_STARTS = {
  quest: { x: 1134, y: 3098 },
  rush: { x: 2048, y: 2056 },
};

export class RunState {
  constructor(modeKey = 'quest') {
    this.mode = modeByKey(modeKey);
    this.guardianTowersAlive = this.mode.guardianTowers;
    this.kills = 0;
    this.expEarned = 0;
    this.moneyEarned = 0;
    this.lastDamageSource = null;
    this.startTime = Date.now();
  }

  onKill({ exp = 0, money = 0 } = {}) {
    this.kills += 1;
    this.expEarned += exp;
    this.moneyEarned += money;
  }

  onDamaged(source) {
    this.lastDamageSource = source;
  }

  onGuardianDown() {
    this.guardianTowersAlive = Math.max(0, this.guardianTowersAlive - 1);
  }

  runTimeSeconds() {
    return (Date.now() - this.startTime) / 1000;
  }
}
