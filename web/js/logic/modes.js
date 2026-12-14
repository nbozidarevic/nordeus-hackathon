// Mode setup and win/lose rules ported from InGameScreen.cs.
// Pure data + functions — no Phaser or DOM dependencies, covered by test/.

export const MODES = {
  // Quest: destroy the 4 guardian towers, then the main barracks.
  quest: {
    key: 'quest',
    label: 'QUEST',
    playerHealth: 129, // 100 base + first level-up, see progression.maxHealthAt(1)
    freeItems: [],
    guardianTowers: 4,
  },
  // Rush: survive the onslaught; win by clearing all 8 barracks.
  // The original hands the player 500 HP plus Blaster, Boots, Goggles.
  rush: {
    key: 'rush',
    label: 'RUSH',
    playerHealth: 500,
    freeItems: ['blaster', 'boots', 'goggles'],
    guardianTowers: 0,
  },
};

export function modeByKey(key) {
  return MODES[key] ?? MODES.quest;
}

// Quest is won the moment the main barracks falls (guardians gate it).
export function questWon({ mainBarracksAlive }) {
  return !mainBarracksAlive;
}

// Rush is won only when nothing hostile remains (InGameScreen.Update).
export function rushWon({ barracksAlive, creepsAlive, projectilesAlive }) {
  return barracksAlive === 0 && creepsAlive === 0 && projectilesAlive === 0;
}

// The main barracks is invulnerable while any guardian tower stands.
export function mainBarracksVulnerable({ guardianTowersAlive }) {
  return guardianTowersAlive === 0;
}
