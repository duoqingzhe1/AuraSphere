import test from 'node:test';
import assert from 'node:assert/strict';
import { SpatialAudioEngine } from '../src/audio/spatial-mixer.mjs';
import { synthesizeRainContact, rainScatter } from '../src/audio/dsp-channels.mjs';
import { encodeRecipe, decodeRecipe } from '../src/ui/mix-recipe.mjs';
import { gesture, nextView } from '../src/ui/scene-view.mjs';
import { photoFrame, portraitFrame } from '../src/worlds/framing.mjs';
import { EAVES, WET_TIPS, eaveDrop, newPondBuffer, pondFrame, gardenShore, W, H } from '../src/worlds/pond.mjs';
import { LivingWorldRenderer, SCENE_FRAGMENT_SHADERS } from '../src/worlds/webgl-scenes.mjs';

const featured = ['garden-eaves','mountain-cat'];
const classic = ['kyoto-rain','aurora-fjord','abyssal-glow','golden-coast','alpine-hearth','neotokyo-glass'];

test('The v1 wire positions of all six earlier scenes stay independent of the new tab order', () => {
  const state = new SpatialAudioEngine().getState();
  for (const [n, id] of [...classic,...featured].entries()) {
    const bytes = Buffer.alloc(54);
    bytes[0] = n;
    const archived = '#mix=1.' + bytes.toString('base64url');
    assert.equal(decodeRecipe(archived).mix.sceneId, id);
    assert.equal(Buffer.from(encodeRecipe({ ...state,activeSceneId:id }, 234).slice(7),'base64url')[0],n);
  }
});

test('Rain rooms start paused with rain and wind, no automatic melody or beats', () => {
  for (const id of featured) {
    const engine = new SpatialAudioEngine({ initialSceneId: id });
    const state = engine.getState();
    assert.equal(engine.isPlaying, false);
    assert.equal(state.composerMood, 'off');
    assert.equal(state.binauralMode, 'off');
    assert.deepEqual(Object.keys(state.channels).filter(k => state.channels[k].level > 0), ['rain','wind']);
    engine.applySceneRecipe('kyoto-rain', { immediate:true });
    engine.applySceneRecipe(id, { immediate:true });
    assert.equal(engine.getState().composerMood, 'off');
    assert.equal(engine.isPlaying, false);
  }
});

test('Rain contacts vary, fade to zero and lose high-frequency energy through glass', () => {
  for (const sr of [22050,44100,48000]) {
    const a = synthesizeRainContact(sr,1122,false);
    const b = synthesizeRainContact(sr,1122,true);
    const energy = samples => samples.reduce((n,v,i) => i ? n + (v-samples[i-1])**2 : n, 0);
    assert.ok(energy(b)>0 && energy(b)<energy(a)/4);
    assert.notDeepEqual(a,synthesizeRainContact(sr,1133));
    assert.deepEqual(a,synthesizeRainContact(sr,1122));
    for (const value of [a,b]) {
      assert.ok(value.every(x => Number.isFinite(x) && Math.abs(x)<1));
      assert.ok(Math.abs(value[0]) + Math.abs(value.at(-1)) < 0.00001);
    }
  }
});

test('Tilted or short drags cannot skip a scene and horizontal navigation wraps', () => {
  const ids = [...featured,...classic];
  assert.equal(gesture(5,4,390),'tap');
  assert.equal(gesture(60,5,390),'cancel');
  assert.equal(gesture(130,140,390),'cancel');
  assert.equal(gesture(-130,16,390),'next');
  assert.equal(gesture(161,8,390),'prev');
  assert.equal(nextView(ids,ids.at(-1),1),featured[0]);
  assert.equal(nextView(ids,featured[0],-1),ids.at(-1));
});

test('Both cat and lamp remain in portrait, with the timer folded and in cinema', () => {
  for (const [w,h] of [[320,568],[360,640],[390,844],[393,852],[430,932],[768,1024]]) {
    const phone = portraitFrame('mountain-cat',w,h,W,H,true);
    const immersive = photoFrame('mountain-cat',w,h,W,H);
    for (const [x,y,width,height] of [phone,immersive]) {
      assert.ok(x < 960/W && x+width>1321/W);
      assert.ok(y < 417/H && y+height > 752/H);
    }
    const [x,y,width,height] = phone;
    assert.ok(h*(760/H-y)/height < h-222 && h*(421/H-y)/height>126);
    assert.ok(Math.abs(width*W/(height*H)-w/h) < 1e-6);
  }
});

test('Every glint has an outlet and the drop accelerates below it without teleporting', () => {
  for (const [x,y] of WET_TIPS) {
    assert.ok(EAVES.some(([u,v]) => Math.abs(x-u)<6 && Math.abs(y-v)<9));
  }
  for (const [i,[x,y,period]] of EAVES.entries()) {
    const out = new Float32Array(8);
    let held = 0, falling = 0;
    for (let t=0; t<period*3; t+=1/120) {
      if (!eaveDrop(out,0,i,t)) continue;
      assert.equal(out[4],-2);
      assert.ok(out[6]>0 && out[6]<1);
      if (out[7]===0) {
        assert.equal(out[0],x);
        assert.ok(out[1]>=y && out[1]<=y+8);
        held++;
      } else {
        assert.ok(Math.abs(out[1]-y-8-3790*out[7]**2)<0.001);
        assert.ok(out[0]<=x && out[0]>x-23);
        falling++;
      }
    }
    assert.ok(held>30 && falling>80);
  }
});

test('Garden rain gives finite, frame-rate independent contacts off the stone bank', () => {
  const frame = [0,0,1,1];
  const a = newPondBuffer();
  const b = newPondBuffer();
  for (const t of [0,1.25,150,28800,72000]) {
    const n = pondFrame(a,t,frame,[],[],true);
    pondFrame(b,t-0.034,frame,[],[],true);
    assert.equal(pondFrame(b,t,frame,[],[],true),n);
    assert.ok(n>100*8 && n<a.length && n%8 === 0);
    assert.deepEqual(a.subarray(0,n),b.subarray(0,n));
    let hits = 0;
    for (let i=0; i<n; i+=8) {
      assert.ok(a.subarray(i,i+8).every(Number.isFinite));
      if (a[i+4]<0) continue;
      assert.ok(a[i+1]>=gardenShore(a[i])-0.01);
      hits++;
    }
    assert.ok(hits>35);
  }
});

test('Every shader is assembled with real newlines, including generated tip masks', () => {
  for (const source of SCENE_FRAGMENT_SHADERS) {
    assert.ok(!source.includes('\\n'));
    assert.ok(!source.includes('${'));
  }
});

test('Switching straight back during a dissolve preserves both image weights', () => {
  const r = new LivingWorldRenderer(null,{initialScene:'garden-eaves',crossfadeDurationSec:1});
  r.setWorld('mountain-cat');
  for (let i=0; i<6; i++) r.stepState(0.05);
  const a = r.getState();
  assert.ok(a.transitionProgress>0.2 && a.transitionProgress<0.4);
  r.setWorld('garden-eaves');
  const b = r.getState();
  assert.equal(b.fromWorldId, a.worldId);
  assert.equal(b.worldId, a.fromWorldId);
  assert.equal(a.transitionProgress + b.transitionProgress,1);
  r.destroy();
});

test('The scatter layers have headroom and independent texture on left and right', () => {
  const a = rainScatter(44100, 2.2, 63711);
  const b = rainScatter(44100, 2.2, 13859);
  const power = x => x.reduce((acc,v) => acc+v*v,0);
  assert.ok(power(a)/a.length>0.0001);
  assert.ok(a.every(v => Math.abs(v)<1) && b.every(v => Math.abs(v)<1));
  const correlation = a.reduce((acc,v,i) => acc+v*b[i],0)/Math.sqrt(power(a)*power(b));
  assert.ok(Math.abs(correlation)<0.04);
});
