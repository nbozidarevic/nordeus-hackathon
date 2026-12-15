// Failure hints for the "every death teaches" UX pillar.
// Pure logic — no Phaser or DOM dependencies. EndScene (via the
// integrator) calls hintFor() with the dead run's stats and shows the
// returned ONE cause-named string under the run stats.
//
// Priority order is deliberate: cause of death first (tower fire, then
// melee swarm), then run-state mistakes (died rich, guardian gating,
// died too early to have bought anything), then a generic fallback.
//
// NOTE on damage sources: tower volleys report 'tower-shot' (300px range),
// shooter creeps report 'creep-shot', blade melee reports 'blade'
// (see projectiles.fire(source) / creeps.js / GameScene.js). Legacy
// 'enemy-shot' maps to the creep branch — safe generic ranged advice.
export const RICH_THRESHOLD = 1300;

export function hintFor({
  lastDamageSource = null,
  money = 0,
  level = 1,
  guardiansAlive = 0,
  mode = 'quest',
  // Accepted for signature stability / future hints; unused today.
  kills = 0,
  runTimeSeconds = 0,
} = {}) {
  void kills;
  void runTimeSeconds;
  const src = String(lastDamageSource ?? '').toLowerCase();

  // 1. Killed by tower volleys — they outrange the player.
  if (src.includes('tower')) {
    return 'Tower shots outrange you — strafe between their volleys';
  }

  // 1b. Killed by creep shots — punish standing still.
  if (src.includes('creep') || src.includes('shot') || src.includes('bullet') || src.includes('projectile')) {
    return 'Ranged creeps punish standing still — strafe and kill the shooters first';
  }

  // 2. Killed up close — blade / melee swarm.
  if (src.includes('blade') || src.includes('melee') || src.includes('contact') || src.includes('swarm')) {
    return 'Surrounded — keep moving and funnel creeps';
  }

  // 3. Died rich — could have afforded the Blaster (1300g) or more.
  if (money >= RICH_THRESHOLD) {
    return `You died with ${money} gold — press B to buy upgrades`;
  }

  // 4. Guardian gating — quest players past the early game who died with
  // guardians still up were likely hammering the invulnerable main.
  if (mode === 'quest' && guardiansAlive > 0 && level >= 3) {
    const n = guardiansAlive;
    if (n === 1) return 'The main barracks is invulnerable until the last guardian tower falls';
    return `The main barracks is invulnerable until the ${n} guardian towers fall`;
  }

  // 5. Early death — died before any real build.
  if (level <= 2) {
    return 'Buy the Health Potion (70g) early — cheap healing keeps you alive while you learn the map';
  }

  // 6. Fallback.
  return 'Keep moving and keep firing — each run teaches you the map';
}
