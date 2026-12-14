// Placeholder textures drawn with Phaser Graphics, in the flat-vector style
// from direction.md. Every ensure* call first checks scene.textures, so
// real PNGs loaded by other code always win and these are pure fallback.

// Phaser is a global (loaded from vendor/phaser.min.js), never imported.
export const TEXTURE_KEYS = {
  player: 'player',
  fourway: 'creep-fourway',
  cloud: 'creep-cloud',
  blade: 'creep-blade',
  bulletPlayer: 'bullet-player',
  bulletEnemy: 'bullet-enemy',
  bulletCloud: 'bullet-cloud',
};

const PALETTE = {
  bone: 0xf4f1ea,
  green: 0x46c93a,
  red: 0xc9333b,
  blue: 0x1e6fb8,
  gold: 0xf5b301,
  navy: 0x12283f,
  black: 0x0b0b0d,
};

function generate(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g, w, h);
  g.generateTexture(key, w, h);
  g.destroy();
}

function outline(g, color = PALETTE.black, width = 3) {
  g.lineStyle(width, color, 1);
}

export function ensureCombatTextures(scene) {
  // Player: bone circle hull with a blue nose wedge (faces +X at rotation 0).
  generate(scene, TEXTURE_KEYS.player, 50, 50, (g) => {
    g.fillStyle(PALETTE.bone, 1);
    g.fillCircle(25, 25, 20);
    outline(g);
    g.strokeCircle(25, 25, 20);
    g.fillStyle(PALETTE.blue, 1);
    g.fillTriangle(25, 8, 40, 25, 25, 25);
    g.fillStyle(PALETTE.navy, 1);
    g.fillCircle(25, 25, 6);
  });

  // FourWay: red diamond with a bone core.
  generate(scene, TEXTURE_KEYS.fourway, 50, 50, (g) => {
    g.fillStyle(PALETTE.red, 1);
    g.fillPoints(
      [new Phaser.Geom.Point(25, 3), new Phaser.Geom.Point(47, 25),
        new Phaser.Geom.Point(25, 47), new Phaser.Geom.Point(3, 25)],
      true
    );
    outline(g);
    g.strokePoints(
      [new Phaser.Geom.Point(25, 3), new Phaser.Geom.Point(47, 25),
        new Phaser.Geom.Point(25, 47), new Phaser.Geom.Point(3, 25)],
      true
    );
    g.fillStyle(PALETTE.bone, 1);
    g.fillCircle(25, 25, 8);
  });

  // Cloud: green triple-lobed blob.
  generate(scene, TEXTURE_KEYS.cloud, 70, 70, (g) => {
    g.fillStyle(PALETTE.green, 1);
    g.fillCircle(24, 38, 16);
    g.fillCircle(38, 30, 19);
    g.fillCircle(50, 40, 13);
    outline(g);
    g.strokeCircle(24, 38, 16);
    g.strokeCircle(38, 30, 19);
    g.fillStyle(PALETTE.black, 1);
    g.fillCircle(34, 28, 4);
    g.fillCircle(44, 28, 4);
  });

  // Blade: gold spinning-cross / shuriken disc.
  generate(scene, TEXTURE_KEYS.blade, 100, 100, (g) => {
    g.fillStyle(PALETTE.gold, 1);
    g.fillCircle(50, 50, 42);
    outline(g, PALETTE.black, 4);
    g.strokeCircle(50, 50, 42);
    g.lineStyle(10, PALETTE.black, 1);
    g.lineBetween(50, 12, 50, 88);
    g.lineBetween(12, 50, 88, 50);
    g.fillStyle(PALETTE.red, 1);
    g.fillCircle(50, 50, 10);
  });

  // Bullets: small glowing pills. Player = bone/blue, enemy = red triangle.
  generate(scene, TEXTURE_KEYS.bulletPlayer, 18, 10, (g) => {
    g.fillStyle(PALETTE.bone, 1);
    g.fillRoundedRect(0, 1, 18, 8, 4);
    g.fillStyle(PALETTE.blue, 1);
    g.fillRoundedRect(9, 1, 9, 8, 4);
  });

  generate(scene, TEXTURE_KEYS.bulletEnemy, 14, 14, (g) => {
    g.fillStyle(PALETTE.red, 1);
    g.fillTriangle(13, 7, 1, 1, 1, 13);
    g.lineStyle(2, PALETTE.bone, 1);
    g.strokeTriangle(13, 7, 1, 1, 1, 13);
  });

  generate(scene, TEXTURE_KEYS.bulletCloud, 16, 16, (g) => {
    g.fillStyle(PALETTE.green, 1);
    g.fillCircle(8, 8, 7);
    g.lineStyle(2, PALETTE.bone, 1);
    g.strokeCircle(8, 8, 7);
  });
}
