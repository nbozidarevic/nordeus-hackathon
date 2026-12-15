import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, bonusOf, buyItem, itemByKey } from '../js/logic/shop.js';

describe('shop (ported from Shop.cs / Player.BuyItem)', () => {
  it('catalogues 6 items in slot order with original prices', () => {
    assert.deepEqual(
      ITEMS.map((i) => [i.key, i.price]),
      [
        ['potion', 70],
        ['blaster', 1300],
        ['boots', 1800],
        ['necklace', 3000],
        ['goggles', 1500],
        ['booster', 2200],
      ]
    );
  });

  it('keeps original stat effects', () => {
    assert.equal(itemByKey('blaster').dmgIncrement, 11);
    assert.equal(itemByKey('boots').speedIncrement, 2);
    assert.equal(itemByKey('necklace').expAmplify, 0.2);
    assert.equal(itemByKey('goggles').range, 200);
    assert.equal(itemByKey('booster').fireSpeedAmplify, 2.0);
    assert.equal(itemByKey('potion').hpRegeneration, 10);
  });

  it('buys when affordable and deducts money', () => {
    const r = buyItem({ item: itemByKey('blaster'), money: 1500, health: 100, maxHealth: 129, owned: [] });
    assert.equal(r.ok, true);
    assert.equal(r.money, 200);
    assert.deepEqual(r.owned, ['blaster']);
  });

  it('rejects duplicates of permanent items', () => {
    const r = buyItem({ item: itemByKey('blaster'), money: 5000, health: 100, maxHealth: 129, owned: ['blaster'] });
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'already-owned');
    assert.equal(r.money, 5000);
  });

  it('rejects purchases without enough money', () => {
    const r = buyItem({ item: itemByKey('booster'), money: 100, health: 100, maxHealth: 129, owned: [] });
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'not-enough-money');
  });

  it('treats the potion as a consumable heal, clamped at max', () => {
    const hurt = buyItem({ item: itemByKey('potion'), money: 100, health: 50, maxHealth: 129, owned: [] });
    assert.equal(hurt.ok, true);
    assert.equal(hurt.health, 60);
    assert.deepEqual(hurt.owned, []);

    const full = buyItem({ item: itemByKey('potion'), money: 100, health: 125, maxHealth: 129, owned: [] });
    assert.equal(full.health, 129);
  });

  it('refuses the potion at full HP instead of wasting gold', () => {
    const r = buyItem({ item: itemByKey('potion'), money: 500, health: 129, maxHealth: 129, owned: [] });
    assert.equal(r.ok, false);
    assert.equal(r.reason, 'already-full');
    assert.equal(r.money, 500);
  });

  it('sums owned stat bonuses', () => {
    assert.equal(bonusOf(['blaster', 'goggles'], 'dmgIncrement'), 11);
    assert.equal(bonusOf(['blaster', 'goggles'], 'range'), 200);
    assert.equal(bonusOf([], 'range'), 0);
  });
});
