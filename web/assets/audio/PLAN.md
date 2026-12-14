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
