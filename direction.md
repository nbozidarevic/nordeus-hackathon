# Direction — Seesaw web remake (Nordeus Hackathon 2013)

Original: top-down twin-stick survival shooter in XNA 4 / C#, built in 24h.
Theme "Shoot 'Em Up", 3rd place. Mix of shoot-'em-up, tower-defense, and
shop/RPG progression. Two modes: Quest and Rush.

Credits (original team):
- Nenad Božidarević (coding)
- Nikola Stojiljković (coding)
- Dušan Zdravković (coding)
- Nemanja Manjenčić (design)

References:
- Blog: https://www.bozidarevic.com/2013/11/nordeus-hackathon-2013/
- Gameplay video: https://www.youtube.com/watch?v=UfLRbpU0IVc
- Original code: `/Volumes/Google Drive/Code/Nordeus Hackathon` (untouched;
  a cleaned backup copy lives in `original/`)

## User decisions (2026-12-14)

- Scope: both Quest and Rush modes.
- Engine: Phaser 3 (static export, GitHub Pages, no special headers).
- Look: same flat-vector style, redrawn crisper, with modern game feel
  (particles, screen shake, hit-stop, damage numbers).

## UX pillars

1. Playable in 30 seconds — controls taught in-game, no manual.
2. Every death teaches — cause-named hint + run stats on failure.
3. Readable at chaos — HUD survives 100+ entities.
4. Web-native — instant load, pause on tab blur, scale-to-fit 1280x720.

Controls (desktop): WASD/arrows move, mouse aim, hold-LMB shoot,
B/E shop, Esc/P pause, M mute. Named-action input layer for remapping
and future touch sticks.

## Art bible

"Neon flat-vector": flat fills, 2-3px outlines, glow on bullets/eyes only.
Palette: Territory Red #C9333B, Deep Blue #1E6FB8, Abyss Navy #12283F,
Bone White #F4F1EA, Void Black #0B0B0D, Toxic Green #46C93A,
Gold #F5B301, Hit White #FFFFFF. Keep the overlay-tint team-coloring trick.

## Audio

One driving loop (~140 BPM synth/chiptune) + ~12 synthesized SFX
(jsfxr-style). Master/music/SFX sliders, polyphony cap ~16.
`song.mp3` provenance unknown — source a CC0 replacement and record it.

## Engine comparison (from direction wave)

Phaser 3.90+ won over plain Canvas (too much hand-rolled code),
PixiJS (rendering only), Godot web export (10-40MB, needs COOP/COEP
headers GitHub Pages can't set), and three.js (wrong tool for flat 2D).

Relevant technique skills for build: agds-phaser-core,
agds-phaser-arcade-physics, agds-game-feel, agds-camera-systems,
agds-game-ai, agds-audio-design, agds-create-game-assets,
agds-game-ui-ux, agds-performance-optimization, agds-tower-defense,
agds-input-systems.

Note: no `references/gamedev-skills/` folder was bundled with the
gamedev skill, so the technique-skill names above are recorded from
the direction research for later lookup.

## Open items (defaults I'll use unless told otherwise)

- Balance: rebalance XP/shop prices for shorter web sessions.
- Runs: single-session arcade, no meta-progression for v1.
- Mobile: minimal dual-stick support, no Rush parity promise.
