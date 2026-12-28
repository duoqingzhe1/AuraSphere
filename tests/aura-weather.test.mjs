import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paintRain } from '../src/worlds/rain-2d.mjs';
import { newPondBuffer, pondFrame, sampleDrop, shore } from '../src/worlds/pond.mjs';
import { lensSteps } from '../src/ui/surfaces.mjs';

test('Tab lens stretches in either direction and settles exactly on the next tab', () => {
  for (const [start, end] of [[0, 92], [475, 0], [100, 100], [70, 205]]) {
    const steps = lensSteps(start,end,88);
    assert.deepEqual(steps[0], [0,start,1,1]);
    assert.deepEqual(steps.at(-1), [1,end,1,1]);
    assert.ok(steps[1][2] <= 1.48);
    assert.ok(steps[1][3] < 1);
    assert.ok(steps[2][3] > 1);
  }
});

function sample(id,time) {
  const lines = [], rings = [];
  const ctx = {
    globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {}, beginPath() {},
    moveTo() {}, lineTo(x,y) { lines.push([x,y]); }, stroke() {}, rect() {}, clip() {},
    ellipse(x,y,rx,ry) { rings.push([x,y,rx,ry]); }, arc() {}, fill() {},
  };
  paintRain(ctx,id,time,1600,900,[0,0,1,1]);
  return { lines, rings };
}

test('Kyoto draws open wave fragments instead of closed luminous ellipses', () => {
  const a = sample('kyoto-rain',0);
  const b = sample('kyoto-rain',0.04);
  assert.ok(a.lines.length > 200);
  assert.equal(a.rings.length,0);
  assert.notDeepEqual(a.lines,b.lines);
});

test('A streak ends at its own point of impact, with no drift after landing', () => {
  const first = new Float32Array(8), last = first.slice(), hit = first.slice(), next = first.slice();
  let followed = 0;
  for (let i=0; i<750; i++) {
    for (let f=1; f<100; f++) {
      const t = f/60;
      if (!sampleDrop(hit,0,i,t) || hit[4]<0 || hit[4]>0.05) continue;
      if (!sampleDrop(last,0,i,t-1/60) || last[4]>=0) continue;
      assert.ok(sampleDrop(first,0,i,t-2/60) && first[4]<0);
      assert.ok(first[1]<last[1] && last[1]<=hit[1]);
      assert.ok(hit[1]-last[1] <= last[1]-first[1]+0.002);
      assert.ok(Math.abs(last[0] - (hit[1]-last[1])*last[5] - hit[0])<0.002);
      assert.ok(sampleDrop(next,0,i,t+0.2));
      assert.deepEqual(next.subarray(0,2),hit.subarray(0,2));
      assert.ok(next[2]>hit[2] && next[6]<hit[6]);
      assert.equal(sampleDrop(next,0,i,t+0.96),false);
      followed++;
      break;
    }
  }
  assert.ok(followed>200);
});

test('Both renderers use stable, foreshortened wakes below the bank and rocks', () => {
  const data = newPondBuffer();
  const frame = [0,0,1,1];
  const n = pondFrame(data,13.39,frame);
  let drops=0, far=0, near=0;
  for (let k=0; k<n; k+=8) {
    const [x,y,rx,ry,age] = data.slice(k,k+5);
    if (age<0) { drops++; continue; }
    assert.ok(y>=shore(x)-0.001);
    assert.ok(ry<0.18*rx && ry>0);
    if (y>865) { assert.ok(ry/rx>0.15); near++; }
    if (y<665) { assert.ok(ry/rx<0.12); far++; }
  }
  assert.ok(drops>200 && far>20 && near>20);
  const replay = newPondBuffer();
  pondFrame(replay,4.9,frame);
  assert.equal(pondFrame(replay,13.39,frame),n);
  assert.deepEqual(replay.slice(0,n),data.slice(0,n));
});

test('Cropped touch and note events land in the pond and expire independently', () => {
  const frame = [0.5,0,0.5,1];
  const out = newPondBuffer();
  const n = pondFrame(out,2,frame);
  const e = {x:0.5,y:0.1,ageSec:0.35,strength:1};
  assert.equal(pondFrame(out,2,frame,[e],[e]),n+16);
  assert.equal(out[n],1254);
  assert.ok(out[n+1]>shore(out[n]));
  e.ageSec=1.62;
  assert.equal(pondFrame(out,2,frame,[e],[e]),n+8);
  e.ageSec=2.0;
  assert.equal(pondFrame(out,2,frame,[e],[e]),n);
});

test('Window beads slide vertically and leave curved trails', () => {
  const a = sample('neotokyo-glass',0.4);
  const b = sample('neotokyo-glass',0.6);
  assert.ok(a.rings.every(([, ,rx,ry]) => ry>rx));
  assert.ok(a.lines.length > a.rings.length);
  assert.ok(a.rings.filter((pt,i) => b.rings[i][1] > pt[1]).length > 30);
});
