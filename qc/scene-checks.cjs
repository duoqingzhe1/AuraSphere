// Check the actual canvas pixels against each source, including portrait
// framing and browsers without WebGL. No network server is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { loadPlaywright, resolveEdgePath, capture } = require('./browser.cjs');

const root = path.join(__dirname, '..');
const target = pathToFileURL(path.join(root, 'dist/index.html')).href;
const captures = process.env.AURASPHERE_SCENE_DIR;
const scenes = fs.readdirSync(path.join(root, 'src/scenes'))
  .filter(file => file.endsWith('.webp')).map(file => path.basename(file, '.webp'));

async function measure(page, id) {
  const data = fs.readFileSync(path.join(root, 'src/scenes', id + '.webp')).toString('base64');
  const result = await page.evaluate(async ({ id, data }) => {
    const api = window.__AURASPHERE__;
    const photo = new Image();
    photo.src = 'data:image/webp;base64,' + data;
    await photo.decode();
    api.setWorld(id, { immediate: true });
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    const state = api.getState().worldEngine;
    const canvas = document.getElementById('worldCanvas');
    const [x, y, w, h] = state.photoCrop;
    const sample = document.createElement('canvas');
    sample.width = 96;
    sample.height = 48;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    // Compare only the exposed landscape, excluding the fade under phone controls.
    const top = h > 1 ? 0.22 : 0.08;
    const region = h > 1 ? 0.26 : 0.84;
    const pixels = (image, left, offset, width, height) => {
      ctx.drawImage(image, left, offset, width, height, 0, 0, sample.width, sample.height);
      return ctx.getImageData(0, 0, sample.width, sample.height).data;
    };
    const actual = pixels(canvas, 0, top * canvas.height, canvas.width, region * canvas.height);
    const reference = pixels(photo, x * photo.width, (y + top * h) * photo.height,
      w * photo.width, region * h * photo.height);
    let delta = 0;
    for (let i = 0; i < actual.length; i++) delta += Math.abs(actual[i] - reference[i]);
    return { id: state.worldId, backend: state.backend, photos: state.photosLoaded, still: state.stillFallback,
      meanError: +(delta / (3 * sample.width * sample.height)).toFixed(2) };
  }, { id, data });
  assert.equal(result.id, id);
  assert.equal(result.photos, 8);
  assert.equal(result.still, false, 'Unexpected fallback in ' + id);
  assert.ok(result.meanError < 16, JSON.stringify(result));
  return result;
}

async function check(browser, backend, results) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message.slice(0, 256)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 256)); });
  page.on('request', req => { if (/^https?:/i.test(req.url())) errors.push(req.url()); });
  if (backend === 'canvas2d') {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
        return type === 'webgl2' ? null : original.call(this, type, ...opts);
      };
    });
  }
  await page.goto(target);
  await page.waitForFunction(() => window.__AURASPHERE__?.getState().worldEngine.hasPhoto);
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(width => document.getElementById('worldCanvas').width === width * 2, width);
    await page.waitForTimeout(480);
    for (const id of scenes) {
      const result = await measure(page, id);
      assert.equal(result.backend, backend);
      results.push({ width, ...result });
      if (captures && backend === 'webgl2') {
        await page.waitForTimeout(450);
        await capture(page, { path: path.join(captures, width + '-' + id + '.png') });
      }
    }
    if (width === 390) {
      await page.click('#timerDetailBtn[aria-expanded="false"]');
      await page.waitForTimeout(780);
      const issues = await page.evaluate(() => {
        const timer = document.getElementById('flowTimerPod');
        const failures = [];
        if (timer.scrollWidth > timer.clientWidth + 1 || timer.scrollHeight > timer.clientHeight + 1) failures.push('clipping');
        for (const el of timer.querySelectorAll('button,input,[role=slider]')) {
          const rect = el.getBoundingClientRect();
          if (Math.min(rect.width, rect.height) < 44) failures.push(el.id || el.textContent);
        }
        return failures;
      });
      assert.deepEqual(issues, []);
      await page.evaluate(() => window.__AURASPHERE__.setZen(true));
      await page.waitForFunction(() => window.__AURASPHERE__.getState().worldEngine.photoCrop[3] === 1);
      await page.waitForFunction(() => document.body.dataset.still === 'true');
      await page.waitForTimeout(500);
      for (const id of ['abyssal-glow','mountain-cat','garden-eaves']) {
        const result = await measure(page, id);
        results.push({ width, zen: true, ...result });
        if (captures && backend === 'webgl2') {
          await capture(page, { path: path.join(captures, '390-zen-' + id + '.png') });
        }
      }
    }
  }
  if (backend === 'webgl2') {
    const restored = await page.evaluate(async () => {
      const surface = document.getElementById('worldCanvas');
      const gl = surface.getContext('webgl2');
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) return false;
      return new Promise(resolve => {
        surface.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 120), { once: true });
        surface.addEventListener('webglcontextrestored', () => resolve(true), { once: true });
        ext.loseContext();
        setTimeout(() => resolve(false), 5000);
      });
    });
    assert.ok(restored, 'WebGL context was not restored');
    for (const id of ['garden-eaves','mountain-cat','abyssal-glow']) {
      results.push({ restored, ...(await measure(page, id)) });
    }
  }
  await page.close();
  assert.deepEqual(errors, []);
}

(async () => {
  assert.equal(scenes.length, 8);
  if (captures) {
    fs.mkdirSync(captures, { recursive: true });
    assert.equal(fs.readdirSync(captures).length, 0, 'Use an empty scene directory');
  }
  const browser = await loadPlaywright().chromium.launch({
    executablePath: resolveEdgePath(), args: ['--mute-audio', '--disable-background-networking']
  });
  const results = [];
  try {
    await check(browser, 'webgl2', results);
    await check(browser, 'canvas2d', results);
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify({ ok: true, count: results.length, results }, null, 2));
})().catch(error => {
  console.error(String(error.stack || error).slice(0, 1600));
  process.exitCode = 1;
});
