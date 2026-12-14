# Seesaw — web remake

Phaser 3 remake of the 2012 Nordeus Hackathon game, playable in the browser
and deployed to GitHub Pages. No build step: `index.html` + vendored
`vendor/phaser.min.js` run as plain static files, fully offline.

## Run locally

Serve this folder with any static server (modules require http, not `file://`):

```sh
cd web
python3 -m http.server 8080
# open http://localhost:8080
```

## Tests

Pure game rules live in `js/logic/` with zero Phaser/DOM dependencies so
they run under plain Node:

```sh
npm test   # node --test test/*.test.js
```

## Deploy

Every push to `main` that touches `web/` runs the test suite and, when
green, publishes this folder to GitHub Pages via the
`Deploy web remake to GitHub Pages` workflow. One-time setup: in the repo
go to Settings → Pages and set Source to "GitHub Actions". The game then
plays at `https://nbozidarevic.github.io/nordeus-hackathon-2013/`.

## Layout

- `index.html` — page shell, loads Phaser + `js/main.js`.
- `js/main.js` — Phaser boot (1280x720, scale-fit, arcade physics).
- `js/scenes/` — Boot (title), Game (gameplay), and later UI scenes.
- `js/logic/` — pure rules ported from the original (progression, shop,
  modes, waves). Covered by `test/`.
- `assets/` — art and audio for the remake.
- `vendor/` — vendored Phaser build (offline-friendly, no CDN at runtime).
