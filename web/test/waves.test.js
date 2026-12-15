import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BARRACK_HP_QUEST,
  CREEP_TYPES,
  GUARDIAN_HP,
  MAIN_BARRACK_HP,
  MAX_CREEPS,
  QUEST_BARRACKS,
  QUEST_TOWERS,
  RUSH_BARRACKS,
  SPAWN_INTERVAL_S,
  SPAWN_PER_WAVE,
  SPAWN_RADIUS,
  TOWER_FIRE_INTERVAL_S,
  TOWER_HP,
  TOWER_RANGE_PX,
  creepTypeFor,
  layoutFor,
  pathGroupFor,
  shouldSpawn,
  slotBudget,
  spawnableCount,
  waveComposition,
  waveSizeAt,
} from '../js/logic/waves.js';

describe('waves (ported from Barrack.cs / Tower.cs / InGameScreen)', () => {
  it('spawns 7 creeps per 15s per barrack within radius 100', () => {
    assert.equal(SPAWN_PER_WAVE, 7);
    assert.equal(SPAWN_INTERVAL_S, 15.0);
    assert.equal(SPAWN_RADIUS, 100);
  });

  it('grows waves from 7 to 10 over six minutes', () => {
    assert.equal(waveSizeAt(0), 7);
    assert.equal(waveSizeAt(119), 7);
    assert.equal(waveSizeAt(120), 8);
    assert.equal(waveSizeAt(359), 9);
    assert.equal(waveSizeAt(360), 10);
    assert.equal(waveSizeAt(3600), 10);
    assert.equal(waveSizeAt(-5), 7);
  });

  it('splits free cap slots fairly across firing barracks', () => {
    assert.equal(slotBudget(100, 8), 13); // early game: nobody constrained
    assert.equal(slotBudget(7, 8), 1); // 7 free over 8 waves: 1 each
    assert.equal(slotBudget(1, 8), 1);
    assert.equal(slotBudget(0, 8), 0);
    assert.equal(slotBudget(-5, 8), 0);
    assert.equal(slotBudget(10, 0), 0);
  });

  it('caps the global creep count at 100', () => {
    assert.equal(MAX_CREEPS, 100);
    assert.equal(shouldSpawn(99), true);
    assert.equal(shouldSpawn(100), false);
    assert.equal(shouldSpawn(150), false);
    assert.equal(spawnableCount(99), 1);
    assert.equal(spawnableCount(95), 5);
    assert.equal(spawnableCount(100), 0);
    assert.equal(spawnableCount(0), 7);
  });

  it('round-robins FourWay/Cloud/Blade spawn order', () => {
    assert.deepEqual(CREEP_TYPES, ['fourway', 'cloud', 'blade']);
    assert.equal(creepTypeFor(0), 'fourway');
    assert.equal(creepTypeFor(1), 'cloud');
    assert.equal(creepTypeFor(2), 'blade');
    assert.equal(creepTypeFor(3), 'fourway');
    assert.deepEqual(waveComposition(), [
      'fourway',
      'cloud',
      'blade',
      'fourway',
      'cloud',
      'blade',
      'fourway',
    ]);
  });

  it('uses the original tower tuning (range 300, 0.15s cadence)', () => {
    assert.equal(TOWER_RANGE_PX, 300);
    assert.equal(TOWER_FIRE_INTERVAL_S, 0.15);
    assert.equal(TOWER_HP, 500);
    assert.equal(GUARDIAN_HP, 1500);
  });

  it('uses the original barracks HP table', () => {
    assert.equal(BARRACK_HP_QUEST, 500);
    assert.equal(MAIN_BARRACK_HP, 5000);
    assert.deepEqual(
      RUSH_BARRACKS.map((b) => b.hp),
      [2000, 1000, 2000, 1000, 1000, 2000, 1000, 2000]
    );
  });

  it('lays out 6 quest towers with 4 guardians', () => {
    assert.equal(QUEST_TOWERS.length, 6);
    const guardians = QUEST_TOWERS.filter((t) => t.guardian);
    assert.equal(guardians.length, 4);
    assert.ok(guardians.every((t) => t.hp === 1500));
    assert.deepEqual(
      QUEST_TOWERS.map((t) => [t.x, t.y]),
      [
        [1969, 2990],
        [3345, 3897],
        [3220, 275],
        [3380, 435],
        [3220, 595],
        [3060, 435],
      ]
    );
  });

  it('lays out 5 quest barracks with the main one last', () => {
    assert.equal(QUEST_BARRACKS.length, 5);
    assert.deepEqual(
      QUEST_BARRACKS.map((b) => [b.x, b.y, b.hp, b.main]),
      [
        [1, 1, 500, false],
        [45, 3800, 500, false],
        [1673, 2265, 500, false],
        [3257, 1813, 500, false],
        [3140, 355, 5000, true],
      ]
    );
  });

  it('lays out 8 rush barracks at the original positions', () => {
    assert.equal(RUSH_BARRACKS.length, 8);
    assert.deepEqual(
      RUSH_BARRACKS.map((b) => [b.x, b.y]),
      [
        [50, 50],
        [1900, 50],
        [3800, 50],
        [50, 1900],
        [3800, 1900],
        [50, 3800],
        [1900, 3800],
        [3800, 3800],
      ]
    );
    assert.ok(RUSH_BARRACKS.every((b) => b.main === false));
  });

  it('returns fresh per-mode layouts, defaulting to quest', () => {
    const quest = layoutFor('quest');
    assert.equal(quest.towers.length, 6);
    assert.equal(quest.barracks.length, 5);

    const rush = layoutFor('rush');
    assert.deepEqual(rush.towers, []);
    assert.equal(rush.barracks.length, 8);

    assert.equal(layoutFor('nope').barracks.length, 5);
    assert.notEqual(layoutFor('quest').towers, QUEST_TOWERS);
    assert.notEqual(layoutFor('quest').towers[0], QUEST_TOWERS[0]);
  });

  it('maps quest barracks to paths1..paths5 by index', () => {
    assert.deepEqual(pathGroupFor('quest', 0), { start: 0, count: 2 });
    assert.deepEqual(pathGroupFor('quest', 1), { start: 2, count: 4 });
    assert.deepEqual(pathGroupFor('quest', 2), { start: 6, count: 4 });
    assert.deepEqual(pathGroupFor('quest', 3), { start: 10, count: 3 });
    assert.deepEqual(pathGroupFor('quest', 4), { start: 13, count: 2 });
  });

  it('puts all rush barracks on paths1', () => {
    for (let i = 0; i < 8; i++) {
      assert.deepEqual(pathGroupFor('rush', i), { start: 0, count: 2 });
    }
  });
});
