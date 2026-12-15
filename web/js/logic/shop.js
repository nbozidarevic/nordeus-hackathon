// Shop catalogue and purchase rules ported from Shop.cs / Item.cs / Player.cs.
// Pure data + functions — no Phaser or DOM dependencies, covered by test/.

// Order matches the original shop slots 1-6.
export const ITEMS = [
  { key: 'potion', name: 'Health Potion', price: 70, hpRegeneration: 10, dmgIncrement: 0, speedIncrement: 0, range: 0, fireSpeedAmplify: 0, expAmplify: 0, consumable: true },
  { key: 'blaster', name: 'Blaster', price: 1300, hpRegeneration: 0, dmgIncrement: 11, speedIncrement: 0, range: 0, fireSpeedAmplify: 0, expAmplify: 0, consumable: false },
  { key: 'boots', name: 'Boots', price: 1800, hpRegeneration: 0, dmgIncrement: 0, speedIncrement: 2, range: 0, fireSpeedAmplify: 0, expAmplify: 0, consumable: false },
  { key: 'necklace', name: 'Necklace of Wisdom', price: 3000, hpRegeneration: 0, dmgIncrement: 0, speedIncrement: 0, range: 0, fireSpeedAmplify: 0, expAmplify: 0.2, consumable: false },
  { key: 'goggles', name: 'Goggles', price: 1500, hpRegeneration: 0, dmgIncrement: 0, speedIncrement: 0, range: 200, fireSpeedAmplify: 0, expAmplify: 0, consumable: false },
  { key: 'booster', name: 'Booster', price: 2200, hpRegeneration: 0, dmgIncrement: 0, speedIncrement: 0, range: 0, fireSpeedAmplify: 2.0, expAmplify: 0, consumable: false },
];

export function itemByKey(key) {
  return ITEMS.find((i) => i.key === key);
}

// Purchase rules from Player.BuyItem. `owned` is an array of item keys.
// Returns { ok, reason, money, health, owned } — never mutates its inputs.
export function buyItem({ item, money, health, maxHealth, owned }) {
  if (!item) return { ok: false, reason: 'unknown-item', money, health, owned };
  if (!item.consumable && owned.includes(item.key)) {
    return { ok: false, reason: 'already-owned', money, health, owned };
  }
  // Remake rule (the original let you waste it): no potion at full HP.
  if (item.consumable && health >= maxHealth) {
    return { ok: false, reason: 'already-full', money, health, owned };
  }
  if (item.price > money) {
    return { ok: false, reason: 'not-enough-money', money, health, owned };
  }
  const nextMoney = money - item.price;
  const nextHealth = Math.min(maxHealth, health + item.hpRegeneration);
  const nextOwned = item.consumable ? [...owned] : [...owned, item.key];
  return { ok: true, reason: 'bought', money: nextMoney, health: nextHealth, owned: nextOwned };
}

// Sum of one stat across owned items.
export function bonusOf(ownedKeys, stat) {
  return ownedKeys.reduce((sum, key) => sum + (itemByKey(key)?.[stat] ?? 0), 0);
}
