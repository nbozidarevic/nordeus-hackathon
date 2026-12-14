import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, mainBarracksVulnerable, modeByKey, questWon, rushWon } from '../js/logic/modes.js';

describe('modes (ported from InGameScreen.cs)', () => {
  it('starts Quest at 129 HP with no free items and 4 guardians', () => {
    assert.equal(MODES.quest.playerHealth, 129);
    assert.deepEqual(MODES.quest.freeItems, []);
    assert.equal(MODES.quest.guardianTowers, 4);
  });

  it('starts Rush at 500 HP with Blaster, Boots, Goggles', () => {
    assert.equal(MODES.rush.playerHealth, 500);
    assert.deepEqual(MODES.rush.freeItems, ['blaster', 'boots', 'goggles']);
  });

  it('falls back to Quest for unknown mode keys', () => {
    assert.equal(modeByKey('nope').key, 'quest');
  });

  it('wins Quest when the main barracks falls', () => {
    assert.equal(questWon({ mainBarracksAlive: true }), false);
    assert.equal(questWon({ mainBarracksAlive: false }), true);
  });

  it('wins Rush only when barracks, creeps, and shots are all gone', () => {
    const clear = { barracksAlive: 0, creepsAlive: 0, projectilesAlive: 0 };
    assert.equal(rushWon(clear), true);
    assert.equal(rushWon({ ...clear, creepsAlive: 1 }), false);
    assert.equal(rushWon({ ...clear, projectilesAlive: 1 }), false);
    assert.equal(rushWon({ ...clear, barracksAlive: 1 }), false);
  });

  it('keeps the main barracks invulnerable while guardians stand', () => {
    assert.equal(mainBarracksVulnerable({ guardianTowersAlive: 4 }), false);
    assert.equal(mainBarracksVulnerable({ guardianTowersAlive: 1 }), false);
    assert.equal(mainBarracksVulnerable({ guardianTowersAlive: 0 }), true);
  });
});
