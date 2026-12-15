// Display scaling. Phaser 3.90's Scale.FIT never grows the canvas
// backbuffer (it only sets CSS size; game `resolution` and scale `zoom`
// are both ignored in FIT mode), so on hidpi screens the 1280x720 canvas
// is browser-upscaled and everything — menu text included — looks blurry.
//
// Fix: on hidpi displays the game runs at 2x pixels (2560x1440) with the
// main camera zoomed 2x and all 1280x720-authored screen-space UI inside
// x2 containers, plus TextStyle `resolution` so text re-rasterizes instead
// of upscaling. On 1x displays UI_SCALE is 1 and nothing changes.
export const UI_SCALE =
  typeof window !== 'undefined' && (window.devicePixelRatio || 1) >= 1.5 ? 2 : 1;
export const GAME_WIDTH = 1280 * UI_SCALE;
export const GAME_HEIGHT = 720 * UI_SCALE;

// Anchor for world-locked UI roots. Measured on-canvas at zoom 1 and 2:
// Phaser 3.90 renders container children with the camera midpoint missing
// its /zoom division, shifting them up-left by center*(zoom-1) screen px,
// so roots compensate by center*(zoom-1)/zoom in world units (0 at 1x).
// Safe stub when no camera exists (e.g. tests).
export function uiRootPos(scene) {
  const cam = scene?.cameras?.main;
  const z = cam?.zoom ?? 1;
  const k = (z - 1) / (2 * z);
  return {
    x: (cam?.scrollX ?? 0) + (cam?.width ?? 1280) * k,
    y: (cam?.scrollY ?? 0) + (cam?.height ?? 720) * k,
  };
}
