import test from 'node:test';
import assert from 'node:assert/strict';

import {
  WORLD_SCENES,
  WORLD_SCENE_IDS,
  getWorldScene,
  RippleRingBuffer,
  BloomRingBuffer,
  VERTEX_SHADER_GLSL,
  FRAGMENT_SHADER_GLSL,
  SCENE_FRAGMENT_SHADERS,
  LivingWorldRenderer
} from '../src/worlds/webgl-scenes.mjs';

import {
  CIRCADIAN_PRESETS,
  CIRCADIAN_PRESET_MAP,
  getLocalMinutesOfDay,
  computeCircadianProfile,
  CircadianSkyController
} from '../src/worlds/circadian-sky.mjs';

import {
  STARDUST_PARTICLE_CAPACITY,
  STARDUST_RIBBON_CAPACITY,
  StardustTrailRenderer
} from '../src/worlds/stardust-trail.mjs';

import {
  BREATH_PATTERNS,
  getBreathPattern,
  computeBreathState,
  renderBreathingOrb,
  buildBreathingRosetteSVG,
  BreathingPetalRenderer
} from '../src/worlds/breathing-geometry.mjs';

import {
  POSTCARD_WIDTH,
  POSTCARD_HEIGHT,
  POSTCARD_EDITION_IMPRINT,
  wrapPostcardQuote,
  normalizeConstellationChannels,
  composeSonicPostcard
} from '../src/worlds/postcard-renderer.mjs';

function createMockCanvas2D(width = 1440, height = 900) {
  const ops = [];
  const gradientStub = {
    addColorStop(offset, color) {
      ops.push({ type: 'colorStop', offset, color });
    }
  };
  const ctx2d = {
    fillStyle: '#000',
    strokeStyle: '#fff',
    lineWidth: 1,
    lineCap: 'butt',
    font: '14px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    save() { ops.push({ type: 'save' }); },
    restore() { ops.push({ type: 'restore' }); },
    scale(sx, sy) { ops.push({ type: 'scale', sx, sy }); },
    clearRect(x, y, w, h) { ops.push({ type: 'clearRect', x, y, w, h }); },
    fillRect(x, y, w, h) { ops.push({ type: 'fillRect', x, y, w, h, fillStyle: this.fillStyle }); },
    beginPath() { ops.push({ type: 'beginPath' }); },
    closePath() { ops.push({ type: 'closePath' }); },
    moveTo(x, y) { ops.push({ type: 'moveTo', x, y }); },
    lineTo(x, y) { ops.push({ type: 'lineTo', x, y }); },
    quadraticCurveTo(cpx, cpy, x, y) { ops.push({ type: 'quad', cpx, cpy, x, y }); },
    roundRect(x, y, w, h, r) { ops.push({ type: 'roundRect', x, y, w, h, r }); },
    arc(x, y, r, s, e) { ops.push({ type: 'arc', x, y, r, s, e }); },
    fill() { ops.push({ type: 'fill' }); },
    stroke() { ops.push({ type: 'stroke' }); },
    clip() { ops.push({ type: 'clip' }); },
    translate(x, y) { ops.push({ type: 'translate', x, y }); },
    drawImage(...args) { ops.push({ type: 'drawImage', args }); },
    fillText(text, x, y) { ops.push({ type: 'fillText', text: String(text), x, y }); },
    measureText(text) {
      const str = String(text);
      let units = 0;
      for (const ch of str) {
        units += ch.charCodeAt(0) > 127 ? 18 : 9.5;
      }
      return { width: units };
    },
    createLinearGradient() { return gradientStub; },
    createRadialGradient() { return gradientStub; }
  };

  return {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    ops,
    ctx2d,
    getContext(kind) {
      if (kind === '2d') return ctx2d;
      return null;
    },
    toDataURL(mime = 'image/png') {
      return `data:${mime};base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==`;
    }
  };
}

function createMockWebGL2Canvas(width = 1440, height = 900) {
  const drawCalls = [];
  const uniformValues = new Map();
  const gl = {
    VERTEX_SHADER: 0x8B31,
    FRAGMENT_SHADER: 0x8B30,
    COMPILE_STATUS: 0x8B81,
    LINK_STATUS: 0x8B82,
    TRIANGLES: 0x0004,
    createShader(type) { return { type }; },
    shaderSource(shader, src) { shader.src = src; },
    compileShader(shader) { shader.compiled = true; },
    getShaderParameter() { return true; },
    getShaderInfoLog() { return ''; },
    deleteShader() {},
    createProgram() { return { linked: false }; },
    attachShader() {},
    linkProgram(prog) { prog.linked = true; },
    getProgramParameter() { return true; },
    getProgramInfoLog() { return ''; },
    deleteProgram() {},
    createVertexArray() { return { vao: true }; },
    bindVertexArray() {},
    deleteVertexArray() {},
    getUniformLocation(_prog, name) { return name; },
    viewport(x, y, w, h) { drawCalls.push({ op: 'viewport', x, y, w, h }); },
    useProgram() {},
    uniform2f(loc, a, b) { uniformValues.set(loc, [a, b]); },
    uniform3f(loc, a, b, c) { uniformValues.set(loc, [a, b, c]); },
    uniform3fv(loc, arr) { uniformValues.set(loc, Float32Array.from(arr)); },
    uniform1f(loc, a) { uniformValues.set(loc, a); },
    uniform1i(loc, a) { uniformValues.set(loc, a); },
    uniform4fv(loc, arr) { uniformValues.set(loc, Float32Array.from(arr)); },
    drawArrays(mode, first, count) { drawCalls.push({ op: 'drawArrays', mode, first, count }); }
  };

  return {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    drawCalls,
    uniformValues,
    getContext(kind) {
      if (kind === 'webgl2') return gl;
      return null;
    }
  };
}

test('WORLD_SCENES metadata completeness and GLSL ES 3.00 contract', () => {
  const expectedIds = [
    'kyoto-rain',
    'aurora-fjord',
    'abyssal-glow',
    'golden-coast',
    'alpine-hearth',
    'neotokyo-glass',
    'garden-eaves',
    'mountain-cat'
  ];

  assert.equal(WORLD_SCENES.length, 8);
  assert.deepEqual(WORLD_SCENE_IDS, expectedIds);

  const hexColorRe = /^#[0-9a-fA-F]{6}$/;
  WORLD_SCENES.forEach((scene, idx) => {
    assert.equal(scene.id, expectedIds[idx]);
    assert.equal(scene.index, idx);
    assert.ok(scene.shortTitle.length >= 4);
    assert.ok(scene.title.includes('·'));
    assert.ok(scene.enTitle.length > 5);
    assert.ok(scene.subtitle.length > 8);
    assert.ok(scene.moodTag.length >= 2);
    assert.ok(scene.locationLabel.length > 5);
    assert.ok(['zen', 'lofi', 'cosmos', 'off'].includes(scene.defaultMusicMood));
    for (const key of ['bgDark', 'bgLight', 'horizonDark', 'horizonLight', 'accent', 'secondary', 'glow', 'water']) {
      assert.match(scene.palette[key], hexColorRe, `${scene.id}.palette.${key} must be #RRGGBB`);
    }
  });

  assert.equal(getWorldScene('aurora-fjord').index, 1);
  assert.equal(getWorldScene('non-existent-world').id, 'kyoto-rain');

  assert.ok(VERTEX_SHADER_GLSL.startsWith('#version 300 es\n'));
  assert.ok(FRAGMENT_SHADER_GLSL.startsWith('#version 300 es\n'));
  for (const uniformName of [
    'u_resolution',
    'u_time',
    'u_sceneFrom',
    'u_sceneTo',
    'u_transition',
    'u_pointer',
    'u_ripples[8]',
    'u_blooms[6]',
    'u_bass',
    'u_mid',
    'u_high',
    'u_daylight',
    'u_skyTint',
    'u_nightFactor',
    'u_sleepDim'
  ]) {
    assert.ok(FRAGMENT_SHADER_GLSL.includes(uniformName), `Missing GLSL uniform ${uniformName}`);
  }
});

test('RippleRingBuffer 8-slot circular eviction, UV Y-flip, and maxAge expiration', () => {
  const ring = new RippleRingBuffer(8, 4.0);

  for (let i = 0; i < 8; i += 1) {
    ring.push(i / 10, 0.25, 1.0, i * 0.1);
  }
  let active = ring.getActive(1.0);
  assert.equal(active.length, 8);
  assert.equal(active[0].seq, 0);
  assert.equal(active[7].seq, 7);

  // Push 3 more ripples -> oldest seq 0, 1, 2 must be evicted in ring order
  ring.push(0.81, 0.2, 1.0, 1.1);
  ring.push(0.82, 0.3, 1.0, 1.2);
  ring.push(0.83, 0.4, 1.0, 1.3);

  active = ring.getActive(1.5);
  assert.equal(active.length, 8);
  assert.deepEqual(
    active.map((r) => r.seq),
    [3, 4, 5, 6, 7, 8, 9, 10]
  );

  // Verify uniform buffer layout (x, 1 - y, age, decayedStrength)
  const buf = ring.toUniformArray(1.5);
  assert.equal(buf.length, 32);
  // Slot 0 holds seq 8 (x=0.81, y=0.2 -> glY=0.8, birth=1.1 -> age=0.4)
  assert.ok(Math.abs(buf[0] - 0.81) < 1e-5);
  assert.ok(Math.abs(buf[1] - 0.80) < 1e-5);
  assert.ok(Math.abs(buf[2] - 0.40) < 1e-5);
  assert.ok(buf[3] > 0.85 && buf[3] < 1.0);

  // Advance beyond maxAge (4.0s) -> all ripples expire cleanly
  const expired = ring.getActive(10.0);
  assert.equal(expired.length, 0);
  const expiredBuf = ring.toUniformArray(10.0);
  for (let slot = 0; slot < 8; slot += 1) {
    assert.equal(expiredBuf[slot * 4 + 3], 0);
  }
});

test('LivingWorldRenderer 1.8s dual-scene crossfade, reduced-motion pacing, WebGL2 & Canvas2D safety', () => {
  // 1. Pure headless (null canvas) safety
  const headless = new LivingWorldRenderer(null, { worldId: 'kyoto-rain' });
  assert.equal(headless.getState().backend, 'headless');
  headless.addRipple(0.4, 0.6, 1.0);
  headless.setAudioReactive({ low: 0.7, mid: 0.5, high: 0.4 });
  headless.renderFrame(16.67);
  assert.equal(headless.getState().activeRipples, 1);

  // 2. WebGL2 backend + 1.8s dual-scene crossfade + reduced-motion 85% slowdown
  const glCanvas = createMockWebGL2Canvas(1920, 1080);
  const glRenderer = new LivingWorldRenderer(glCanvas, {
    worldId: 'kyoto-rain',
    theme: 'dark',
    reducedMotion: false
  });
  assert.equal(glRenderer.getState().backend, 'webgl2');

  glRenderer.setWorld('neotokyo-glass');
  assert.equal(glRenderer.getState().fromWorldId, 'kyoto-rain');
  assert.equal(glRenderer.getState().worldId, 'neotokyo-glass');
  assert.equal(glRenderer.getState().transitionProgress, 0);
  assert.equal(glRenderer.getState().isTransitioning, true);

  // Step 18 frames of 0.05s = 0.90s -> halfway through 1.8s crossfade
  for (let i = 0; i < 18; i += 1) {
    glRenderer.stepState(0.05);
  }
  assert.ok(Math.abs(glRenderer.getState().transitionProgress - 0.5) < 1e-3);
  assert.equal(glRenderer.getState().isTransitioning, true);

  // Step remaining 0.90s -> completes 1.8s crossfade cleanly
  for (let i = 0; i < 18; i += 1) {
    glRenderer.stepState(0.05);
  }
  assert.equal(glRenderer.getState().transitionProgress, 1);
  assert.equal(glRenderer.getState().isTransitioning, false);
  assert.equal(glRenderer.getState().fromWorldId, 'neotokyo-glass');

  // Verify prefers-reduced-motion slows shader time velocity by 85% (0.15x)
  const tBefore = glRenderer.shaderTimeSec;
  glRenderer.setReducedMotion(true);
  for (let i = 0; i < 20; i += 1) {
    glRenderer.stepState(0.05); // 1.0s wall clock
  }
  const shaderDelta = glRenderer.shaderTimeSec - tBefore;
  assert.ok(Math.abs(shaderDelta - 0.15) < 1e-6);

  glRenderer.setTheme('light', true);
  glRenderer.renderFrame(100);
  assert.equal(glCanvas.uniformValues.get('u_daylight'), 1.0);
  assert.ok(glCanvas.drawCalls.some((c) => c.op === 'drawArrays' && c.count === 3));
  glRenderer.destroy();

  // 3. Canvas2D procedural fallback across all 8 worlds
  const c2d = createMockCanvas2D(1440, 900);
  const fallbackRenderer = new LivingWorldRenderer(c2d, { worldId: 'kyoto-rain', forceCanvas2D: true });
  assert.equal(fallbackRenderer.getState().backend, 'canvas2d');
  for (const id of WORLD_SCENE_IDS) {
    fallbackRenderer.setWorld(id);
    fallbackRenderer.stepState(0.4);
    fallbackRenderer.renderFrame();
  }
  assert.ok(c2d.ops.length > 50);
  fallbackRenderer.destroy();
});

test('computeBreathState exact phase timing and C1 continuity across all 3 wellness patterns', () => {
  assert.equal(BREATH_PATTERNS.length, 3);
  assert.equal(getBreathPattern('relax-478').cycleDurationSec, 19);
  assert.equal(getBreathPattern('box-4444').cycleDurationSec, 16);
  assert.equal(getBreathPattern('coherent-55').cycleDurationSec, 11);

  // 1. Exact phase boundaries for 4-7-8 ('relax-478': 4s inhale, 7s hold1, 8s exhale, 19s cycle)
  const r0 = computeBreathState('relax-478', 0);
  assert.equal(r0.phase, 'inhale');
  assert.equal(r0.cycleCount, 0);
  assert.equal(r0.secondsLeft, 4);

  const rMidIn = computeBreathState('relax-478', 2.0);
  assert.equal(rMidIn.phase, 'inhale');
  assert.ok(Math.abs(rMidIn.progress - 0.5) < 1e-6);

  const rHold = computeBreathState('relax-478', 4.0);
  assert.equal(rHold.phase, 'hold1');
  assert.equal(rHold.secondsLeft, 7);

  const rExhale = computeBreathState('relax-478', 11.0);
  assert.equal(rExhale.phase, 'exhale');
  assert.equal(rExhale.secondsLeft, 8);

  const rNextCycle = computeBreathState('relax-478', 19.5);
  assert.equal(rNextCycle.phase, 'inhale');
  assert.equal(rNextCycle.cycleCount, 1);
  assert.ok(Math.abs(rNextCycle.secondsLeft - 3.5) < 1e-6);

  // 2. Exact phase boundaries for 4-4-4-4 ('box-4444')
  assert.equal(computeBreathState('box-4444', 1.0).phase, 'inhale');
  assert.equal(computeBreathState('box-4444', 5.0).phase, 'hold1');
  assert.equal(computeBreathState('box-4444', 9.0).phase, 'exhale');
  assert.equal(computeBreathState('box-4444', 13.0).phase, 'hold2');
  assert.equal(computeBreathState('box-4444', 16.2).cycleCount, 1);

  // 3. Exact phase boundaries for 5.5-5.5 ('coherent-55')
  assert.equal(computeBreathState('coherent-55', 0).phase, 'inhale');
  assert.equal(computeBreathState('coherent-55', 5.49).phase, 'inhale');
  assert.equal(computeBreathState('coherent-55', 5.51).phase, 'exhale');
  assert.equal(computeBreathState('coherent-55', 11.0).cycleCount, 1);

  // 4. Continuity sweep across 2 full cycles for every pattern (zero sudden jumps)
  const dt = 0.02;
  for (const pattern of BREATH_PATTERNS) {
    let prev = computeBreathState(pattern.id, 0);
    const maxTime = pattern.cycleDurationSec * 2 + 0.5;
    for (let t = dt; t <= maxTime; t += dt) {
      const curr = computeBreathState(pattern.id, t);
      assert.ok(
        Math.abs(curr.scale - prev.scale) < 0.025,
        `Scale jump in ${pattern.id} at t=${t.toFixed(2)}: ${prev.scale} -> ${curr.scale}`
      );
      assert.ok(
        Math.abs(curr.petalSpread - prev.petalSpread) < 0.03,
        `PetalSpread jump in ${pattern.id} at t=${t.toFixed(2)}`
      );
      assert.ok(
        Math.abs(curr.glowAlpha - prev.glowAlpha) < 0.03,
        `GlowAlpha jump in ${pattern.id} at t=${t.toFixed(2)}`
      );
      assert.ok(
        Math.abs(curr.rotationRad - prev.rotationRad) < 0.03,
        `Rotation jump in ${pattern.id} at t=${t.toFixed(2)}`
      );
      prev = curr;
    }
  }
});

test('renderBreathingOrb, SVG builder, and BreathingPetalRenderer phase transitions', () => {
  assert.equal(renderBreathingOrb(null, null), false);

  const mockCanvas = createMockCanvas2D(320, 320);
  const state = computeBreathState('box-4444', 3.2);
  assert.equal(renderBreathingOrb(mockCanvas, state, 'dark'), true);
  assert.equal(renderBreathingOrb(mockCanvas, state, 'light'), true);

  const svg = buildBreathingRosetteSVG(state, 'dark', 280);
  assert.ok(svg.startsWith('<svg'));
  assert.equal((svg.match(/<circle /g) || []).length, 8);

  const transitions = [];
  const controller = new BreathingPetalRenderer(mockCanvas, {
    patternId: 'box-4444',
    theme: 'dark',
    onPhaseChange(next, prev) {
      transitions.push(`${prev}->${next}`);
    }
  });
  controller.renderAt(1.0);
  controller.renderAt(4.5);
  controller.renderAt(8.5);
  controller.renderAt(12.5);
  assert.deepEqual(transitions, ['inhale->hold1', 'hold1->exhale', 'exhale->hold2']);
  controller.destroy();
});

test('composeSonicPostcard 1600x1000 Retina layout, constellation channels, and zero-clipping quote wrap', () => {
  // Quote wrapping obeys line limits and punctuation rules
  const longQuote = '在深夜的雨滴、松风与微光之间，放下匆忙的日程表，听见呼吸与内心的回响，把此刻的宁静装进一张声音明信片。'.repeat(3);
  const lines = wrapPostcardQuote(longQuote, { maxLines: 6, maxUnitsPerLine: 18 });
  assert.equal(lines.length, 6);
  assert.ok(lines[5].endsWith('…'));
  for (const line of lines) {
    assert.ok(!/^[，。！？、；：]/.test(line), `Line started with forbidden punctuation: ${line}`);
  }

  // Normalize constellation channels supports object maps and SpatialAudioEngine getActiveConstellation() arrays
  const normalized = normalizeConstellationChannels({ rain: 0.9, hearth: { level: 0.5, muted: true }, chime: 0.4 }, 'kyoto-rain');
  assert.equal(normalized.length, 6);
  assert.equal(normalized.find((c) => c.id === 'rain').level, 0.9);
  assert.equal(normalized.find((c) => c.id === 'hearth').level, 0);
  assert.equal(normalized.find((c) => c.id === 'chime').level, 0.4);

  const fromActiveArray = normalizeConstellationChannels([
    { id: 'rain', effectiveLevel: 0.74, level: 0.74, shortLabel: '檐下细雨' },
    { id: 'chime', effectiveLevel: 0.41, level: 0.41, shortLabel: '风铃泛音' }
  ], 'kyoto-rain');
  assert.equal(fromActiveArray.find((c) => c.id === 'rain').level, 0.74);
  assert.equal(fromActiveArray.find((c) => c.id === 'rain').label, '细雨');
  assert.equal(fromActiveArray.find((c) => c.id === 'wind').level, 0);
  assert.equal(fromActiveArray.find((c) => c.id === 'chime').level, 0.41);

  // Headless call without DOM canvas still succeeds safely
  const headlessCard = composeSonicPostcard({ worldId: 'aurora-fjord', focusMinutes: 45 });
  assert.equal(headlessCard.width, POSTCARD_WIDTH);
  assert.equal(headlessCard.height, POSTCARD_HEIGHT);
  assert.equal(headlessCard.width, 1600);
  assert.equal(headlessCard.height, 1000);

  // Full 2D Canvas render with live worldCanvas capture in both dark & light themes
  const sourceWorldCanvas = createMockCanvas2D(1920, 1080);
  const targetCanvas = createMockCanvas2D(400, 300);

  const darkCard = composeSonicPostcard({
    targetCanvas,
    worldCanvas: sourceWorldCanvas,
    worldId: 'golden-coast',
    theme: 'dark',
    quote: '暮色漫过海岸线时，专注自然发生。',
    focusMinutes: 65,
    musicMoodLabel: '落日爵士 · Lo-Fi',
    channels: { tide: 0.78, wind: 0.45, vinyl: 0.62, chime: 0.30 },
    timestamp: new Date('2026-12-27T21:30:00')
  });

  assert.equal(darkCard.width, 1600);
  assert.equal(darkCard.height, 1000);
  assert.equal(targetCanvas.width, 1600);
  assert.equal(targetCanvas.height, 1000);
  assert.ok(darkCard.dataUrl.startsWith('data:image/png;base64,'));
  assert.equal(darkCard.meta.capturedLiveCanvas, true);
  assert.equal(darkCard.meta.focusMinutes, 65);

  // Ensure every rendered text operation falls strictly inside the 1600x1000 frame bounds
  const textOps = targetCanvas.ops.filter((op) => op.type === 'fillText');
  assert.ok(textOps.length >= 18);
  for (const op of textOps) {
    assert.ok(op.x >= 40 && op.x <= 1560, `Text X out of matte safe area: ${op.x} (${op.text})`);
    assert.ok(op.y >= 40 && op.y <= 960, `Text Y out of matte safe area: ${op.y} (${op.text})`);
  }

  // Light Mist Ivory theme with procedural artwork fallback (no sourceWorldCanvas)
  const lightCanvas = createMockCanvas2D(1600, 1000);
  const lightCard = composeSonicPostcard({
    targetCanvas: lightCanvas,
    worldId: 'alpine-hearth',
    theme: 'light',
    quote: '雪落无声，炉火正暖。',
    focusMinutes: 30
  });
  assert.equal(lightCard.meta.theme, 'light');
  assert.equal(lightCard.meta.capturedLiveCanvas, false);
  assert.ok(lightCard.dataUrl.startsWith('data:image/png;base64,'));
});

test('computeCircadianProfile 24h periodic closure, C1 continuity, 4 presets, and CircadianSkyController', () => {
  assert.equal(CIRCADIAN_PRESETS.length, 4);
  assert.equal(CIRCADIAN_PRESETS.dawn.minutes, 360);
  assert.equal(CIRCADIAN_PRESETS.dawn.timeText, '06:00');
  assert.equal(CIRCADIAN_PRESETS.dawn.label, '晨曦');
  assert.equal(CIRCADIAN_PRESETS.dawn.greetingPrefix, '晨曦微露');

  assert.equal(CIRCADIAN_PRESETS.noon.minutes, 750);
  assert.equal(CIRCADIAN_PRESETS.noon.timeText, '12:30');
  assert.equal(CIRCADIAN_PRESETS.noon.label, '正午');
  assert.equal(CIRCADIAN_PRESETS.noon.greetingPrefix, '正午澄明');

  assert.equal(CIRCADIAN_PRESETS.golden.minutes, 1065);
  assert.equal(CIRCADIAN_PRESETS.golden.timeText, '17:45');
  assert.equal(CIRCADIAN_PRESETS.golden.label, '暮金');
  assert.equal(CIRCADIAN_PRESETS.golden.greetingPrefix, '暮金温柔');

  assert.equal(CIRCADIAN_PRESETS.midnight.minutes, 0);
  assert.equal(CIRCADIAN_PRESETS.midnight.timeText, '00:00');
  assert.equal(CIRCADIAN_PRESETS.midnight.label, '子夜');
  assert.equal(CIRCADIAN_PRESETS.midnight.greetingPrefix, '子夜星河');
  assert.equal(CIRCADIAN_PRESET_MAP.golden.minutes, 1065);

  // Exact [0, 1440] periodic closure: 0 and 1440 must produce strictly identical profiles
  const p0 = computeCircadianProfile(0);
  const p1440 = computeCircadianProfile(1440);
  assert.deepEqual(p0, p1440);
  assert.equal(p0.phaseId, 'midnight');
  assert.equal(p0.phaseLabel, '子夜');
  assert.equal(p0.daylight, 0);
  assert.equal(p0.nightFactor, 1);
  assert.deepEqual(p0.skyTint, [0.80, 0.88, 1.15]);

  // Four cardinal circadian color-temperature checkpoints
  const pDawn = computeCircadianProfile(360);
  assert.equal(pDawn.timeText, '06:00');
  assert.equal(pDawn.phaseId, 'dawn');
  assert.equal(pDawn.phaseLabel, '晨曦');
  assert.deepEqual(pDawn.skyTint, [1.12, 0.95, 1.02]);

  const pNoon = computeCircadianProfile(750);
  assert.equal(pNoon.timeText, '12:30');
  assert.equal(pNoon.phaseId, 'noon');
  assert.equal(pNoon.phaseLabel, '正午');
  assert.equal(pNoon.daylight, 1);
  assert.equal(pNoon.nightFactor, 0);
  assert.deepEqual(pNoon.skyTint, [1.00, 1.03, 1.06]);

  const pGolden = computeCircadianProfile(1065);
  assert.equal(pGolden.timeText, '17:45');
  assert.equal(pGolden.phaseId, 'golden');
  assert.equal(pGolden.phaseLabel, '暮金');
  assert.ok(pGolden.solarWarmth > 0.9);
  assert.deepEqual(pGolden.skyTint, [1.24, 0.92, 0.74]);

  const pDusk = computeCircadianProfile(1290);
  assert.equal(pDusk.timeText, '21:30');
  assert.equal(pDusk.phaseId, 'dusk');
  assert.equal(pDusk.phaseLabel, '夜色');
  assert.ok(pDusk.trackGradientCss.startsWith('linear-gradient('));

  // Full 24h C0 & C1 continuity sweep across [0, 1440] including midnight wraparound
  const h = 0.5;
  let prevSlopeDaylight = (computeCircadianProfile(0).daylight - computeCircadianProfile(1440 - h).daylight) / h;
  let prevSlopeTintR = (computeCircadianProfile(0).skyTint[0] - computeCircadianProfile(1440 - h).skyTint[0]) / h;

  for (let m = 0; m < 1440; m += h) {
    const a = computeCircadianProfile(m);
    const b = computeCircadianProfile(m + h);

    assert.ok(a.daylight >= 0 && a.daylight <= 1);
    assert.ok(a.nightFactor >= 0 && a.nightFactor <= 1);
    assert.ok(a.solarWarmth >= -1 && a.solarWarmth <= 1);

    const slopeDaylight = (b.daylight - a.daylight) / h;
    const slopeTintR = (b.skyTint[0] - a.skyTint[0]) / h;

    assert.ok(
      Math.abs(slopeDaylight - prevSlopeDaylight) < 0.002,
      `C1 daylight derivative kink at minute ${m}: ${prevSlopeDaylight} -> ${slopeDaylight}`
    );
    assert.ok(
      Math.abs(slopeTintR - prevSlopeTintR) < 0.002,
      `C1 skyTint[0] derivative kink at minute ${m}: ${prevSlopeTintR} -> ${slopeTintR}`
    );
    prevSlopeDaylight = slopeDaylight;
    prevSlopeTintR = slopeTintR;
  }

  // Local clock extraction & CircadianSkyController auto/manual transitions
  const sampleDate = new Date(2026, 11, 27, 17, 45, 0);
  assert.equal(getLocalMinutesOfDay(sampleDate), 1065);

  let fakeNow = new Date(2026, 11, 27, 6, 0, 0);
  const ctrl = new CircadianSkyController({
    mode: 'auto',
    nowProvider: () => fakeNow
  });
  assert.equal(ctrl.getState().mode, 'auto');
  assert.equal(ctrl.getState().minutesOfDay, 360);
  assert.equal(ctrl.getState().phaseId, 'dawn');

  ctrl.setMinutes(1065);
  assert.equal(ctrl.getState().mode, 'manual');
  assert.equal(ctrl.getState().presetId, 'golden');
  assert.equal(ctrl.getState().phaseLabel, '暮金');

  ctrl.selectPreset('noon');
  assert.equal(ctrl.getState().mode, 'manual');
  assert.equal(ctrl.getState().minutesOfDay, 750);
  assert.equal(ctrl.getState().phaseId, 'noon');

  fakeNow = new Date(2026, 11, 27, 0, 0, 0);
  ctrl.setAutoMode(true);
  assert.equal(ctrl.getState().mode, 'auto');
  assert.equal(ctrl.getState().minutesOfDay, 0);
  assert.equal(ctrl.getState().phaseId, 'midnight');
});

test('BloomRingBuffer 6-slot circular eviction, pitch modulation, and 8-world GLSL 2.0 shader contract', () => {
  const blooms = new BloomRingBuffer(6, 3.2);
  for (let i = 0; i < 6; i += 1) {
    blooms.push(0.1 + i * 0.1, 0.3, 0.5, 1.0, i * 0.1);
  }
  assert.equal(blooms.getActive(0.8).length, 6);

  // Evict slots 0 and 1 with low vs high pitchNorm
  blooms.push(0.25, 0.20, 0.0, 1.0, 1.0);
  blooms.push(0.75, 0.80, 1.0, 1.0, 1.0);

  const active = blooms.getActive(1.2);
  assert.equal(active.length, 6);
  assert.deepEqual(active.map((b) => b.seq), [2, 3, 4, 5, 6, 7]);

  const uBuf = blooms.toUniformArray(1.0);
  assert.equal(uBuf.length, 24);
  // Slot 0 (seq 6): x=0.25, y=0.20 -> glY=0.80, age=0, pitchNorm=0.0 -> w=0.85
  assert.ok(Math.abs(uBuf[0] - 0.25) < 1e-5);
  assert.ok(Math.abs(uBuf[1] - 0.80) < 1e-5);
  assert.ok(Math.abs(uBuf[2] - 0.0) < 1e-5);
  assert.ok(Math.abs(uBuf[3] - 0.85) < 1e-5);
  // Slot 1 (seq 7): x=0.75, y=0.80 -> glY=0.20, age=0, pitchNorm=1.0 -> w=1.15
  assert.ok(Math.abs(uBuf[4] - 0.75) < 1e-5);
  assert.ok(Math.abs(uBuf[5] - 0.20) < 1e-5);
  assert.ok(Math.abs(uBuf[7] - 1.15) < 1e-5);

  // Expire cleanly after maxAgeSec (3.2s)
  assert.equal(blooms.getActive(5.0).length, 0);
  const expired = blooms.toUniformArray(5.0);
  for (let i = 0; i < 6; i += 1) {
    assert.equal(expired[i * 4 + 2], -1);
    assert.equal(expired[i * 4 + 3], 0);
  }

  // Verify all 8 lazy scene shaders declare 2.0 uniforms & distinct evalWorldHarmoniaBloom functions
  assert.equal(SCENE_FRAGMENT_SHADERS.length, 8);
  const bloomBodies = new Set();
  for (let idx = 0; idx < 8; idx += 1) {
    const src = SCENE_FRAGMENT_SHADERS[idx];
    assert.ok(src.startsWith('#version 300 es\n'));
    assert.ok(src.includes('uniform vec4 u_blooms[6];'));
    assert.ok(src.includes('uniform vec3 u_skyTint;'));
    assert.ok(src.includes('uniform float u_nightFactor;'));
    assert.ok(src.includes('uniform float u_sleepDim;'));
    assert.ok(src.includes('evalWorldHarmoniaBloom(uv, aspect, u_time)'));

    const match = src.match(/vec3 evalWorldHarmoniaBloom[\s\S]*?vec3 renderScene/);
    assert.ok(match, `Scene ${idx} must define evalWorldHarmoniaBloom before renderScene`);
    bloomBodies.add(match[0]);
  }
  assert.equal(bloomBodies.size, 8, 'All 8 worlds must feature unique Harmonia bloom shaders');
});

test('StardustTrailRenderer 128-slot particle pool, 22-node Bezier ribbon, and prefers-reduced-motion restraint', () => {
  const canvas = createMockCanvas2D(1440, 900);
  const palette = WORLD_SCENES[0].palette;
  const trail = new StardustTrailRenderer(canvas, { reducedMotion: false });

  assert.equal(STARDUST_PARTICLE_CAPACITY, 128);
  assert.equal(STARDUST_RIBBON_CAPACITY, 22);
  assert.deepEqual(trail.getState(), {
    activeParticles: 0,
    ribbonNodes: 0,
    ribbonSegments: 0,
    spritesReady: false,
    reducedMotion: false
  });

  // Sweep pointer across 30 positions -> ribbon caps at 22, particles stay bounded <= 128
  for (let i = 0; i < 30; i += 1) {
    trail.recordPointer(0.1 + i * 0.025, 0.2 + Math.sin(i * 0.3) * 0.15, palette);
  }
  const midState = trail.getState();
  assert.equal(midState.ribbonNodes, 22);
  assert.ok(midState.activeParticles > 20 && midState.activeParticles <= 128);

  // Trigger Harmonia bursts across worlds -> fixed pool wraps cleanly without exceeding 128
  for (const worldId of WORLD_SCENE_IDS) {
    trail.spawnHarmoniaBurst(0.5, 0.5, getWorldScene(worldId).palette, worldId);
  }
  assert.ok(trail.getState().activeParticles <= 128);

  // Step frames and render Bezier curves + pre-baked 64x64 Gaussian radial glow sprites
  const spriteTrail = new StardustTrailRenderer(canvas, {
    reducedMotion: false,
    createSpriteCanvas: (w, h) => createMockCanvas2D(w, h)
  });
  for (let i = 0; i < 8; i += 1) {
    spriteTrail.recordPointer(0.20 + i * 0.02, 0.30 + i * 0.015, palette);
  }
  // Large jump (> 140px) triggers automatic stroke break without connecting cross-screen line
  spriteTrail.recordPointer(0.82, 0.74, palette);
  spriteTrail.recordPointer(0.84, 0.76, palette);
  assert.equal(spriteTrail.getState().spritesReady, true);
  assert.equal(spriteTrail.getState().ribbonSegments, 2);
  spriteTrail.spawnHarmoniaBurst(0.5, 0.5, palette, 'kyoto-rain');

  canvas.ops.length = 0;
  spriteTrail.stepAndRender(1 / 60);
  assert.ok(canvas.ops.some((op) => op.type === 'quad'), 'Expected quadratic Bezier ribbon draw ops');
  assert.ok(canvas.ops.some((op) => op.type === 'drawImage'), 'Expected pre-baked Gaussian sprite drawImage ops');
  spriteTrail.destroy();

  // Also step headless/gradient fallback trail
  trail.stepAndRender(1 / 60);

  // Advance past max particle & ribbon lifetime -> decays cleanly to zero active entities
  for (let step = 0; step < 30; step += 1) {
    trail.stepAndRender(0.08);
  }
  assert.equal(trail.getState().activeParticles, 0);
  assert.equal(trail.getState().ribbonNodes, 0);

  // Strict prefers-reduced-motion compliance: halts high-frequency particle spraying
  trail.setReducedMotion(true);
  assert.equal(trail.getState().reducedMotion, true);
  trail.recordPointer(0.2, 0.3, palette);
  trail.recordPointer(0.6, 0.7, palette);
  trail.spawnHarmoniaBurst(0.5, 0.5, palette, 'kyoto-rain');
  trail.stepAndRender(1 / 60);
  assert.equal(trail.getState().activeParticles, 0);
  assert.equal(trail.getState().ribbonNodes, 0);
  trail.destroy();
});

test('LivingWorldRenderer 2.0 circadian tint, Harmonia blooms, sleep brightness fade-to-zero, and Postcard 2.0', () => {
  const glCanvas = createMockWebGL2Canvas(1440, 900);
  const renderer = new LivingWorldRenderer(glCanvas, { worldId: 'aurora-fjord', reducedMotion: false });

  const goldenProfile = computeCircadianProfile(1065);
  renderer.setCircadianProfile(goldenProfile, true);
  renderer.addHarmoniaBloom(0.42, 0.36, 0.8, 1.0);
  renderer.renderFrame(16.67);

  const st = renderer.getState();
  assert.equal(st.activeBlooms, 1);
  assert.deepEqual(st.skyTint, [1.24, 0.92, 0.74]);
  assert.equal(st.sleepBrightness, 1);

  assert.deepEqual(glCanvas.uniformValues.get('u_skyTint'), [1.24, 0.92, 0.74]);
  assert.equal(glCanvas.uniformValues.get('u_sleepDim'), 1);
  const glBlooms = glCanvas.uniformValues.get('u_blooms[0]');
  assert.equal(glBlooms.length, 24);
  assert.ok(glBlooms[3] > 0.9);

  // Switching worlds automatically clears residual Harmonia blooms
  renderer.setWorld('kyoto-rain');
  assert.equal(renderer.getState().activeBlooms, 0);

  // Sleep Fade-Out brightness reaches exact 0.0
  renderer.setSleepBrightness(0, true);
  renderer.renderFrame(33.34);
  assert.equal(renderer.getState().sleepBrightness, 0);
  assert.equal(glCanvas.uniformValues.get('u_sleepDim'), 0);
  renderer.destroy();

  // Canvas2D fallback renders all 8 world blooms and fades to pure black (#000000) at sleepBrightness = 0
  const c2d = createMockCanvas2D(1280, 800);
  const fallback = new LivingWorldRenderer(c2d, { worldId: 'kyoto-rain', forceCanvas2D: true });
  for (const worldId of WORLD_SCENE_IDS) {
    fallback.setWorld(worldId, { immediate: true });
    fallback.addHarmoniaBloom(0.5, 0.5, 0.6, 1.0);
    fallback.renderFrame();
  }
  c2d.ops.length = 0;
  fallback.setSleepBrightness(0, true);
  fallback.renderFrame();
  assert.ok(c2d.ops.some((op) => op.type === 'fillRect' && op.fillStyle === '#000000'));
  fallback.destroy();

  // Postcard 2.0: Spatial Instrument Edition imprint, stardustCanvas overlay, and circadian moment pill
  const worldCanvas = createMockCanvas2D(1920, 1080);
  const stardustCanvas = createMockCanvas2D(1920, 1080);
  const targetCanvas = createMockCanvas2D(1600, 1000);

  const card2 = composeSonicPostcard({
    targetCanvas,
    worldCanvas,
    stardustCanvas,
    worldId: 'neotokyo-glass',
    theme: 'dark',
    circadianProfile: goldenProfile,
    quote: '指尖抚过微雨夜窗，城市霓虹化作温柔和弦。',
    focusMinutes: 50,
    timestamp: new Date(2026, 11, 27, 17, 45)
  });

  assert.equal(card2.meta.edition, '2.0');
  assert.equal(card2.meta.capturedLiveCanvas, true);
  assert.equal(card2.meta.capturedStardustCanvas, true);
  assert.equal(card2.meta.circadianLabel, '暮金 · 17:45');

  const drawImageOps = targetCanvas.ops.filter((op) => op.type === 'drawImage');
  assert.equal(drawImageOps.length, 2, 'Expected both worldCanvas and stardustCanvas composited into viewfinder');

  const textOps = targetCanvas.ops.filter((op) => op.type === 'fillText');
  assert.ok(textOps.some((op) => op.text === POSTCARD_EDITION_IMPRINT));
  assert.ok(textOps.some((op) => op.text.includes('暮金 · 17:45')));
  for (const op of textOps) {
    assert.ok(op.x >= 40 && op.x <= 1560, `Postcard 2.0 text X out of safe bounds: ${op.x} (${op.text})`);
    assert.ok(op.y >= 40 && op.y <= 960, `Postcard 2.0 text Y out of safe bounds: ${op.y} (${op.text})`);
  }
});
