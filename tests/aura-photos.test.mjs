import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { photoFrame, portraitFrame } from '../src/worlds/framing.mjs';
import { WORLD_SCENES, LivingWorldRenderer } from '../src/worlds/webgl-scenes.mjs';

const subjects = [
  [0.828, 0.34], [0.223, 0.32], [0.18, 0.48],
  [0.223, 0.495], [0.146, 0.52], [0.855, 0.31],
  [0.615, 0.48], [0.598, 0.545],
];

test('The underwater source is the selected 03A blue grotto', () => {
  const bytes = readFileSync(new URL('../src/scenes/abyssal-glow.webp', import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    'd2afeb0c39254dd917ec023007a9b122750ffea4541c435ebea6b8cc438ea92e');
});

test('Immersive photographs fill every display without stretching or losing the subject', () => {
  for (const [width, height] of [[390,844], [768,1024], [1440,900], [1920,1080], [3440,1440]]) {
    for (const { id, index } of WORLD_SCENES) {
      const [x,y,w,h] = photoFrame(id, width, height, 1672, 941);
      const [sx,sy] = subjects[index];
      assert.ok(x >= 0 && y >= 0 && x + w <= 1.000001 && y + h <= 1.000001, id);
      assert.ok(sx > x && sx < x + w && sy > y && sy < y + h, id);
      assert.ok(Math.abs(w * 1672 / (h * 941) - width / height) < 1e-6);
    }
  }
});

test('Phone subjects sit below navigation and above the timer', () => {
  for (const { id, index } of WORLD_SCENES) {
    for (const [width, height, timerTop] of [[390,844,429], [360,640,260], [430,932,490]]) {
      const [x,y,w,h] = portraitFrame(id, width, height, 1672, 941);
      const [sx,sy] = subjects[index];
      const screenY = height * (sy - y) / h;
      assert.ok(screenY > 128 && screenY < timerTop, id + ' subject at ' + screenY);
      assert.ok(sx > x && sx < x + w);
      assert.ok(Math.abs(w * 1672 / (h * 941) - width / height) < 1e-6);
    }
    assert.equal(portraitFrame(id, 1440, 900, 1672, 941), null);
  }
});

test('Canvas2D reuses the decoded images across switches, zoom, and resize', () => {
  const drawn = [];
  const ctx = {
    save() {}, restore() {}, fillRect() {},
    drawImage(photo) { drawn.push(photo.id); },
    createLinearGradient() { return { addColorStop() {} }; },
  };
  const canvas = { clientWidth: 390, clientHeight: 844, getContext: () => ctx };
  const photos = Object.fromEntries(WORLD_SCENES.map(({id}) =>
    [id, { id, naturalWidth: 1672, naturalHeight: 941 }]));
  const renderer = new LivingWorldRenderer(canvas, { photos, forceCanvas2D: true, reducedMotion: true });
  assert.equal(renderer.getState().photosLoaded, 8);
  assert.ok(renderer.photoCenterY() < 0.4);
  renderer.renderFrame();
  renderer.setWorld('abyssal-glow');
  renderer.renderFrame();
  assert.deepEqual(drawn, ['kyoto-rain', 'kyoto-rain', 'abyssal-glow']);
  renderer.immersive = true;
  renderer.renderFrame();
  assert.equal(renderer.photoCenterY(), 0.5);
  renderer.resize(1440, 900, 2);
  assert.equal(renderer.getState().photoCrop[3], 1);
  renderer.destroy();
});
