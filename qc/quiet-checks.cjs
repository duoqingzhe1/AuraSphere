// Real pointer, touch and keyboard actions on the self-contained distribution.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { loadPlaywright, resolveEdgePath, capture } = require('./browser.cjs');
const target = pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href;
const out = process.env.AURASPHERE_QUIET_DIR;
const issues = [];
const visited = [];
const checkPage = async (browser, width, height) => {
  const p = await browser.newPage({ viewport:{width,height}, deviceScaleFactor:2, hasTouch:true });
  p.setDefaultTimeout(15000);
  p.on('request', req => { if (/^https?:/.test(req.url())) issues.push('network'); });
  p.on('pageerror', err => issues.push(err.message.slice(0,200)));
  p.on('console', msg => { if (msg.type()==='error') issues.push(msg.text().slice(0,200)); });
  return p;
};
const snap = async (page,name) => {
  if (!out) return;
  await capture(page,{ path:path.join(out,name+'.png') });
};
async function checkControls(browser) {
  const p = await checkPage(browser,390,844);
  await p.goto(target);
  await p.waitForFunction(() => !!window.__AURASPHERE__);
  const state = () => p.evaluate(() => window.__AURASPHERE__.getState());
  const key = k => p.keyboard.press(k);
  const tap = async id => {
    await p.tap('#'+id);
    if (id==='scenePickerBtn' || id==='zenScenesBtn') {
      await p.waitForSelector('#scenePicker[open]',{state:'visible'});
    }
  };
  const focus = () => p.evaluate(() => document.activeElement.id);
  const waitScene = id => p.waitForFunction(id => {
    const st = window.__AURASPHERE__.getState();
    return st.worldId === id && st.worldEngine.transitionProgress === 1 && !st.worldEngine.stillFallback;
  },id);
  const idle = () => p.waitForFunction(() => {
    const el = document.getElementById('zenControls');
    return el.inert && document.body.dataset.still === 'true' &&
        ['zenControls','flowTimerPod','topBar','spatialDock'].every(id => +getComputedStyle(document.getElementById(id)).opacity === 0);
  });
  const controls = () => p.waitForFunction(() => {
    const el = document.getElementById('zenControls');
    return !el.inert && +getComputedStyle(el).opacity === 1;
  });
  const cdp = await p.context().newCDPSession(p);
  const swipe = async (x,y,dx,dy) => {
    for (let n=0;n<=6;n++) {
      await cdp.send('Input.dispatchTouchEvent',{type:n===0?'touchStart':'touchMove',
        touchPoints:[{x:x+dx*n/6,y:y+dy*n/6,id:1}]});
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  assert.equal((await state()).worldId,'garden-eaves');
  assert.equal((await state()).isPlaying,false);
  assert.equal((await state()).composerMood,'off');
  assert.equal(await p.getAttribute('#timerDetailBtn','aria-expanded'),'false');
  await p.waitForTimeout(520);
  for (const [width,height] of [[320,568],[360,640],[430,932],[390,844]]) {
    await p.setViewportSize({width,height});
    await p.waitForTimeout(540);
    const measure = await p.evaluate(() => {
      const box = id => document.getElementById(id).getBoundingClientRect();
      const hidden = [];
      for (const el of document.querySelectorAll('#flowTimerPod button,#topBar button,#spatialDock button')) {
        const r = el.getBoundingClientRect();
        if (r.width && Math.min(r.width,r.height)<44) hidden.push(el.id);
      }
      return {hidden, top:box('topBar').bottom, bottom:box('flowTimerPod').top, dpr:devicePixelRatio,
        dockGap:box('spatialDock').top-box('flowTimerPod').bottom, timerHeight:box('flowTimerPod').height};
    });
    assert.deepEqual(measure.hidden,[]);
    assert.equal(measure.dpr,2);
    assert.ok(measure.timerHeight<104 && measure.bottom-measure.top>210 && measure.dockGap>=7,JSON.stringify(measure));
    visited.push({width,height,...measure});
  }
  await snap(p,'01-garden-phone');
  await p.evaluate(() => window.__AURASPHERE__.setChannelLevel('wind',0.527));
  await tap('scenePickerBtn');
  await p.waitForTimeout(420);
  assert.equal(await p.locator('.scene-card[aria-pressed=true]').count(),1);
  assert.equal(await p.locator('#scenePicker img').count(),8);
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('.scene-card img')].every(i => i.complete && i.naturalWidth===1672)),true);
  await snap(p,'02-gallery-phone');
  await p.tap('.scene-card[aria-pressed=true]');
  assert.ok(Math.abs((await state()).channels.find(ch => ch.id === 'wind').level-0.527)<0.0001,'Reselect preserved mix');
  await tap('scenePickerBtn');
  await key('ArrowRight');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.scene),'mountain-cat');
  await key('Enter');
  await waitScene('mountain-cat');
  assert.equal(await focus(),'scenePickerBtn');
  assert.equal((await state()).isPlaying,false);
  await snap(p,'03-cat-phone');
  await tap('timerDetailBtn');
  await p.waitForTimeout(850);
  await p.tap('[data-preset-min="15"]');
  assert.equal((await state()).timer.durationMin,15);
  const openCrop = (await state()).worldEngine.photoCrop;
  assert.ok((0.795-openCrop[1])*844/openCrop[3] < (await p.locator('#flowTimerPod').boundingBox()).y);
  await tap('timerDetailBtn');
  await tap('timerToggleBtn');
  await tap('zenBtn');
  await controls();
  await snap(p,'04-controls');
  await idle();
  await snap(p,'05-cat-still');
  let st = await state();
  assert.ok(st.zen && st.timer.isRunning && st.timer.remainingSec<899 && !st.isPlaying);
  await p.touchscreen.tap(189,330);
  await controls();
  assert.equal((await state()).worldEngine.activeRipples,0);
  await tap('zenPlayBtn');
  assert.equal((await state()).isPlaying,true);
  assert.equal(await p.getAttribute('#masterPlayBtn','aria-pressed'),'true');
  await tap('zenPlayBtn');
  assert.equal((await state()).isPlaying,false);
  await p.touchscreen.tap(189,330);
  await idle();
  await swipe(284,360,-178,12);
  await waitScene('kyoto-rain');
  await swipe(120,350,173,2);
  await waitScene('mountain-cat');
  await swipe(203,280,-80,160);
  assert.equal((await state()).worldId,'mountain-cat');
  await controls();
  await tap('zenScenesBtn');
  await key('Escape');
  await p.waitForFunction(() => !document.getElementById('scenePicker').open);
  assert.equal((await state()).zen,true);
  await tap('zenPrevBtn');
  assert.equal((await state()).worldId,'garden-eaves');
  await tap('zenNextBtn');
  assert.equal((await state()).worldId,'mountain-cat');
  await tap('zenScenesBtn');
  await p.tap('[data-scene="garden-eaves"]');
  await waitScene('garden-eaves');
  await idle();
  await snap(p,'06-garden-still');
  await key('Tab');
  await controls();
  assert.equal(await focus(),'zenPlayBtn');
  await p.waitForTimeout(3160);
  assert.equal(await p.evaluate(() => document.getElementById('zenControls').inert),false);
  await key('ArrowRight');
  assert.equal((await state()).worldId,'mountain-cat');
  await key('ArrowLeft');
  assert.equal((await state()).worldId,'garden-eaves');
  await key('Escape');
  assert.equal((await state()).zen,false);
  assert.equal(await focus(),'zenBtn');
  assert.equal((await state()).timer.isRunning,true);
  await tap('timerToggleBtn');
  await p.setViewportSize({width:1440,height:900});
  await p.mouse.move(715,450);
  await waitScene('garden-eaves');
  await p.waitForTimeout(760);
  await snap(p,'07-garden-desktop');
  await p.click('#scenePickerBtn');
  await p.waitForTimeout(460);
  await snap(p,'08-gallery-desktop');
  await p.click('[data-scene="mountain-cat"]');
  await waitScene('mountain-cat');
  await snap(p,'09-cat-desktop');
  await key('z');
  await idle();
  await p.mouse.move(610,490,{steps:3});
  await controls();
  await p.click('#zenExitBtn');
  assert.equal((await state()).zen,false);
  const names = ['kyoto-rain','aurora-fjord','abyssal-glow','golden-coast','alpine-hearth','neotokyo-glass','garden-eaves','mountain-cat'];
  for (const [n,name] of names.entries()) {
    const bits = Buffer.alloc(54);
    bits[0]=n;
    bits[1]=3;
    await p.evaluate(hash => { location.hash = hash; },'#mix=1.'+bits.toString('base64url'));
    await waitScene(name);
    assert.equal((await state()).isPlaying,false);
    assert.equal(await p.getAttribute('.world-tab[aria-selected=true]','data-world'),name);
  }
  await p.close();
}
async function checkFallback(browser) {
  const p = await checkPage(browser,640,400);
  await p.addInitScript(() => {
    const api = WebGL2RenderingContext.prototype;
    const original = api.shaderSource;
    api.shaderSource = function(shader,src) {
      // Model an implementation rejecting just the custom garden shader.
      if (src.includes('float eave =')) src += '\n#error driver_limit\n';
      return original.call(this,shader,src);
    };
  });
  await p.goto(target);
  await p.waitForFunction(() => window.__AURASPHERE__?.getState().worldEngine.stillFallback);
  assert.equal(await p.evaluate(() => {
    const c=document.getElementById('worldCanvas');
    const gl=c.getContext('webgl2');
    const out=new Uint8Array(4);
    gl.readPixels(640,400,1,1,gl.RGBA,gl.UNSIGNED_BYTE,out);
    return out[0]+out[1]+out[2]>12;
  }),true);
  await p.evaluate(() => window.__AURASPHERE__.setWorld('mountain-cat',{immediate:true}));
  assert.equal(await p.evaluate(() => window.__AURASPHERE__.getState().worldEngine.stillFallback),false);
  await p.close();
}
(async () => {
  if (out) {
    fs.mkdirSync(out,{recursive:true});
    assert.equal(fs.readdirSync(out).length,0,'Use a fresh captures directory');
  }
  const browser = await loadPlaywright().chromium.launch({
    executablePath:resolveEdgePath(), headless:true, args:['--disable-background-networking','--mute-audio']
  });
  try {
    await checkControls(browser);
    await checkFallback(browser);
    assert.deepEqual(issues,[]);
    console.log(JSON.stringify({ok:true,visited,images:out?fs.readdirSync(out).length:0,issues},null,2));
  } finally { await browser.close(); }
})().catch(err => { console.error(err.stack.slice(0,1150)); process.exitCode=1; });
