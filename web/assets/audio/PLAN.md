# Audio plan — Seesaw web remake (juice stage)

No audio files are shipped yet. The juice stage will generate everything
below with a synthesizer (jsfxr / sfxr-style) plus one sequenced music loop,
and drop the results into this folder as `.wav` (SFX, short) and one `.mp3`
or `.ogg` (music loop). Target: all SFX combined < 500 KB, music < 1 MB.

Per `direction.md`: master/music/SFX sliders, SFX polyphony cap ~16,
music is one driving loop (~140 BPM synth/chiptune).

## Music

| File | Purpose | Hint |
|---|---|---|
| `music-loop.mp3` | The single driving background loop for both modes, ~140 BPM synth/chiptune, seamless loop | 60–90 s, -14 LUFS-ish, fade 200 ms tails for clean looping |

## SFX (12)

| File | Purpose | Hint |
|---|---|---|
| `shoot.wav` | Player bullet fire (most-played sound; must stay out of the way) | 0.08–0.12 s, short square/zap, slight random pitch |
| `enemy-shoot.wav` | Enemy bullet fire, duller than the player's | 0.08–0.12 s, lowpassed version of shoot |
| `hit.wav` | Bullet impacts an enemy (no kill) | 0.05–0.1 s, click/thock |
| `enemy-die.wav` | Enemy destroyed | 0.2–0.35 s, noise burst + down-pitch |
| `explosion.wav` | Tower/barrack destroyed, big deaths | 0.5–0.8 s, the biggest sound in the mix |
| `player-hurt.wav` | Player takes damage (must cut through chaos) | 0.15–0.25 s, harsh buzz + volume priority |
| `pickup-health.wav` | Health potion collected | 0.15–0.25 s, warm rising blip |
| `pickup-item.wav` | Shop item / powerup collected | 0.15–0.3 s, coin-ish arpeggio |
| `purchase.wav` | Shop purchase confirmed | 0.2–0.3 s, cash-register ka-ching lite |
| `denied.wav` | Not enough gold / invalid action | 0.15–0.2 s, dull double-buzz |
| `wave-start.wav` | New wave / quest event banner | 0.4–0.6 s, horn-ish swell |
| `game-over.wav` | Victory/defeat sting (pitch or filter differs per outcome) | 0.8–1.2 s, resolved cadence |

## Deliberately NOT shipped

`original/HackathonContent/Assets/song.mp3` (703 KB) is excluded:
its provenance/license is unknown (`direction.md` audio section), so the
remake must not distribute it. The `music-loop` above is its CC0/made-
from-scratch replacement; record the replacement's source in
`../ATTRIBUTION.md` when it lands.

## Shipped (2026-12-14, game-audio-builder)

Decision change: **100% WebAudio-synthesized, zero audio files.** No `.wav`
or `.mp3` is shipped, so there is no payload, no licensing risk, and no
`ATTRIBUTION.md` entry needed. The `song.mp3` exclusion above still stands.

Modules (all in `web/js/audio/`, wired by the integrator):

- `tuning.js` — pure helpers, no DOM/AudioContext: `PATCHES` table (13 SFX
  names, `shoot`/`enemyDie` 3-variant round-robin), `SFX_NAMES`,
  `resolvePatch`, `patchDuration`, sequencer math (`stepDuration`,
  `patternDuration`, `effectiveBpm`, `PATTERNS.quest/rush`, `TENSION`),
  volume logic (`clampVolume`, `normalizeVolumes`, `dbToGain`,
  `shouldDropVoice`, `STORAGE_KEYS`, `MAX_SFX_VOICES = 16`).
- `mixer.js` — `Mixer`: lazy `AudioContext` via `unlock()` (call from a user
  gesture only), master/music/sfx `GainNode` buses, volumes persisted to
  `seesaw-vol-master/music/sfx`, mute to `seesaw-muted`, `setVolumes()`,
  `toggleMute()`, `duckMusic(db, ms)`/`unduckMusic()`, SFX voice cap 16
  (oldest dropped beyond cap), suspend on tab blur / resume on focus.
- `synth.js` — `Synth(mixer)` with `play(name)`: osc-sweep + noise-burst +
  seq-arp generators driven by the patch table. All one-shots < 300 ms
  except `winFanfare`/`gameOver`.
- `music.js` — `Music(mixer)` with `start(mode)`/`stop()`/`setTension(bool)`:
  140 BPM A-minor lookahead sequencer (bass + arp + hats), quest vs rush
  patterns, ~148 BPM + brighter hats under tension (low HP).

Plan-file to synth-name mapping: `shoot.wav`→`shoot`, `enemy-shoot.wav`→
`towerShot` (enemy-origin shots), `hit.wav`→`enemyHit`,
`enemy-die.wav`→`enemyDie`, `explosion.wav`→`explosion`,
`player-hurt.wav`→`playerHurt`, `pickup-health.wav`→`potionDrink`,
`pickup-item.wav`→`coinPickup`, `purchase.wav`→`shopBuy`,
`denied.wav`→(dropped; `uiClick` covers UI feedback),
`wave-start.wav`→(dropped; covered by `levelUp` sting),
`game-over.wav`→`winFanfare` + `gameOver`.

Tests: `web/test/audio.test.js` covers the pure parts via `tuning.js`
(13 names resolve, durations, sequencer BPM math, pattern parity,
volume clamp/mute keys, polyphony cap). `mixer`/`synth`/`music` guard
`typeof window` and no-op without `AudioContext` (SSR/headless safe).

## Shipped (2026-12-15, music restoration)

Decision change: **the original `song.mp3` is restored** (copied
byte-identical from `original/HackathonContent/Assets/`, 703 KB, ~45 s,
artist unknown) and loops in both modes; the team authorized its use.
`music.js` plays it through the music bus (volumes/mute/duck keep
working, low-HP tension becomes a lowpass sweep) and falls back to the
generative sequencer above when the file can't load — so the sequencer
code and its tests stay live as the offline path. `ATTRIBUTION.md`
records the file.

## Shipped (2026-12-15, seamless loop + instant start)

The mp3 is superseded by **`song-loop.wav`** (8.4 MB, 43.51 s, stereo
48 kHz/16-bit), rendered from the original: 520 ms leading dead air
trimmed, cut on a detected downbeat (193.5 BPM grid) at 44.02 s, tail
crossfaded into the head over 200 ms equal-power (peak 0.95, no
clipping; seam step 0.014, inaudible). `music.js` loops it with
`loopStart = 0.2` so the opening attack plays once and the body repeats
gaplessly forever; MP3 was dropped because encoder padding forbids
sample-exact loops. Startup: `main.js` preloads the bytes at page load
(first gesture pays decode only, ~76 ms vs 1–2 s), and the GameScene
unlock runs strictly once — separate click/key starters used to restart
the song on the first shot. The unedited mp3 stays in `original/`.
