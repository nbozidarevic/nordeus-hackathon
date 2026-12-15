import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_HEIGHT, GAME_WIDTH, UI_SCALE, uiRootPos } from '../js/display.js';

describe('display', () => {
  it('falls back to 1x without a window (node)', () => {
    assert.equal(UI_SCALE, 1);
    assert.equal(GAME_WIDTH, 1280);
    assert.equal(GAME_HEIGHT, 720);
  });

  it('anchors UI roots at scroll + center*(zoom-1)/zoom', () => {
    const cam = { scrollX: 100, scrollY: 200, width: 2560, height: 1440, zoom: 2 };
    assert.deepEqual(uiRootPos({ cameras: { main: cam } }), { x: 740, y: 560 });
    const cam1x = { scrollX: 100, scrollY: 200, width: 1280, height: 720, zoom: 1 };
    assert.deepEqual(uiRootPos({ cameras: { main: cam1x } }), { x: 100, y: 200 });
    assert.deepEqual(uiRootPos(undefined), { x: 0, y: 0 });
    assert.deepEqual(uiRootPos({}), { x: 0, y: 0 });
  });
});
