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

Known non-blockers: creep art is the authentic (dark) 2012 sheets;
minimap is a faithful tiny render; no mobile touch controls yet (v1
is desktop-first per direction).
