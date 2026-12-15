# Playtest log — Seesaw web remake

## 2026-12-14 — full loop wired (quest + rush playable)

Build: Phaser 3.90, vendored, static `web/`. Verified in headless Chrome
159 with scripted real input (WASD/arrows, mouse aim, hold-click fire,
B/1-6 shop, P/Esc pause, R retry, Q quit) via puppeteer-core. 78/78
`npm test` green. Zero console/page/request errors across all runs.

What was played and seen (screenshots in the verify scratch dir):
- Title: SEESAW + QUEST/RUSH buttons + controls + credits. Correct.
- Quest: HUD (HP/Lv/objective/gold/XP/items), real map, tutorial prompts
  (WASD → aim → shop → objective), shop buy with gold deduction, pause
  overlay with resume/quit/mute, minimap with viewport + hostiles,
  damage numbers, death particles, game-over screen with run stats and a
  cause-named hint ("Tower shots outrange you — …").
- Rush: 500 HP start, free Blaster/Boots/Goggles, 8 barracks, orange
  arena, real combat (HP 372, kills, damage numbers).
- Fixed from these runs: S-key movement, rush level-up HP, shop digit
  keys (Phaser `keydown-1` never fires — raw `event.key` used), HUD
  refresh under overlays, favicon 404, font wiring (Inter/Archivo).

Performance: 20s rush combat at locked 60 FPS in headless software
rendering (avg/p50/p95 ≈ 16.7ms, 0 long frames). Payload 2.6MB total
(Phaser 1.2MB, art 1.2MB, code 180KB) — under the 5MB target.

Audio: WebAudio synth + 140 BPM sequencer verified error-free and
wiring-complete (shoot/hit/die/hurt/tower/explosion/shop/levelup/fanfare);
audible quality unverified headless — needs a human listen on Pages.

Known non-blockers: creep art is the authentic (dark) 2013 sheets;
minimap is a faithful tiny render; no mobile touch controls yet (v1
is desktop-first per direction).

## 2026-12-14 — critic round + win-path verification

A fresh critic played both modes with real input and scored the build
4/10 overall, finding a crash-on-first-kill (`Juice.hitStop` field
shadowed its own method — my bots never got a kill, so I never saw it),
an unsurvivable quest opening, and misattributed death hints, plus 8
polish items. All fixed and verified:
- Blocker fixed: renamed to `hitStopState`; kills, XP, level-ups, gold,
  barracks destruction, and 100-creep cap all verified live, 0 errors.
- Quest holds its first wave 10s (rush keeps the instant onslaught).
- Enemy bullets carry their source (`tower-shot` vs `creep-shot`);
  hints name the true cause (screenshot-verified both).
- Blade kills now end the run (foolproof per-frame death check).
- Polish: solid buildings, E-key shop, readable item names, styled XP
  bar, shop affordability + no wasted potions, tutorial yields to
  overlays, pause volume steppers, fixed deep-link menu loop.
- Full quest arc verified in-browser on a scratch copy (aimbot probe,
  never committed): 4 guardians → main vulnerable → VICTORY screen,
  0 errors. 80/80 `npm test` green. Payload 2.6MB, 60 FPS locked.

## 2026-12-14 — fidelity pass vs 2013 Draw methods + gameplay video

Diffed every original `Draw` against the remake and a 2013 gameplay
frame (YouTube thumbnail). The remake now matches the shipped look:
- Screens on original art: SEE SAW logo splash (3s, click skips),
  main-menu art with LEFT/RIGHT-click mode pick, congrats/game-over
  art on end screens (stats + retry kept underneath).
- HUD is the original bottom strip: info-bar.png labels + white
  HP/XP/LEVEL/DAMAGE/MONEY values + owned item icons. The top HP bar,
  objective header, and graphical XP bar are gone (the original never
  had them; the tutorial still states the objective).
- Minimap is the original 220x220 art bottom-left (black for rush):
  blue tower / pink barracks footprint rects, red creep 3x3, green
  player 3x3, no viewport rect.
- Shop is the original shop.png (quirks included: HELP POTION, 1880$,
  NECKLACE) with dimmed unaffordable/owned cells; no pause while
  shopping, like the original.
- World-space HP bars use the exact Chocolate-tinted fills (dark
  olive/red on black); buildings draw above shots, below creeps;
  range ring centers on the frame center; blade spin comes from the
  30-frame sheet alone (redundant code rotation removed).
- Kept kindnesses: shop stays open on failed buys (with reason), no
  potion sale at full HP, low-HP vignette, R retry + Space/Esc menu
  on end screens, pause overlay, tutorial, ?mode= links.

Verified: logo/menu/shop/HUD-strip/end/rush screenshots against the
video frame, menu L/R click routing, 0 console errors, 89/89
`npm test` green.
