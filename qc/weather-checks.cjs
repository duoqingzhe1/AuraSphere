const { loadPlaywright, resolveEdgePath } = require('./browser.cjs');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await loadPlaywright().chromium.launch({
    executablePath: resolveEdgePath(), args: ['--mute-audio', '--disable-background-networking']
  });
  const errors = [];
  try {
    for (const backend of ['webgl2','canvas2d']) {
      const page = await browser.newPage({ viewport: {width: 1200,height: 740}, hasTouch: true });
      page.on('pageerror', e => errors.push(e.message.slice(0,180)));
      page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
      if (backend === 'canvas2d') await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return type === 'webgl2' ? null : get.call(this, type, ...rest);
        };
      });
      await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href);
      await page.waitForFunction(() => !!window.__AURASPHERE__);
      for (const reducedMotion of ['no-preference','reduce']) {
        await page.emulateMedia({reducedMotion});
        for (const id of ['kyoto-rain','neotokyo-glass','garden-eaves','mountain-cat']) {
          const result = await page.evaluate(async id => {
            const api = window.__AURASPHERE__;
            api.setWorld(id, {immediate:true});
            const wait = ms => new Promise(r => setTimeout(r,ms));
            await wait(350);
            const canvas = document.getElementById('worldCanvas');
            const copy = document.createElement('canvas');
            copy.width = canvas.width;
            copy.height = canvas.height;
            const ctx = copy.getContext('2d',{willReadFrequently:true});
            const capture = () => {
              ctx.drawImage(canvas,0,0);
              return ctx.getImageData(0,0,copy.width,copy.height).data;
            };
            const a = capture();
            await wait(390);
            const b = capture();
            let changed = 0, falling = 0, water = 0;
            const line = copy.width*4;
            for (let i = 0; i < b.length; i+=4) {
              if (Math.abs(a[i+1]-b[i+1]) <= 9) continue;
              changed++;
              const y = i/line/copy.height;
              if (y < 0.50) falling++;
              if (y > 0.67) water++;
            }
            const state = api.getState().worldEngine;
            const error = canvas.getContext('webgl2')?.getError() ?? 0;
            return { backend: state.backend, reduced: state.reducedMotion, changed, falling, water, error };
          },id);
          console.log(id, result);
          assert.equal(result.backend,backend);
          assert.equal(result.reduced,reducedMotion === 'reduce');
          assert.equal(result.error,0);
          if (result.reduced) assert.equal(result.changed,0);
          else {
            assert.ok(result.changed > 700);
            if (id === 'kyoto-rain' || id === 'garden-eaves') {
              assert.ok(result.falling > 250, 'Streaks should be visible above the bank');
              assert.ok(result.water > 700, 'Reflections should move on the pond');
            }
          }
        }
      }
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.setViewportSize({ width:390, height:844 });
      await page.waitForTimeout(500);
      for (const [button, rail] of [['#worldTab-alpine-hearth','#topBar'],['#openMixerBtn','#spatialDock']]) {
        await page.tap(button);
        const effect = await page.evaluate(selector => {
          const bar = document.querySelector(selector);
          return {
            wave: bar.querySelector('.glass-wave').getAnimations().length,
            glide: bar.querySelector('.pill-glider').getAnimations().some(a => a.id === 'glide'),
            frost: getComputedStyle(bar).backdropFilter
          };
        }, rail);
        assert.ok(effect.wave && effect.glide && effect.frost.includes('blur(28px)'), JSON.stringify(effect));
        await page.waitForTimeout(730);
        const offset = await page.evaluate(([button,rail]) => {
          const control = document.querySelector(button).getBoundingClientRect();
          const lens = document.querySelector(rail+' .pill-glider').getBoundingClientRect();
          return Math.abs(control.x+control.width/2-lens.x-lens.width/2);
        }, [button,rail]);
        assert.ok(offset < 1.5, 'Selected button offset = '+offset);
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(err => { console.error(err.stack.slice(0, 800)); process.exitCode=1; });
