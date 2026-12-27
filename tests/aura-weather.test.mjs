import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paintRain } from '../src/worlds/rain-2d.mjs';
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
    globalAlpha: 1, save() {}, restore() {}, translate() {}, beginPath() {},
    moveTo() {}, lineTo(x,y) { lines.push([x,y]); }, stroke() {}, rect() {}, clip() {},
    ellipse(x,y,rx,ry) { rings.push([x,y,rx,ry]); }, arc() {}, fill() {},
  };
  paintRain(ctx,id,time,1600,900,[0,0,1,1]);
  return { lines, rings };
}

test('Kyoto streaks fall and impacts stay below the shoreline', () => {
  const a = sample('kyoto-rain',0);
  const b = sample('kyoto-rain',0.04);
  assert.ok(a.lines.length > 200);
  assert.ok(a.lines.filter((pt,i) => b.lines[i][1]>pt[1]).length > a.lines.length*0.89);
  assert.ok(a.rings.length > 30 && a.rings.every(([,y,rx,ry]) => y > 540 && ry < rx));
  assert.notDeepEqual(a.rings, b.rings);
});

test('Window beads slide vertically and leave curved trails', () => {
  const a = sample('neotokyo-glass',0.4);
  const b = sample('neotokyo-glass',0.6);
  assert.ok(a.rings.every(([, ,rx,ry]) => ry>rx));
  assert.ok(a.lines.length > a.rings.length);
  assert.ok(a.rings.filter((pt,i) => b.rings[i][1] > pt[1]).length > 30);
});
