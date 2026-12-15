// Combat animations from the original 2013 sheets loaded in BootScene.
// Frame counts/rates are the XNA values in fx/tuning.js (ANIM_TABLE); this
// module only binds them to Phaser anims and offers guarded play helpers.
// Helpers no-op when textures or anims are missing, so placeholder art (one
// static frame) keeps working with zero changes.
// Phaser is a global (loaded from vendor/phaser.min.js), never imported.

import { ANIM_TABLE, IDLE_ANIM_FOR_KIND } from './tuning.js';

export const PLAYER_FIRE_ANIM = 'player-fire';

/**
 * Define every combat anim once. Skips entries whose texture is missing,
 * single-frame (generated placeholder), or smaller than the table expects.
 * Safe to call repeatedly; existing anims are left alone.
 */
export function createCombatAnims(scene) {
  if (!scene?.anims || typeof scene.anims.create !== 'function') return;
  for (const [key, entry] of Object.entries(ANIM_TABLE)) {
    if (scene.anims.exists(key)) continue;
    const texture = scene.textures?.get?.(entry.texture);
    if (!texture || texture.frameTotal <= 1) continue;
    // frameTotal counts __BASE too, so the last usable index is total - 2.
    if (entry.start < 0 || entry.end >= texture.frameTotal - 1) continue;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(entry.texture, { start: entry.start, end: entry.end }),
      frameRate: entry.frameRate,
      repeat: entry.repeat,
    });
  }
}

function animsOf(sprite) {
  return sprite?.scene?.anims ?? null;
}

/**
 * Play the looping idle for a kind: player, fourway, cloud, blade, tower,
 * tower-main, barracks. No-op for unknown kinds, missing anims, or sprites
 * without play() (e.g. Rectangle fallbacks).
 */
export function playIdle(sprite, kind) {
  const key = IDLE_ANIM_FOR_KIND[kind];
  if (!key || typeof sprite?.play !== 'function') return;
  if (!animsOf(sprite)?.exists(key)) return;
  sprite.play(key);
}

/**
 * Play the player's row-0 fire loop (frames 0-10 @10fps). Call while the
 * trigger is held; stopToIdle(sprite, 'player') returns to the idle row
 * (row 1, frames 35-65). Row mapping per InGameScreen.cs mouse logic.
 */
export function playPlayerFire(sprite) {
  if (typeof sprite?.play !== 'function') return;
  if (!animsOf(sprite)?.exists(PLAYER_FIRE_ANIM)) return;
  sprite.play(PLAYER_FIRE_ANIM);
}

/**
 * Stop the current anim and park the sprite on its idle row's first frame.
 * Falls back to frame 0 when the idle entry is missing.
 */
export function stopToIdle(sprite, kind) {
  if (!sprite || typeof sprite.stop !== 'function') return;
  sprite.stop();
  const entry = ANIM_TABLE[IDLE_ANIM_FOR_KIND[kind]];
  if (typeof sprite.setFrame === 'function') {
    try {
      sprite.setFrame(entry?.start ?? 0);
    } catch {
      // Placeholder texture with no such frame — leave the current one.
    }
  }
}
