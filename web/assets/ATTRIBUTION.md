# Attribution — `web/assets/`

## Original 2013 game art (code: Nenad Božidarević, Nikola Stojiljković, Dušan Zdravković; design: Nemanja Manjenčić)

Copied byte-identical from `original/HackathonContent/Assets/` (filenames unchanged):

- `sprites/` — 31 PNGs: `1.png`–`6.png` (shop item icons),
  `4way-sprite.png`, `4way-overlay.png`, `cloud-sprite.png`,
  `cloud-sprite-overlay.png`, `blade-sprite.png`, `blade-sprite-overlay.png`,
  `player_sprite.png`, `player-overlay.png`, `player2-overlay.png`,
  `player2-overlay2.png`, `tower_sprite.png`, `tower_glavna_sprite.png`,
  `tower.png` (tower range/overlay ring), `barrack-sprite.png`,
  `barrack-overlay.png`, `barrackGlavni.png`, `bullet01/02/03.png`,
  `tower-bullet.png`, `cloud-bullet.png`, `triangle-bullet.png`,
  `healthpotion.png`, `kursor.png`, `range.png`.

Skipped as exact duplicates (same MD5, verified 2026-12-14): `barrack.png`
(= `barrack-sprite.png`), `4way.png` (= `4way-overlay.png`), `player.png` /
`creep1.png` / `creep1-overlay.png` (= `player-overlay.png`), `player2.png`
(= `player2-overlay.png`), `cloud-bullet-overlay.png` (= `cloud-bullet.png`).
Removed after an initial copy (unused by the remake, still preserved in
`original/`): `logo.png`, `main-menu.png`, `congrats.png`, `game-over.png`,
`shop.png`, `info-bar.png`.
Skipped as unused/non-web-ready: `bullet.png` (122-byte dot, superseded by
`bullet01-03`), `font.spritefont` (XNA-only font), map overlays
(`map1-overlay`, `map2-overlay`, `rush-overlay` — loaded but never drawn by
`Map.Draw` in the original), `map1.png`, `map2.png` and their minimaps
(superseded levels; Quest uses `mapa3`, Rush uses `rush` per
`InGameScreen.cs`). (`song-loop.wav` ships under Audio below.)

## Derived maps (same team art, compressed for web)

- `maps/quest.png` (4096×4096, 1.1 MB) — palette-snapped from
  `Maps/mapa3.png` (4096×4096, 4.2 MB), native resolution kept crisp.
- `maps/rush.png` (4096×4096, 0.8 MB) — palette-snapped from
  `Maps/rush.png` (4096×4096, 2.8 MB).
- `maps/quest-minimap.png` and `maps/rush-minimap.png` (384×384, ~70 KB
  each) — derived from the same sources. (The original paired `mapa3`
  with `map2-minimap`; the remake minimap is generated from the actual
  quest map instead, so it stays truthful.)
- `maps/quest.grid.json` (11 KB) — wall-collision bit-grid baked from
  `Maps/map2-overlay.png` (white = wall), 16 px cells.

Pipeline (sharp one-off script, not shipped): palette PNG at native
resolution, max compression. Layout, red/blue flat-vector style, and
dotted paths verified readable in-game. Rush is faithfully a flat orange
arena with a dark scalloped border — that is all the original `rush.png`
contains.

## Fonts (SIL Open Font License 1.1)

- `fonts/archivo-black-latin-400-normal.woff2` (18 KB) — Archivo Black,
  via `@fontsource/archivo-black@5.3.1`
  (https://www.npmjs.com/package/@fontsource/archivo-black).
  Upstream: https://github.com/google/fonts/tree/main/ofl/archivoblack
  (OFL 1.1: https://openfontlicense.org).
- `fonts/inter-latin-400-normal.woff2` (23 KB) and
  `fonts/inter-latin-700-normal.woff2` (24 KB) — Inter, via
  `@fontsource/inter@5.3.2` (https://www.npmjs.com/package/@fontsource/inter).
  Upstream: https://github.com/rsms/inter
  (OFL 1.1: https://openfontlicense.org).
- `fonts/fonts.css` — handwritten `@font-face` wiring for the above
  (Archivo Black for titles, Inter 400/700 for body/HUD).

## Audio

- `audio/song-loop.wav` (8.4 MB, 43.5 s) — the original music track
  (Khachaturian's Sabre Dance excerpt), edited for seamless looping from
  `original/HackathonContent/Assets/song.mp3` with the team's permission
  (the team built the game): 520 ms of leading dead air trimmed, cut on a
  downbeat at 44.02 s, tail crossfaded into the head over 200 ms. The
  unedited mp3 stays preserved in `original/`. Loops in both modes with
  `loopStart` at the crossfade; see `audio/PLAN.md`.
- SFX are 100% WebAudio-synthesized at runtime (`web/js/audio/`,
  patch tables in `tuning.js`) — no binaries, nothing to attribute.
