import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CREEP_HEALTH, creepHealthAt } from '../js/entities/creeps.js';

describe('creeps (ported from Creep.cs)', () => {
  it('spawns at 100 HP, +10 per minute of run time', () => {
    assert.equal(CREEP_HEALTH, 100);
    assert.equal(creepHealthAt(0), 100);
    assert.equal(creepHealthAt(59), 100);
    assert.equal(creepHealthAt(60), 110);
    assert.equal(creepHealthAt(300), 150);
    assert.equal(creepHealthAt(-5), 100);
  });
});
