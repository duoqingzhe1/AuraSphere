/**
 * AuraSphere · 灵境 2.0 — Generative Cinema Worlds Engine
 * 60fps WebGL2 GLSL ES 3.00 Procedural Environments + Circadian Sky + Harmonia World Blooms + Canvas2D Fallback
 */

export const WORLD_SCENES = Object.freeze([
  Object.freeze({
    id: 'kyoto-rain',
    index: 0,
    shortTitle: '京都夜雨',
    title: '京都夜雨 · 苔庭檐滴',
    enTitle: 'Kyoto Moss Garden · Night Rain',
    subtitle: '暖琥珀石灯映照深靛池水，细雨涟漪与薄雾缓行',
    moodTag: '静谧冥思',
    locationLabel: '35.0116° N · KYOTO',
    defaultMusicMood: 'zen',
    palette: Object.freeze({
      bgDark: '#08101d',
      bgLight: '#1c2c3d',
      horizonDark: '#132338',
      horizonLight: '#344e63',
      accent: '#e8a85a',
      secondary: '#4d828f',
      glow: '#f7c97e',
      water: '#0b1626'
    })
  }),
  Object.freeze({
    id: 'aurora-fjord',
    index: 1,
    shortTitle: '冰岛极光',
    title: '冰岛极光 · 午夜峡湾',
    enTitle: 'Icelandic Aurora · Midnight Fjord',
    subtitle: '祖母绿与紫罗兰极光绸缎掠过星穹与镜面峡湾',
    moodTag: '深空澄明',
    locationLabel: '64.9631° N · FJORDS',
    defaultMusicMood: 'cosmos',
    palette: Object.freeze({
      bgDark: '#050c17',
      bgLight: '#182b3d',
      horizonDark: '#0e2438',
      horizonLight: '#2f526b',
      accent: '#3ee0a8',
      secondary: '#826ef2',
      glow: '#7af5d1',
      water: '#071322'
    })
  }),
  Object.freeze({
    id: 'abyssal-glow',
    index: 2,
    shortTitle: '深海微光',
    title: '深海微光 · 水母浮游',
    enTitle: 'Abyssal Bioluminescence · Drift',
    subtitle: '幽蓝天光焦散穿透深海，微光浮游群落随和声呼吸',
    moodTag: '失重深潜',
    locationLabel: '11.3493° N · PELAGIC',
    defaultMusicMood: 'cosmos',
    palette: Object.freeze({
      bgDark: '#03101c',
      bgLight: '#102e44',
      horizonDark: '#0a2b42',
      horizonLight: '#1f5573',
      accent: '#38cbe8',
      secondary: '#437ee0',
      glow: '#8ef0ff',
      water: '#051829'
    })
  }),
  Object.freeze({
    id: 'golden-coast',
    index: 3,
    shortTitle: '落日胶片',
    title: '落日胶片 · 海岸列车',
    enTitle: 'Golden Coast · 35mm Sunset',
    subtitle: '暖金胶片暮色洒向碎金海平线，柔云与颗粒轻晃',
    moodTag: '暖阳漫游',
    locationLabel: '35.3089° N · KAMAKURA',
    defaultMusicMood: 'lofi',
    palette: Object.freeze({
      bgDark: '#1c1524',
      bgLight: '#362838',
      horizonDark: '#9e4d42',
      horizonLight: '#c46c52',
      accent: '#f29f58',
      secondary: '#d96552',
      glow: '#ffd28a',
      water: '#211929'
    })
  }),
  Object.freeze({
    id: 'alpine-hearth',
    index: 4,
    shortTitle: '雪夜壁炉',
    title: '雪夜木屋 · 壁炉暖火',
    enTitle: 'Alpine Cabin · Hearth & Snowfall',
    subtitle: '松木壁炉琥珀火光摇曳，窗外层叠散景雪花静落',
    moodTag: '围炉夜读',
    locationLabel: '46.5984° N · ENGADIN',
    defaultMusicMood: 'lofi',
    palette: Object.freeze({
      bgDark: '#120d0c',
      bgLight: '#261e1c',
      horizonDark: '#1a2638',
      horizonLight: '#384e68',
      accent: '#ec8c42',
      secondary: '#6e8fad',
      glow: '#ffc47a',
      water: '#152030'
    })
  }),
  Object.freeze({
    id: 'neotokyo-glass',
    index: 5,
    shortTitle: '微雨窗景',
    title: '微雨窗景 · 城市霓虹',
    enTitle: 'Rainy Glass · Cinema Bokeh',
    subtitle: '滑落雨滴折射窗外柔焦流光，琥珀玫瑰与青蓝交织',
    moodTag: '都市夜归',
    locationLabel: '35.6595° N · SHIBUYA',
    defaultMusicMood: 'lofi',
    palette: Object.freeze({
      bgDark: '#0a0f1a',
      bgLight: '#1c2536',
      horizonDark: '#182234',
      horizonLight: '#32445c',
      accent: '#e68a73',
      secondary: '#45a8a3',
      glow: '#f5b895',
      water: '#0e1624'
    })
  })
]);

export const WORLD_SCENE_IDS = Object.freeze(WORLD_SCENES.map((s) => s.id));

const SCENE_BY_ID = new Map(WORLD_SCENES.map((s) => [s.id, s]));

export function getWorldScene(sceneId) {
  return SCENE_BY_ID.get(sceneId) || WORLD_SCENES[0];
}

function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampRange(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
}

function cubicEaseInOut(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Deterministic 8-slot Circular Ring Buffer for interactive water & light ripples.
 * When full, the oldest slot is overwritten cleanly in ring order.
 */
export class RippleRingBuffer {
  constructor(capacity = 8, maxAgeSec = 4.2) {
    this.capacity = Math.max(1, capacity | 0);
    this.maxAgeSec = maxAgeSec > 0 ? maxAgeSec : 4.2;
    this.slots = Array.from({ length: this.capacity }, () => ({
      x: 0.5,
      y: 0.5,
      birthSec: -1000,
      strength: 0,
      seq: -1
    }));
    this.writeCursor = 0;
    this.totalPushed = 0;
  }

  push(normX, normY, strength = 1.0, nowSec = 0) {
    const slot = this.slots[this.writeCursor];
    slot.x = clamp01(normX);
    slot.y = clamp01(normY);
    slot.strength = Math.max(0.05, Math.min(2.0, Number.isFinite(strength) ? strength : 1.0));
    slot.birthSec = Number.isFinite(nowSec) ? nowSec : 0;
    slot.seq = this.totalPushed;

    const writtenIndex = this.writeCursor;
    this.writeCursor = (this.writeCursor + 1) % this.capacity;
    this.totalPushed += 1;
    return writtenIndex;
  }

  clear() {
    for (let i = 0; i < this.capacity; i += 1) {
      this.slots[i].birthSec = -1000;
      this.slots[i].strength = 0;
      this.slots[i].seq = -1;
    }
    this.writeCursor = 0;
    this.totalPushed = 0;
  }

  getActive(nowSec = 0) {
    const t = Number.isFinite(nowSec) ? nowSec : 0;
    const active = [];
    for (let i = 0; i < this.capacity; i += 1) {
      const s = this.slots[i];
      if (s.strength <= 0) continue;
      const age = t - s.birthSec;
      if (age >= 0 && age <= this.maxAgeSec) {
        active.push({
          slotIndex: i,
          x: s.x,
          y: s.y,
          ageSec: age,
          progress: age / this.maxAgeSec,
          strength: s.strength,
          seq: s.seq
        });
      }
    }
    active.sort((a, b) => a.seq - b.seq);
    return active;
  }

  toUniformArray(nowSec = 0, out = new Float32Array(this.capacity * 4)) {
    this.uniformEnd = 0;
    const t = Number.isFinite(nowSec) ? nowSec : 0;
    for (let i = 0; i < this.capacity; i += 1) {
      const s = this.slots[i];
      const base = i * 4;
      const age = t - s.birthSec;
      if (s.strength > 0 && age >= 0 && age <= this.maxAgeSec) {
        this.uniformEnd = i + 1;
        out[base] = s.x;
        out[base + 1] = 1.0 - s.y; // flip DOM top-left Y into GLSL bottom-left UV Y
        out[base + 2] = age;
        out[base + 3] = s.strength * (1.0 - age / this.maxAgeSec);
      } else {
        out[base] = 0.0;
        out[base + 1] = 0.0;
        out[base + 2] = -1.0;
        out[base + 3] = 0.0;
      }
    }
    return out;
  }
}

/**
 * Deterministic 6-slot Circular Ring Buffer for world-specific Harmonia note blooms.
 * Packs Float32Array(24) for `uniform vec4 u_blooms[6]` (xy = GLSL UV, z = ageSec, w = decayed strength * pitch modulation).
 */
export class BloomRingBuffer {
  constructor(capacity = 6, maxAgeSec = 3.2) {
    this.capacity = Math.max(1, capacity | 0);
    this.maxAgeSec = maxAgeSec > 0 ? maxAgeSec : 3.2;
    this.slots = Array.from({ length: this.capacity }, () => ({
      x: 0.5,
      y: 0.5,
      birthSec: -1000,
      strength: 0,
      pitchNorm: 0.5,
      seq: -1
    }));
    this.writeCursor = 0;
    this.totalPushed = 0;
  }

  push(normX, normY, pitchNorm = 0.5, strength = 1.0, nowSec = 0) {
    const slot = this.slots[this.writeCursor];
    slot.x = clamp01(normX);
    slot.y = clamp01(normY);
    slot.pitchNorm = clamp01(Number.isFinite(pitchNorm) ? pitchNorm : 0.5);
    slot.strength = Math.max(0.05, Math.min(2.5, Number.isFinite(strength) ? strength : 1.0));
    slot.birthSec = Number.isFinite(nowSec) ? nowSec : 0;
    slot.seq = this.totalPushed;

    const writtenIndex = this.writeCursor;
    this.writeCursor = (this.writeCursor + 1) % this.capacity;
    this.totalPushed += 1;
    return writtenIndex;
  }

  clear() {
    for (let i = 0; i < this.capacity; i += 1) {
      this.slots[i].birthSec = -1000;
      this.slots[i].strength = 0;
      this.slots[i].pitchNorm = 0.5;
      this.slots[i].seq = -1;
    }
    this.writeCursor = 0;
    this.totalPushed = 0;
  }

  getActive(nowSec = 0) {
    const t = Number.isFinite(nowSec) ? nowSec : 0;
    const active = [];
    for (let i = 0; i < this.capacity; i += 1) {
      const s = this.slots[i];
      if (s.strength <= 0) continue;
      const age = t - s.birthSec;
      if (age >= 0 && age <= this.maxAgeSec) {
        active.push({
          slotIndex: i,
          x: s.x,
          y: s.y,
          ageSec: age,
          progress: age / this.maxAgeSec,
          strength: s.strength,
          pitchNorm: s.pitchNorm,
          seq: s.seq
        });
      }
    }
    active.sort((a, b) => a.seq - b.seq);
    return active;
  }

  toUniformArray(nowSec = 0, out = new Float32Array(this.capacity * 4)) {
    this.uniformEnd = 0;
    const t = Number.isFinite(nowSec) ? nowSec : 0;
    for (let i = 0; i < this.capacity; i += 1) {
      const s = this.slots[i];
      const base = i * 4;
      const age = t - s.birthSec;
      if (s.strength > 0 && age >= 0 && age <= this.maxAgeSec) {
        const decay = 1.0 - age / this.maxAgeSec;
        const pitchFactor = 0.85 + 0.30 * s.pitchNorm;
        this.uniformEnd = i + 1;
        out[base] = s.x;
        out[base + 1] = 1.0 - s.y; // flip DOM top-left Y into GLSL bottom-left UV Y
        out[base + 2] = age;
        out[base + 3] = s.strength * decay * pitchFactor;
      } else {
        out[base] = 0.0;
        out[base + 1] = 0.0;
        out[base + 2] = -1.0;
        out[base + 3] = 0.0;
      }
    }
    return out;
  }
}

export const VERTEX_SHADER_GLSL = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 v_uv;
void main() {
  vec2 p = POS[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const COMMON_FRAGMENT_HEADER_GLSL = `#version 300 es
precision highp float;
precision highp int;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform int u_sceneFrom;
uniform int u_sceneTo;
uniform float u_transition;
uniform float u_alpha;
uniform vec2 u_pointer;
uniform int u_rippleEnd;
uniform int u_bloomEnd;
uniform vec4 u_ripples[8];
uniform vec4 u_blooms[6];
uniform float u_bass;
uniform float u_mid;
uniform float u_high;
uniform float u_daylight;
uniform vec3 u_skyTint;
uniform float u_nightFactor;
uniform float u_sleepDim;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm2(vec2 p) {
  float v = 0.6667 * noise2(p);
  p = mat2(0.80, 0.60, -0.60, 0.80) * p * 2.03 + vec2(11.7, 5.3);
  v += 0.3333 * noise2(p);
  return v;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = rot * p * 2.03 + vec2(11.7, 5.3);
    a *= 0.5;
  }
  return v;
}

vec3 acesFilm(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

vec2 evalRippleField(vec2 uv, float aspect) {
  vec2 grad = vec2(0.0);
  float ringGlow = 0.0;
  for (int i = 0; i < u_rippleEnd; i++) {
    vec4 rp = u_ripples[i];
    if (rp.w <= 0.001 || rp.z < 0.0) continue;
    vec2 diff = (uv - rp.xy) * vec2(aspect, 1.0);
    float dist = length(diff) + 1e-4;
    float front = rp.z * 0.24;
    float delta = dist - front;
    float env = exp(-abs(delta) * 30.0) * smoothstep(0.0, 0.02, dist);
    float crests = sin(delta * 135.0);
    float wave = crests * env * rp.w;
    grad += (diff / dist) * wave * 0.026;
    ringGlow += (0.5 + 0.5 * crests) * env * rp.w * 0.24;
  }
  return vec2(grad.x + grad.y, ringGlow);
}
`;

const SCENE_0_KYOTO_GLSL = `
uniform float u_lanternX;
// 0: Kyoto Night Rain · Moss Garden Fireflies & Foreshortened Pond Golden Ripples
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  vec2 par = (u_pointer - 0.5) * 0.04;
  float horizon = 0.47 + par.y * 0.22;
  float waterMask = 1.0 - smoothstep(horizon - 0.018, horizon, uv.y);

  for (int i = 0; i < u_bloomEnd; i++) {
    vec4 bm = u_blooms[i];
    if (bm.w <= 0.001 || bm.z < 0.0) continue;
    float age = bm.z;
    float amp = bm.w;

    // Anchor golden pond ripple strictly inside the foreshortened pond plane below horizon
    float waterY = min(bm.y * 0.72, horizon - 0.052);
    vec2 ellipD = vec2((uv.x - bm.x) * aspect, (uv.y - waterY) * 2.85);
    float ellipDist = length(ellipD) + 1e-4;

    float ringR = 0.016 + age * 0.068;
    float primaryRing = exp(-abs(ellipDist - ringR) * 84.0) * smoothstep(0.0, 0.012, ellipDist);
    float innerWavelet = exp(-abs(ellipDist - ringR * 0.58) * 96.0) * 0.46;
    float softPool = exp(-ellipDist * 14.5) * exp(-age * 1.25) * 0.34;
    vec3 goldRipple = vec3(1.00, 0.74, 0.34) * (primaryRing * 0.72 + innerWavelet * 0.48 + softPool) * waterMask;

    // 5 delicate moss-garden fireflies rising gracefully from the pond ripple into the night air
    float seed = bm.x * 13.7 + float(i) * 2.3;
    vec2 baseOrigin = vec2(bm.x, waterY + 0.016);
    vec2 dAir = (uv - baseOrigin) * vec2(aspect, 1.0);

    vec2 f1 = vec2(sin(age * 2.3 + seed) * 0.042, age * 0.088 + 0.014);
    vec2 f2 = vec2(cos(age * 2.8 + seed * 1.3) * 0.064 - 0.022, age * 0.118 + 0.032);
    vec2 f3 = vec2(sin(age * 2.0 - seed * 0.9) * 0.052 + 0.026, age * 0.148 + 0.022);
    vec2 f4 = vec2(cos(age * 3.1 + seed * 1.7) * 0.034 - 0.012, age * 0.066 + 0.048);
    vec2 f5 = vec2(sin(age * 2.6 + seed * 2.4) * 0.072 + 0.014, age * 0.172 + 0.010);

    float d1 = length(dAir - f1);
    float d2 = length(dAir - f2);
    float d3 = length(dAir - f3);
    float d4 = length(dAir - f4);
    float d5 = length(dAir - f5);

    float b1 = (exp(-d1 * 112.0) + exp(-d1 * 34.0) * 0.16) * (0.65 + 0.35 * sin(t * 7.2 + seed));
    float b2 = (exp(-d2 * 118.0) + exp(-d2 * 36.0) * 0.15) * (0.65 + 0.35 * cos(t * 6.6 + seed * 1.4));
    float b3 = (exp(-d3 * 115.0) + exp(-d3 * 35.0) * 0.15) * (0.65 + 0.35 * sin(t * 8.0 + seed * 2.1));
    float b4 = (exp(-d4 * 120.0) + exp(-d4 * 38.0) * 0.14) * (0.65 + 0.35 * cos(t * 7.0 + seed * 0.7));
    float b5 = (exp(-d5 * 124.0) + exp(-d5 * 38.0) * 0.14) * (0.65 + 0.35 * sin(t * 7.6 + seed * 1.9));

    vec3 fireflyGlow = mix(vec3(1.00, 0.80, 0.36), vec3(0.92, 0.98, 0.52), 0.32) * (b1 + b2 + b3 + b4 + b5) * 0.68;
    acc += (goldRipple + fireflyGlow) * amp;
  }
  return acc;
}

vec3 renderScene(vec2 uv, float aspect, float t) {
  vec2 par = (u_pointer - 0.5) * 0.04;
  float horizon = 0.47 + par.y * 0.22;
  vec2 rf = evalRippleField(uv, aspect);

  vec3 nightTop = mix(vec3(0.022, 0.048, 0.098), vec3(0.14, 0.22, 0.30), u_daylight);
  vec3 nightMid = mix(vec3(0.058, 0.118, 0.195), vec3(0.25, 0.36, 0.44), u_daylight);
  vec3 mossHint = mix(vec3(0.048, 0.125, 0.115), vec3(0.18, 0.31, 0.28), u_daylight);

  vec2 lanternPos = vec2(u_lanternX + par.x * 0.45, horizon + 0.085);
  vec3 col = mix(nightMid, nightTop, smoothstep(horizon, 1.0, uv.y));

  // Layered ridgelines seen through moving rain. Use the same shoreline for the
  // reflection, so the distant roof lights stay anchored as the pointer moves.
  float water = max(horizon - uv.y, 0.0);
  float refraction = (noise2(vec2(uv.x * 24.0, uv.y * 320.0 - t * 1.25)) - 0.5) * water;
  float shoreX = (uv.x - par.x * 0.22) * aspect + refraction * 0.32;
  float height = abs(uv.y - horizon) + refraction * 0.25;
  float mist = fbm2(vec2(shoreX * 2.6 - t * 0.025, height * 7.4 + 1.4));
  float haze = exp(-height * 5.5);
  col += vec3(0.14, 0.21, 0.26) * (0.5 + mist) * haze;
  float ridge = 0.11 + 0.21 * fbm(vec2(shoreX * 2.8, 2.1)) + 0.015 * sin(shoreX * 17.0);
  float trees = fbm2(vec2(shoreX * 110.0, height * 25.0));
  float farBank = 0.032 + 0.145 * fbm2(vec2(shoreX * 3.7, 4.2)) + 0.02 * trees;
  float nearBank = 0.008 + 0.062 * noise2(vec2(shoreX * 6.2, 6.0)) + 0.019 * trees;
  float distant = 1.0 - smoothstep(ridge - 0.003, ridge + 0.009, height);
  col = mix(col, nightMid * 0.89 + vec3(0.09,0.13,0.16)*haze, distant * 0.88);
  col = mix(col, nightMid * 0.48, 1.0 - smoothstep(farBank, farBank + 0.005, height));
  col += vec3(0.05, 0.105, 0.13) * mist * haze;

  // Five diminishing eaves and the finial of a distant pagoda, in silhouette.
  vec2 temple = vec2(abs(shoreX - 0.79 * aspect), height - 0.048);
  float tier = floor(temple.y / 0.036);
  float u = fract(temple.y / 0.036);
  float span = 0.063 - 0.006 * tier;
  float slope = temple.x / max(span, 0.01);
  float roof = 0.94 - 0.76 * slope + 0.39 * slope * slope;
  float edge = 1.0 - smoothstep(0.97, 1.01, slope);
  float levels = step(0.0, tier) * step(tier, 4.0);
  float eaves = edge * smoothstep(0.31, 0.37, u - 0.11 * slope * slope) * (1.0 - smoothstep(roof, roof + 0.05, u));
  float trunk = 1.0 - smoothstep(0.39, 0.43, slope);
  float finial = (1.0 - smoothstep(0.0006, 0.002, temple.x)) * step(0.20, height) * step(height, 0.27);
  col = mix(col, vec3(0.021,0.042,0.075), max(levels * max(eaves,trunk),finial) * 0.92);
  float lamps = step(0.09,u) * step(u,0.22) * step(0.42,fract(slope*10.0));
  col += vec3(0.42,0.19,0.05) * lamps * trunk * levels;
  col = mix(col, mossHint * (0.16 + trees * 0.22), 1.0 - smoothstep(nearBank,nearBank+0.002,height));
  vec2 windowCell = vec2(shoreX * 94.0, height * 132.0);
  float lights = step(0.73,hash12(floor(windowCell))) * (1.0 - smoothstep(0.018,0.04,height)) * smoothstep(0.002,0.01,height);
  vec2 windowUV = fract(windowCell) - 0.5;
  col += vec3(0.85,0.36,0.09) * lights * exp(-dot(windowUV,windowUV)*26.0);
  vec3 reflectedBank = col;

  vec2 lDiff = (uv - lanternPos) * vec2(aspect, 1.0);
  float lDist = length(lDiff);
  float pulse = 1.0 + u_bass * 0.14 + 0.04 * sin(t * 2.3);
  vec3 amber = vec3(1.00, 0.68, 0.30);
  float halo = exp(-lDist * 7.8) * 0.32 * pulse + exp(-lDist * 24.0) * 0.92 * pulse;
  col += amber * halo * mix(1.0, 0.78, u_daylight);

  // Stone lantern, curved cap, lattice and foot. Edges are defined in screen-height units.
  float ax = abs(lDiff.x);
  float cap = 0.050 - ax * 0.95 + ax * ax * 10.5;
  float capBase = 0.020 + ax * ax * 3.3;
  float shade = (1.0 - smoothstep(0.048,0.050,ax)) * smoothstep(capBase-0.002,capBase,lDiff.y)
    * (1.0 - smoothstep(cap,cap+0.002,lDiff.y));
  float jewel = 1.0 - smoothstep(0.005,0.007,length(lDiff - vec2(0.0,0.055)));
  float post = (1.0 - smoothstep(0.009,0.011,ax)) * step(-0.086,lDiff.y) * step(lDiff.y,-0.021);
  float base = (1.0 - smoothstep(0.034,0.036,ax)) * (1.0 - smoothstep(0.005,0.007,abs(lDiff.y+0.024)));
  float box = (1.0 - smoothstep(0.022,0.024,ax)) * (1.0 - smoothstep(0.021,0.023,abs(lDiff.y)));
  float rock = 1.0 - smoothstep(0.010,0.015,abs(lDiff.y+0.085) + ax*0.2 + trees*0.006);
  vec3 stone = vec3(0.022,0.026,0.041) + amber * 0.055 * smoothstep(-0.07,-0.015,lDiff.y);
  col = mix(col,stone,clamp(shade+post+box+base+jewel+rock,0.0,1.0));
  float paper = (1.0 - smoothstep(0.017,0.019,ax)) * (1.0 - smoothstep(0.016,0.018,abs(lDiff.y)));
  float bars = smoothstep(0.0002,0.0017,abs(ax-0.008));
  col += vec3(1.95,1.14,0.40) * paper * pulse * (0.24 + 0.76*bars);
  col += amber * exp(-lDist * 60.0) * 0.32;

  if (uv.y < horizon) {
    float depth = clamp((horizon - uv.y) / max(horizon, 0.01), 0.0, 1.0);
    vec2 waterPlane = vec2((uv.x - 0.5) * aspect / (0.28 + depth * 1.15), depth * 3.2);

    float autoRings = 0.0;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      vec2 grid = waterPlane * (2.2 + fk * 0.85) + vec2(fk * 3.7, fk * 1.9);
      vec2 cell = floor(grid);
      vec2 f = fract(grid) - 0.5;
      float h = hash12(cell + fk * 19.1);
      float cycle = fract(t * (0.34 + fk * 0.07) + h);
      vec2 jitter = (hash22(cell) - 0.5) * 0.42;
      float r = length(f - jitter);
      float radius = cycle * 0.46;
      float ring = exp(-pow(max(abs(r - radius) * 28.0, 0.0), 2.0)) * (1.0 - cycle);
      autoRings += ring * sin((r - radius) * 95.0);
    }

    float waveRipples = sin(depth * 42.0 - t * 2.2 + fbm2(waterPlane * 2.0 + t * 0.15) * 5.0) * 0.008;
    float totalPerturb = autoRings * 0.025 + waveRipples + rf.x * 0.85;

    vec2 reflUV = vec2(uv.x + totalPerturb, horizon + (horizon - uv.y) * 0.78 + totalPerturb * 0.6);
    vec2 rlDiff = (reflUV - lanternPos) * vec2(aspect * 1.25, 0.65);
    float rlDist = length(rlDiff);
    vec3 pondBase = mix(vec3(0.022, 0.048, 0.092), vec3(0.11, 0.20, 0.27), u_daylight);
    pondBase = mix(pondBase, mossHint * 0.5, (1.0 - depth) * 0.35);

    float reflGlow = exp(-rlDist * 3.8) * 0.72 * pulse + exp(-abs(uv.x - lanternPos.x + totalPerturb * 1.8) * 9.0) * (1.0 - depth * 0.55) * 0.26;
    float shimmer = smoothstep(0.10,0.44,abs(refraction)/max(water,0.001));
    float column = exp(-abs(lDiff.x + refraction * 0.45 + totalPerturb)*29.0);
    vec3 waterCol = mix(pondBase, reflectedBank, 0.69*exp(-water*8.0));
    waterCol += amber * (reflGlow * 0.32 + column * shimmer * (1.1-depth) * 0.86);
    waterCol += vec3(0.026,0.043,0.06)*shimmer*(1.0-depth);
    waterCol += vec3(0.45, 0.66, 0.78) * (abs(autoRings) * 0.14 + rf.y * 0.42) * (0.7 + u_high * 0.6);
    col = mix(waterCol, col, smoothstep(horizon - 0.012, horizon + 0.008, uv.y));
  }

  float mistBand = exp(-pow(max(abs(uv.y - horizon) * 5.2, 0.0), 2.0));
  col += mix(vec3(0.16, 0.26, 0.35), vec3(0.42, 0.52, 0.58), u_daylight) * mist * mistBand * 0.32;

  vec2 rainUV = vec2(uv.x * aspect * 158.0 + uv.y * 18.4, uv.y * 8.5 + t * 5.2);
  float rainStreak = smoothstep(0.895, 0.998, noise2(rainUV)) * (0.22 + u_high * 0.28);
  col += mix(vec3(0.45, 0.58, 0.72), amber, exp(-lDist * 2.5)) * rainStreak * 0.32;

  return col;
}
`;

const SCENE_1_AURORA_GLSL = `
// 1: Icelandic Aurora · Emerald-Violet Shooting Star & Fjord Mirror Shimmer
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  float waterLine = 0.34;
  for (int i = 0; i < u_bloomEnd; i++) {
    vec4 bm = u_blooms[i];
    if (bm.w <= 0.001 || bm.z < 0.0) continue;
    float age = bm.z;
    float amp = bm.w;
    float skyY = max(bm.y, waterLine + 0.16);
    vec2 origin = vec2(bm.x, skyY);

    float dirSign = fract(bm.x * 7.3 + float(i) * 0.37) > 0.5 ? 1.0 : -1.0;
    vec2 dir = normalize(vec2(0.84 * dirSign, -0.54));
    float travel = min(age, 1.55) * 0.36;
    vec2 head = origin + dir * (travel * 0.55) / vec2(aspect, 1.0);

    vec2 rel = (uv - head) * vec2(aspect, 1.0);
    float along = dot(rel, -dir);
    float perp = abs(dot(rel, vec2(-dir.y, dir.x)));
    float tailLen = 0.14 + min(age, 1.1) * 0.18;
    float alongMask = smoothstep(-0.012, 0.015, along) * (1.0 - smoothstep(tailLen * 0.25, tailLen, along));
    float tailStreak = exp(-perp * 115.0) * alongMask;
    float starHead = exp(-length(rel) * 52.0) * exp(-age * 1.15);

    float tailGrad = clamp(along / max(tailLen, 0.01), 0.0, 1.0);
    vec3 meteorCol = mix(vec3(0.32, 0.98, 0.76), vec3(0.64, 0.40, 1.00), tailGrad);
    vec3 skyGlow = meteorCol * tailStreak * 0.85 + vec3(0.88, 1.00, 0.96) * starHead * 0.92;

    if (uv.y < waterLine) {
      vec2 reflPos = vec2(head.x, waterLine * 0.52);
      vec2 rDiff = (uv - reflPos) * vec2(aspect * 0.75, 2.4);
      float shimmer = exp(-length(rDiff) * 7.5) * (0.7 + 0.3 * sin(uv.y * 90.0 - t * 4.0));
      skyGlow += meteorCol * shimmer * 0.36;
    }
    acc += skyGlow * amp;
  }
  return acc;
}

vec3 renderScene(vec2 uv, float aspect, float t) {
  vec2 par = (u_pointer - 0.5) * 0.05;
  float waterLine = 0.34 + par.y * 0.2;
  vec2 rf = evalRippleField(uv, aspect);

  bool isWater = uv.y < waterLine;
  vec2 sUV = uv;
  if (isWater) {
    float d = (waterLine - uv.y) / max(waterLine, 0.01);
    float waterDistort = sin(d * 65.0 - t * 2.4 + noise2(vec2(uv.x * 12.0, d * 14.0 + t * 0.4)) * 4.0) * 0.012 * (0.3 + d) + rf.x;
    sUV = vec2(uv.x + waterDistort, waterLine + (waterLine - uv.y) * 0.88);
  }

  vec3 skyLow = mix(vec3(0.032, 0.082, 0.145), vec3(0.18, 0.30, 0.41), u_daylight);
  vec3 skyHigh = mix(vec3(0.012, 0.026, 0.065), vec3(0.08, 0.16, 0.27), u_daylight);
  vec3 sky = mix(skyLow, skyHigh, clamp((sUV.y - waterLine) * 1.5, 0.0, 1.0));

  if (!isWater) {
    vec2 starGrid = vec2(sUV.x * aspect, sUV.y) * 72.0;
    vec2 sc = floor(starGrid);
    vec2 sf = fract(starGrid) - 0.5;
    float sh = hash12(sc);
    if (sh > 0.94) {
      float twinkle = 0.65 + 0.35 * sin(t * 2.6 + sh * 40.0 + u_high * 3.0);
      float star = exp(-length(sf) * 15.0) * twinkle * clamp(u_nightFactor, 0.18, 1.0);
      sky += vec3(0.82, 0.91, 1.0) * star * 0.85;
    }
  }

  vec3 auroraAcc = vec3(0.0);
  float rayY = max(sUV.y - waterLine, 0.01);
  for (int i = 0; i < 7; i++) {
    float fi = float(i) / 6.0;
    float alt = 0.10 + fi * 0.42;
    vec2 p = vec2((sUV.x - 0.5 - par.x * 0.6) * aspect * (1.5 + fi * 0.4), alt * 2.6);
    float wave = sin(p.x * 2.3 + t * 0.32 + fbm2(p * 1.4 - vec2(t * 0.12, 0.0)) * 3.4);
    float ribbonCenter = 0.18 + fi * 0.24 + wave * 0.085;
    float distToRibbon = abs(rayY - ribbonCenter);
    float curtain = exp(-distToRibbon * (15.0 - fi * 5.0));
    float streak = 0.55 + 0.45 * noise2(vec2(p.x * 9.0 + wave * 2.0, fi * 4.0 - t * 0.4));

    vec3 emerald = vec3(0.14, 0.92, 0.62);
    vec3 cyanTint = vec3(0.16, 0.78, 0.88);
    vec3 violetTop = vec3(0.56, 0.34, 0.94);
    vec3 bandCol = mix(emerald, cyanTint, smoothstep(0.1, 0.55, fi));
    bandCol = mix(bandCol, violetTop, smoothstep(0.45, 0.95, fi));

    auroraAcc += bandCol * curtain * streak * 0.205 * (1.0 + u_mid * 0.28 + u_bass * 0.18);
  }
  sky += auroraAcc * mix(1.0, 0.68, u_daylight);

  float mRidge = waterLine + 0.055 + 0.095 * fbm(vec2((sUV.x - par.x * 0.35) * 3.8 + 2.1, 1.2));
  float mMask = 1.0 - smoothstep(mRidge - 0.006, mRidge + 0.006, sUV.y);
  vec3 mountainCol = mix(vec3(0.018, 0.032, 0.058), vec3(0.09, 0.15, 0.22), u_daylight);
  float snowRim = exp(-abs(sUV.y - mRidge) * 140.0) * 0.22;
  sky = mix(sky, mountainCol, mMask) + vec3(0.45, 0.78, 0.82) * snowRim * mMask;

  if (isWater) {
    float fresnel = clamp((waterLine - uv.y) / max(waterLine, 0.01), 0.0, 1.0);
    vec3 deepFjord = mix(vec3(0.014, 0.035, 0.068), vec3(0.08, 0.17, 0.25), u_daylight);
    sky = mix(sky * 0.74, deepFjord, 0.32 + fresnel * 0.28);
    sky += vec3(0.32, 0.88, 0.76) * rf.y * 0.45;
  }

  return sky;
}
`;

const SCENE_2_ABYSSAL_GLSL = `
// 2: Abyssal Bioluminescence · Jellyfish Pulse Rings & Rising Luminous Spores
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < u_bloomEnd; i++) {
    vec4 bm = u_blooms[i];
    if (bm.w <= 0.001 || bm.z < 0.0) continue;
    float age = bm.z;
    float amp = bm.w;
    vec2 d = (uv - bm.xy) * vec2(aspect, 1.0);
    float dist = length(d) + 1e-4;

    float scallop = sin(atan(d.y, d.x) * 8.0 + t * 2.6 + float(i)) * 0.006;
    float pulseR = 0.022 + age * 0.088 + scallop;
    float bioRing = exp(-abs(dist - pulseR) * 58.0) + 0.45 * exp(-abs(dist - pulseR * 0.60) * 68.0);
    float coreHalo = exp(-dist * 15.0) * exp(-age * 1.35) * 0.36;

    float ph = bm.x * 11.3 + float(i) * 1.9;
    vec2 s1 = vec2(sin(age * 1.9 + ph) * 0.038, age * 0.105 + 0.018);
    vec2 s2 = vec2(cos(age * 2.3 + ph * 1.5) * 0.056, age * 0.145 + 0.036);
    vec2 s3 = vec2(sin(age * 2.7 - ph) * 0.046, age * 0.078 + 0.048);
    float spores = exp(-length(d - s1) * 92.0) + exp(-length(d - s2) * 98.0) + exp(-length(d - s3) * 95.0);

    vec3 cyanBio = vec3(0.20, 0.92, 1.00);
    vec3 violetBio = vec3(0.56, 0.44, 1.00);
    vec3 ringCol = mix(cyanBio, violetBio, clamp(dist * 4.2, 0.0, 1.0));
    acc += (ringCol * (bioRing * 0.56 + coreHalo) + mix(cyanBio, vec3(0.78, 0.98, 1.00), 0.48) * spores * 0.64) * amp;
  }
  return acc;
}

vec3 renderScene(vec2 uv, float aspect, float t) {
  vec2 par = (u_pointer - 0.5) * 0.06;
  vec2 rf = evalRippleField(uv, aspect);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) - par;

  vec3 abyssBottom = mix(vec3(0.010, 0.035, 0.075), vec3(0.045, 0.14, 0.23), u_daylight);
  vec3 pelagicTop = mix(vec3(0.035, 0.165, 0.265), vec3(0.14, 0.40, 0.54), u_daylight);
  vec3 col = mix(abyssBottom, pelagicTop, smoothstep(0.0, 1.0, uv.y));

  float angleCoord = (uv.x - 0.48 - par.x * 0.6) * aspect / (1.35 - uv.y * 0.55);
  float rays = 0.5 + 0.5 * sin(angleCoord * 11.0 + fbm2(vec2(angleCoord * 4.0, t * 0.18)) * 3.5);
  float caustic = noise2(vec2(angleCoord * 14.0 + t * 0.35, uv.y * 6.0 - t * 0.25));
  float rayMask = smoothstep(0.12, 0.98, uv.y) * pow(max(rays * caustic, 0.0), 1.6);
  col += vec3(0.14, 0.68, 0.84) * rayMask * mix(0.36, 0.55, u_daylight) * (1.0 + u_high * 0.25);

  for (int j = 0; j < 3; j++) {
    float fj = float(j);
    float scale = 0.75 + fj * 0.32;
    vec2 center = vec2(
      sin(t * (0.14 + fj * 0.04) + fj * 2.1) * 0.34 * aspect,
      mod(t * (0.045 + fj * 0.012) + fj * 0.37, 1.24) - 0.62
    );
    vec2 q = (p - center) / (0.13 * scale);
    float rot = sin(t * 0.4 + fj) * 0.18;
    float cs = cos(rot);
    float sn = sin(rot);
    q = mat2(cs, -sn, sn, cs) * q;

    float contract = 0.84 + 0.16 * sin(t * 2.1 + fj * 1.7 + u_bass * 1.4);
    vec2 bq = vec2(q.x / contract, q.y);
    float domeR = length(bq - vec2(0.0, 0.12));
    float bell = (1.0 - smoothstep(0.72, 1.0, domeR)) * smoothstep(-0.18, 0.15, bq.y);
    float rim = exp(-abs(domeR - 0.82) * 14.0) * smoothstep(-0.12, 0.2, bq.y);

    float tentWave = sin(q.x * 16.0 + sin(q.y * 5.0 + t * 2.8 + fj) * 1.8);
    float filaments = smoothstep(0.65, 0.98, tentWave) * smoothstep(-1.7, -0.1, q.y) * (1.0 - smoothstep(-0.12, 0.08, q.y)) * (1.0 - smoothstep(0.15, 0.72, abs(q.x)));

    vec3 bioCyan = mix(vec3(0.18, 0.88, 0.98), vec3(0.56, 0.48, 0.98), fj * 0.35);
    float glow = (bell * 0.32 + rim * 0.75 + filaments * 0.34) / (0.8 + fj * 0.35);
    col += bioCyan * glow * (1.0 + u_mid * 0.35);
  }

  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    vec2 seed = hash22(vec2(fi * 7.3, fi * 3.1 + 1.0));
    vec2 orbPos = vec2(
      (seed.x - 0.5) * aspect * 1.35 + sin(t * 0.28 + fi) * 0.09,
      mod(seed.y + t * (0.025 + seed.x * 0.03), 1.16) - 0.58
    );
    float r = 0.018 + 0.042 * fract(fi * 0.37);
    float d = length(p + rf.x * 0.6 - orbPos);
    float bokeh = (1.0 - smoothstep(r * 0.55, r, d)) * 0.45 + exp(-d / (r * 0.85)) * 0.38;
    float harmonic = 0.65 + 0.35 * sin(t * 2.4 + fi * 1.9 + u_high * 4.0);
    vec3 orbCol = mix(vec3(0.22, 0.95, 0.86), vec3(0.35, 0.72, 1.00), fract(fi * 0.61));
    col += orbCol * bokeh * harmonic * 0.40;
  }

  col += vec3(0.28, 0.88, 0.96) * rf.y * 0.42;
  return col;
}
`;

const SCENE_3_GOLDEN_GLSL = `
// 3: Golden Coast · 35mm Cinema Anamorphic Warm-Gold Streak & Localized Ocean Sparkles
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  vec2 par = (u_pointer - 0.5) * 0.04;
  float horizon = 0.40 + par.y * 0.22;
  for (int i = 0; i < u_bloomEnd; i++) {
    vec4 bm = u_blooms[i];
    if (bm.w <= 0.001 || bm.z < 0.0) continue;
    float age = bm.z;
    float amp = bm.w;
    vec2 d = (uv - bm.xy) * vec2(aspect, 1.0);
    float dist = length(d) + 1e-4;

    float stretch = 0.19 + age * 0.13;
    float streakCore = exp(-abs(d.y) * 135.0) * exp(-abs(d.x) / max(stretch, 0.05));
    float streakHaze = exp(-abs(d.y) * 38.0) * exp(-abs(d.x) / max(stretch * 0.68, 0.04)) * 0.26;
    float centerPin = exp(-dist * 36.0) * 0.50;

    vec3 goldFlare = vec3(1.00, 0.80, 0.42) * (streakCore * 0.84 + streakHaze)
                   + vec3(1.00, 0.68, 0.38) * centerPin;

    if (uv.y < horizon) {
      float depth = clamp((horizon - uv.y) / max(horizon, 0.01), 0.0, 1.0);
      float localPool = exp(-abs(uv.x - bm.x) * 12.5) * exp(-depth * 2.3);
      float waveFacet = noise2(vec2((uv.x - bm.x) * 46.0 + t * 0.85, depth * 34.0 - t * 1.95));
      float shimmer = smoothstep(0.64, 0.95, waveFacet);
      goldFlare += vec3(1.00, 0.84, 0.48) * localPool * (0.16 + shimmer * 0.50);
    }
    acc += goldFlare * amp;
  }
  return acc;
}

vec3 renderScene(vec2 uv, float aspect, float t) {
  vec2 par = (u_pointer - 0.5) * 0.04;
  float horizon = 0.40 + par.y * 0.22;
  vec2 rf = evalRippleField(uv, aspect);

  vec2 sunPos = vec2(0.58 + par.x * 0.45, horizon + 0.095);

  vec3 skyZenith = mix(vec3(0.11, 0.10, 0.20), vec3(0.22, 0.30, 0.46), u_daylight);
  vec3 skyMid = mix(vec3(0.46, 0.21, 0.25), vec3(0.62, 0.38, 0.38), u_daylight);
  vec3 skyHorizon = mix(vec3(0.84, 0.48, 0.26), vec3(0.90, 0.62, 0.39), u_daylight);

  float skyT = clamp((uv.y - horizon) / max(1.0 - horizon, 0.01), 0.0, 1.0);
  vec3 col = mix(skyHorizon, skyMid, smoothstep(0.0, 0.42, skyT));
  col = mix(col, skyZenith, smoothstep(0.35, 1.0, skyT));

  vec2 sDiff = (uv - sunPos) * vec2(aspect, 1.0);
  float sDist = length(sDiff);
  float sunDisc = 1.0 - smoothstep(0.058, 0.068, sDist);
  float sunGlow = exp(-sDist * 3.4) * 0.48 + exp(-sDist * 9.0) * 0.32;
  col += vec3(0.98, 0.72, 0.38) * (sunGlow + sunDisc * 0.45) * (1.0 + u_bass * 0.12);

  if (uv.y >= horizon) {
    vec2 cloudUV = vec2((uv.x - par.x * 0.4) * 2.8 + t * 0.022, (uv.y - horizon) * 6.2 + 1.5);
    float cDensity = fbm(cloudUV);
    float cMask = smoothstep(0.48, 0.78, cDensity) * (1.0 - smoothstep(0.35, 0.85, skyT));
    vec3 cloudShadow = mix(vec3(0.24, 0.15, 0.23), vec3(0.42, 0.34, 0.42), u_daylight);
    vec3 cloudRim = vec3(0.96, 0.68, 0.42);
    float rimFactor = exp(-sDist * 2.8);
    col = mix(col, mix(cloudShadow, cloudRim, rimFactor * 0.75), cMask * 0.68);

    float cape = horizon + 0.048 * (1.0 - smoothstep(0.0, 0.42, uv.x)) * (0.65 + 0.35 * noise2(vec2(uv.x * 9.0, 2.0)));
    float capeMask = 1.0 - smoothstep(cape - 0.004, cape + 0.004, uv.y);
    col = mix(col, vec3(0.11, 0.08, 0.13), capeMask * 0.88);
  } else {
    float depth = clamp((horizon - uv.y) / max(horizon, 0.01), 0.0, 1.0);
    vec2 waveCoord = vec2((uv.x - 0.5) * aspect / (0.14 + depth * 0.95), 1.6 / (0.08 + depth));
    float swell = noise2(vec2(waveCoord.x * 3.2, waveCoord.y * 1.9 + t * 1.35))
                + 0.5 * noise2(vec2(waveCoord.x * 7.5 - t * 0.5, waveCoord.y * 4.2 + t * 2.1));
    float perturb = (swell - 0.75) * 0.045 + rf.x * 0.9;

    vec3 seaDeep = mix(vec3(0.08, 0.07, 0.14), vec3(0.16, 0.22, 0.33), u_daylight);
    vec3 seaWarm = mix(vec3(0.45, 0.23, 0.22), vec3(0.58, 0.38, 0.34), u_daylight);
    vec3 water = mix(seaWarm, seaDeep, smoothstep(0.0, 0.85, depth));

    float sunPathWidth = 0.055 + depth * 0.22;
    float sunAlign = exp(-pow(max(abs(uv.x - sunPos.x + perturb) / sunPathWidth, 0.0), 2.0));
    float sparkles = smoothstep(0.92, 1.28, swell + u_high * 0.18);
    water += vec3(0.98, 0.74, 0.40) * sunAlign * (0.36 + sparkles * 0.55);
    water += vec3(0.96, 0.76, 0.48) * rf.y * 0.42;
    col = water;
  }

  float grain = hash12(uv * u_resolution + fract(t) * 137.0) - 0.5;
  col += grain * 0.018;
  float vig = 1.0 - 0.22 * dot(uv - 0.5, uv - 0.5) * 1.6;
  return col * vig;
}
`;

const SCENE_4_ALPINE_GLSL = `
// 4: Alpine Cabin · Rising Warm Hearth Spark Embers & Snow Window Radiance
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < u_bloomEnd; i++) {
    vec4 bm = u_blooms[i];
    if (bm.w <= 0.001 || bm.z < 0.0) continue;
    float age = bm.z;
    float amp = bm.w;
    vec2 d = (uv - bm.xy) * vec2(aspect, 1.0);
    float dist = length(d) + 1e-4;

    float windowGlow = exp(-dist * 5.8) * 0.36;
    float ph = bm.x * 15.1 + float(i) * 2.7;
    vec2 e1 = vec2(sin(age * 3.6 + ph) * 0.048, age * 0.16 + 0.01);
    vec2 e2 = vec2(cos(age * 3.1 + ph * 1.3) * 0.064 - 0.02, age * 0.21 + 0.03);
    vec2 e3 = vec2(sin(age * 4.1 - ph * 0.8) * 0.052 + 0.025, age * 0.13 + 0.04);
    vec2 e4 = vec2(cos(age * 2.8 + ph * 1.9) * 0.036, age * 0.25 + 0.02);

    float embers = exp(-length(d - e1) * 54.0)
                 + exp(-length(d - e2) * 58.0)
                 + exp(-length(d - e3) * 56.0)
                 + exp(-length(d - e4) * 60.0);

    vec3 hearthOrange = vec3(0.98, 0.52, 0.16);
    vec3 sparkCream = vec3(1.00, 0.86, 0.48);
    acc += (hearthOrange * windowGlow + mix(hearthOrange, sparkCream, 0.65) * embers * 0.72) * amp * (0.94 + 0.06 * sin(t * 5.0));
  }
  return acc;
}

vec3 renderScene(vec2 uv, float aspect, float t) {
  vec2 par = (u_pointer - 0.5) * 0.04;
  vec2 rf = evalRippleField(uv, aspect);

  vec3 nightPine = mix(vec3(0.026, 0.058, 0.112), vec3(0.17, 0.27, 0.39), u_daylight);
  vec3 snowMist = mix(vec3(0.082, 0.148, 0.235), vec3(0.32, 0.44, 0.56), u_daylight);
  vec3 extCol = mix(snowMist, nightPine, smoothstep(0.18, 0.92, uv.y));

  float slope = 0.36 + 0.15 * fbm2(vec2((uv.x - par.x * 0.4) * 2.9 + 4.0, 1.5));
  float slopeMask = 1.0 - smoothstep(slope - 0.008, slope + 0.008, uv.y);
  vec3 ridgeCol = mix(vec3(0.048, 0.092, 0.158), vec3(0.24, 0.35, 0.47), u_daylight);
  extCol = mix(extCol, ridgeCol, slopeMask);

  float pineLine = 0.28 + 0.08 * noise2(vec2((uv.x - par.x * 0.5) * 26.0, 3.4));
  float pineMask = 1.0 - smoothstep(pineLine - 0.01, pineLine + 0.01, uv.y);
  extCol = mix(extCol, mix(vec3(0.020, 0.042, 0.078), vec3(0.13, 0.21, 0.30), u_daylight), pineMask * 0.85);

  for (int layer = 0; layer < 3; layer++) {
    float fl = float(layer);
    float density = 8.0 + fl * 7.0;
    vec2 snowUV = vec2(
      (uv.x - par.x * (0.25 + fl * 0.18)) * aspect * density + sin(t * 0.38 + uv.y * 2.2 + fl) * 0.35,
      uv.y * density + t * (0.52 + fl * 0.24)
    );
    vec2 sc = floor(snowUV);
    vec2 sf = fract(snowUV) - 0.5;
    vec2 rnd = hash22(sc + fl * 31.7);
    if (rnd.x > 0.38) {
      vec2 offset = (rnd - 0.5) * 0.56;
      float d = length(sf - offset);
      float rad = (0.07 + 0.10 * fract(rnd.y * 7.1)) * (1.0 - fl * 0.18);
      float flake = (1.0 - smoothstep(rad * 0.2, rad, d)) * (0.42 - fl * 0.09);
      extCol += vec3(0.80, 0.89, 1.00) * flake;
    }
  }

  vec2 winMin = vec2(0.36, 0.18) + par * 0.18;
  vec2 winMax = vec2(0.92, 0.86) + par * 0.18;
  float inWindowX = smoothstep(winMin.x, winMin.x + 0.012, uv.x) * (1.0 - smoothstep(winMax.x - 0.012, winMax.x, uv.x));
  float inWindowY = smoothstep(winMin.y, winMin.y + 0.012, uv.y) * (1.0 - smoothstep(winMax.y - 0.012, winMax.y, uv.y));
  float mullionX = 1.0 - 0.88 * exp(-pow(max(abs(uv.x - mix(winMin.x, winMax.x, 0.5)) * 190.0, 0.0), 2.0));
  float mullionY = 1.0 - 0.78 * exp(-pow(max(abs(uv.y - mix(winMin.y, winMax.y, 0.52)) * 190.0, 0.0), 2.0));
  float windowMask = inWindowX * inWindowY * mullionX * mullionY;

  float paneEdge = min(min(uv.x - winMin.x, winMax.x - uv.x), min(uv.y - winMin.y, winMax.y - uv.y));
  float frostRim = (1.0 - smoothstep(0.0, 0.08, max(paneEdge, 0.0))) * windowMask;
  extCol += vec3(0.55, 0.68, 0.85) * frostRim * 0.14;
  extCol += vec3(0.95, 0.54, 0.20) * exp(-length(uv - vec2(winMin.x + 0.06, winMin.y + 0.08)) * 3.0) * 0.24;

  vec3 cabinWood = mix(vec3(0.036, 0.020, 0.015), vec3(0.14, 0.10, 0.08), u_daylight);
  cabinWood *= 0.92 + 0.08 * noise2(vec2(uv.x * 6.0, uv.y * 38.0));

  vec2 hearthOrigin = vec2(0.18, 0.08);
  vec2 fCoord = (uv - hearthOrigin) * vec2(aspect * 1.4, 1.0);

  float warpA = fbm(vec2(fCoord.x * 6.5, fCoord.y * 4.5 - t * 2.9)) - 0.5;
  float warpB = fbm2(vec2(fCoord.x * 11.0 + 3.1, fCoord.y * 7.2 - t * 4.1)) - 0.5;
  float tongueX = fCoord.x + warpA * 0.18 + warpB * 0.08 * (0.4 + fCoord.y * 2.0);
  float taper = max(0.04, 0.22 * (1.0 - fCoord.y * 1.85) + u_bass * 0.04);

  float flameOuter = (1.0 - smoothstep(taper * 0.35, taper, abs(tongueX)))
                   * (1.0 - smoothstep(0.04, 0.44 + u_mid * 0.08, fCoord.y))
                   * smoothstep(-0.04, 0.03, fCoord.y);
  float flameInner = smoothstep(0.36, 0.86, flameOuter + warpB * 0.28);

  float roomBounce = exp(-length(fCoord) * 1.75) * (0.56 + 0.10 * sin(t * 4.0 + warpA * 3.0) + u_bass * 0.16);
  vec3 emberRed  = vec3(0.84, 0.26, 0.07);
  vec3 fireAmber = vec3(0.98, 0.54, 0.16);
  vec3 fireCream = vec3(1.00, 0.86, 0.48);

  vec3 flameCol = mix(emberRed, fireAmber, smoothstep(0.1, 0.55, flameOuter));
  flameCol = mix(flameCol, fireCream, flameInner);

  float sillGlow = exp(-abs(uv.y - winMin.y) * 110.0) * inWindowX * 0.35;
  vec3 interior = cabinWood + fireAmber * (roomBounce * 0.58 + sillGlow) + flameCol * flameOuter * 0.92;

  vec2 sparkGrid = vec2(fCoord.x * 16.0 + sin(t + uv.y * 4.0), uv.y * 14.0 - t * 1.8);
  vec2 spCell = floor(sparkGrid);
  vec2 spF = fract(sparkGrid) - 0.5;
  float spH = hash12(spCell);
  if (spH > 0.92 && uv.x < 0.36 && uv.y < 0.62) {
    float spark = exp(-length(spF) * 13.0) * (1.0 - uv.y);
    interior += fireCream * spark * 0.80;
  }

  vec3 col = mix(interior, extCol, windowMask);
  col += fireCream * rf.y * 0.32;
  return col;
}
`;

const SCENE_5_NEOTOKYO_GLSL = `
// 5: Rainy Window Glass · Refractive Droplets & Dual-Ring Cinema Bokeh Aperture Bloom
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < u_bloomEnd; i++) {
    vec4 bm = u_blooms[i];
    if (bm.w <= 0.001 || bm.z < 0.0) continue;
    float age = bm.z;
    float amp = bm.w;
    vec2 d = (uv - bm.xy) * vec2(aspect, 1.0);
    float dist = length(d) + 1e-4;

    float outerR = 0.055 + age * 0.065;
    float innerR = outerR * 0.56;

    float outerDisc = 1.0 - smoothstep(outerR * 0.78, outerR, dist);
    float outerRim = smoothstep(outerR * 0.64, outerR * 0.92, dist) * outerDisc;
    float innerDisc = 1.0 - smoothstep(innerR * 0.68, innerR, dist);
    float innerRim = smoothstep(innerR * 0.52, innerR * 0.88, dist) * innerDisc;

    float hueSel = fract(bm.x * 3.1 + bm.y * 1.7 + float(i) * 0.33);
    vec3 cRose  = vec3(0.96, 0.40, 0.54);
    vec3 cAmber = vec3(1.00, 0.70, 0.34);
    vec3 cTeal  = vec3(0.22, 0.86, 0.86);
    vec3 primaryCol = hueSel < 0.34 ? cRose : (hueSel < 0.68 ? cAmber : cTeal);
    vec3 secondCol  = hueSel < 0.34 ? cAmber : (hueSel < 0.68 ? cTeal : cRose);

    vec3 bokeh = primaryCol * (outerDisc * 0.24 + outerRim * 0.46)
               + secondCol * (innerDisc * 0.28 + innerRim * 0.44);
    acc += bokeh * amp * (0.92 + 0.08 * sin(t * 3.0 + float(i)));
  }
  return acc;
}

vec3 evaluateCinemaBokeh(vec2 uv, float aspect, float t, float mistBlur) {
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec3 bgLow = mix(vec3(0.052, 0.068, 0.112), vec3(0.18, 0.24, 0.34), u_daylight);
  vec3 bgHigh = mix(vec3(0.020, 0.032, 0.064), vec3(0.11, 0.16, 0.25), u_daylight);
  vec3 col = mix(bgLow, bgHigh, smoothstep(0.0, 1.0, uv.y));

  col += vec3(0.20, 0.11, 0.11) * exp(-pow(max(abs(uv.y - 0.30) * 3.8, 0.0), 2.0));

  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    vec2 seed = hash22(vec2(fi * 5.1 + 2.3, fi * 9.7));
    vec2 bPos = vec2(
      (seed.x - 0.5) * aspect * 1.28 + sin(t * 0.15 + fi * 1.3) * 0.05,
      (seed.y - 0.48) * 0.76
    );
    float baseRad = 0.065 + 0.105 * fract(fi * 0.43);
    float rad = baseRad * (1.0 + mistBlur * 0.24);
    float innerFeather = mix(0.66, 0.26, mistBlur);
    float d = length(p - bPos);
    float disc = 1.0 - smoothstep(rad * innerFeather, rad, d);
    float edgeRing = smoothstep(rad * 0.48, rad * 0.86, d) * disc * (1.0 - mistBlur * 0.65);

    vec3 cAmber = vec3(0.96, 0.62, 0.28);
    vec3 cRose  = vec3(0.86, 0.35, 0.43);
    vec3 cTeal  = vec3(0.18, 0.68, 0.70);
    vec3 cCream = vec3(0.96, 0.82, 0.56);

    float sel = fract(fi * 0.38);
    vec3 bCol = sel < 0.36 ? cAmber : (sel < 0.64 ? cTeal : (sel < 0.86 ? cRose : cCream));
    float pulse = 0.80 + 0.20 * sin(t * 1.3 + fi * 2.2) + u_bass * 0.12 + u_mid * 0.12;
    col += bCol * (disc * 0.23 + edgeRing * 0.16) * pulse * mix(1.0, 0.82, u_daylight);
  }
  return col;
}

vec3 renderScene(vec2 uv, float aspect, float t) {
  vec2 par = (u_pointer - 0.5) * 0.045;
  vec2 rf = evalRippleField(uv, aspect);

  vec2 dropNormal = vec2(0.0);
  float trailClear = 0.0;
  float dropCrescent = 0.0;

  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    vec2 scale = vec2(6.5 + fl * 4.5, 2.2 + fl * 1.6);
    vec2 st = vec2(uv.x * aspect, uv.y) * scale;
    st.y += t * (0.17 + fl * 0.11);

    vec2 id = floor(st);
    vec2 f = fract(st) - 0.5;
    float h = hash12(id + fl * 47.0);
    if (h < 0.25) continue;

    float cellSafe = (1.0 - smoothstep(0.36, 0.49, abs(f.x))) * (1.0 - smoothstep(0.38, 0.49, abs(f.y)));

    float slide = sin(t * (0.7 + h * 1.1) + h * 12.0) * 0.16;
    vec2 dropPos = vec2((h - 0.5) * 0.36 + sin(uv.y * 7.0 + h * 10.0) * 0.04, slide);
    vec2 diff = (f - dropPos) * vec2(1.0, 1.95);
    float d = length(diff) + 1e-4;
    float r = (0.12 + 0.065 * fract(h * 7.3)) * cellSafe;

    float mask = (1.0 - smoothstep(r * 0.55, max(r, 0.001), d)) * cellSafe;
    dropNormal += (diff / (r + 0.05)) * mask * 0.85;

    float dirLight = clamp(dot(diff / d, normalize(vec2(-0.55, -0.82))), 0.0, 1.0);
    float rimBand = smoothstep(r * 0.45, r * 0.88, d) * mask;
    dropCrescent += pow(dirLight, 3.0) * rimBand * 0.42;

    float trailX = (1.0 - smoothstep(0.0, max(r * 0.38, 0.001), abs(f.x - dropPos.x))) * cellSafe;
    float trailY = smoothstep(dropPos.y, 0.44, f.y) * (1.0 - smoothstep(0.32, 0.48, f.y));
    trailClear = max(trailClear, trailX * trailY * 0.68);
  }

  vec2 beadGrid = vec2(uv.x * aspect, uv.y) * 24.0;
  vec2 bid = floor(beadGrid);
  vec2 bf = fract(beadGrid) - 0.5;
  float bh = hash12(bid);
  if (bh > 0.62) {
    float beadD = length(bf - (hash22(bid) - 0.5) * 0.36);
    float beadMask = (1.0 - smoothstep(0.05, 0.11, beadD)) * (1.0 - trailClear);
    dropNormal += bf * beadMask * 0.55;
    float beadGlint = clamp(dot(normalize(bf + 1e-4), vec2(-0.5, -0.8)), 0.0, 1.0);
    dropCrescent += beadGlint * beadMask * 0.16;
  }

  float clearMask = clamp(length(dropNormal) * 1.8 + trailClear + rf.y, 0.0, 1.0);
  vec2 refractedUV = uv - par - dropNormal * 0.095 + vec2(rf.x);
  vec3 bokehCol = evaluateCinemaBokeh(refractedUV, aspect, t, 1.0 - clearMask);

  vec3 col = mix(bokehCol * 0.90 + vec3(0.022, 0.032, 0.048), bokehCol * 1.16, clearMask);
  col += vec3(0.96, 0.82, 0.66) * (dropCrescent + rf.y * 0.30) * (0.85 + u_high * 0.45);

  return col;
}
`;

const COMMON_FRAGMENT_MAIN_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = max(u_resolution.x / max(u_resolution.y, 1.0), 0.25);
  vec3 col = renderScene(uv, aspect, u_time);

  // Circadian sky color-temperature tint & nocturnal atmosphere envelope
  vec3 skyTint = clamp(u_skyTint, vec3(0.45), vec3(1.65));
  float skyWeight = mix(0.72, 1.0, smoothstep(0.0, 0.78, uv.y));
  col *= mix(vec3(1.0), skyTint, skyWeight);
  col *= mix(1.05, 0.93, clamp(u_nightFactor, 0.0, 1.0) * (1.0 - clamp(u_daylight, 0.0, 1.0)) * 0.32);

  // World-specific Harmonia touch & keyboard luminescence bloom
  col += evalWorldHarmoniaBloom(uv, aspect, u_time);

  // Subtle mid-crossfade optical bloom when blending two scenes
  float transBloom = 1.0 + 0.04 * sin(clamp(u_transition, 0.0, 1.0) * 3.14159265) * float(u_sceneFrom != u_sceneTo);
  col = acesFilm(col * 1.06 * transBloom);
  col = pow(max(col, vec3(0.0)), vec3(0.92));

  // Exponential sleep ritual luminance fade-out into serene pure black
  float sleepGate = clamp(u_sleepDim, 0.0, 1.0);
  col *= sleepGate;

  fragColor = vec4(col, clamp(u_alpha, 0.0, 1.0));
}
`;

const SCENE_BODIES_GLSL = Object.freeze([
  SCENE_0_KYOTO_GLSL,
  SCENE_1_AURORA_GLSL,
  SCENE_2_ABYSSAL_GLSL,
  SCENE_3_GOLDEN_GLSL,
  SCENE_4_ALPINE_GLSL,
  SCENE_5_NEOTOKYO_GLSL
]);

export const SCENE_FRAGMENT_SHADERS = Object.freeze(
  SCENE_BODIES_GLSL.map((body) => `${COMMON_FRAGMENT_HEADER_GLSL}${body}${COMMON_FRAGMENT_MAIN_GLSL}`)
);

export function buildSceneFragmentShader(sceneIndex) {
  const idx = Math.max(0, Math.min(SCENE_FRAGMENT_SHADERS.length - 1, sceneIndex | 0));
  return SCENE_FRAGMENT_SHADERS[idx];
}

// Default primary shader export (Kyoto Rain with full uniform contract)
export const FRAGMENT_SHADER_GLSL = SCENE_FRAGMENT_SHADERS[0];

function renderHarmoniaBlooms2D(ctx, width, height, scene, blooms, t) {
  const pal = scene.palette;
  const scale = Math.max(width, height);

  for (let i = 0; i < blooms.length; i += 1) {
    const bm = blooms[i];
    const bx = bm.x * width;
    const by = bm.y * height;
    const progress = clamp01(bm.progress ?? 0);
    const age = Number.isFinite(bm.ageSec) ? bm.ageSec : progress * 3.2;
    const amp = Math.max(0, (1 - progress) * (bm.strength ?? 1));
    if (amp <= 0.01) continue;

    ctx.save();
    if (scene.id === 'kyoto-rain') {
      // Foreshortened golden pond ripple strictly below horizon + 5 rising moss-garden fireflies
      const pondY = Math.max(height * 0.58, height * (1 - Math.min((1 - bm.y) * 0.72, 0.418)));
      const rx = (0.018 + progress * 0.072) * scale;
      const ry = rx * 0.35;
      ctx.globalAlpha = amp * 0.58;
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (typeof ctx.ellipse === 'function') {
        ctx.ellipse(bx, pondY, rx, ry, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(bx, pondY, ry, 0, Math.PI * 2);
      }
      ctx.stroke();

      for (let f = 0; f < 5; f += 1) {
        const fx = bx + Math.sin(age * 2.3 + f * 1.6) * width * 0.032;
        const fy = pondY - (0.016 + age * (0.036 + f * 0.016)) * height;
        ctx.globalAlpha = amp * (0.52 + 0.36 * Math.sin(t * 6.8 + f));
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.4 + (f % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (scene.id === 'aurora-fjord') {
      // Diagonal emerald-violet shooting star + fjord reflection
      const dirX = (i % 2 === 0 ? 1 : -1) * width * 0.14;
      const dirY = height * 0.09;
      const hx = bx + dirX * Math.min(1, progress * 1.6);
      const hy = Math.min(height * 0.48, by) + dirY * Math.min(1, progress * 1.6);
      ctx.globalAlpha = amp * 0.78;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx - dirX * 0.65, hy - dirY * 0.65);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = amp * 0.28;
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(hx, height * 0.80, width * 0.045, 0, Math.PI * 2);
      ctx.fill();
    } else if (scene.id === 'abyssal-glow') {
      // Bioluminescent jellyfish pulse rings + floating plankton spores
      ctx.globalAlpha = amp * 0.58;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(bx, by, (0.03 + progress * 0.18) * scale, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by, (0.018 + progress * 0.11) * scale, 0, Math.PI * 2);
      ctx.stroke();

      for (let s = 0; s < 3; s += 1) {
        const sx = bx + Math.cos(age * 2.1 + s * 2.1) * width * 0.03;
        const sy = by - age * (0.045 + s * 0.02) * height;
        ctx.globalAlpha = amp * 0.66;
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (scene.id === 'golden-coast') {
      // 35mm Cinema Anamorphic horizontal warm-gold flare + ocean glints
      const flareHalfW = width * (0.14 + progress * 0.18);
      ctx.globalAlpha = amp * 0.65;
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(bx - flareHalfW, by);
      ctx.lineTo(bx + flareHalfW, by);
      ctx.stroke();

      ctx.globalAlpha = amp * 0.36;
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(bx, Math.max(by, height * 0.68), width * 0.038, 0, Math.PI * 2);
      ctx.fill();
    } else if (scene.id === 'alpine-hearth') {
      // Rising warm hearth spark embers
      for (let e = 0; e < 4; e += 1) {
        const ex = bx + Math.sin(age * 3.2 + e * 1.6) * width * 0.028;
        const ey = by - age * (0.055 + e * 0.024) * height;
        ctx.globalAlpha = amp * 0.72;
        ctx.fillStyle = e % 2 === 0 ? pal.glow : pal.accent;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // neotokyo-glass: Dual-ring Cinema Bokeh Aperture Bloom
      const outerR = (0.045 + progress * 0.065) * scale;
      ctx.globalAlpha = amp * 0.34;
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(bx, by, outerR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = amp * 0.56;
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(bx, by, outerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bx, by, outerR * 0.56, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Artistic Canvas2D Procedural Renderer used when WebGL2 is unavailable
 * AND reused for pure headless fallback rendering.
 */
export function renderProceduralWorld2D(ctx, width, height, scene, state = {}) {
  if (!ctx || width <= 0 || height <= 0) return;

  const t = Number.isFinite(state.timeSec) ? state.timeSec : 0;
  const daylight = clamp01(state.daylight ?? 0);
  const bass = clamp01(state.bass ?? 0);
  const mid = clamp01(state.mid ?? 0);
  const high = clamp01(state.high ?? 0);
  const px = clamp01(state.pointerX ?? 0.5);
  const py = clamp01(state.pointerY ?? 0.5);
  const sleepDim = clamp01(state.sleepDim ?? 1.0);
  const skyTint = Array.isArray(state.skyTint) && state.skyTint.length >= 3 ? state.skyTint : null;
  const ripples = Array.isArray(state.ripples) ? state.ripples : [];
  const blooms = Array.isArray(state.blooms) ? state.blooms : [];
  const pal = scene.palette;

  ctx.save();

  if (sleepDim <= 0.0001) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  // Base sky-to-water atmospheric gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, daylight > 0.5 ? pal.bgLight : pal.bgDark);
  grad.addColorStop(0.54, daylight > 0.5 ? pal.horizonLight : pal.horizonDark);
  grad.addColorStop(1, pal.water);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle circadian color-temperature atmospheric wash
  if (skyTint) {
    const tr = Math.round(clampRange(skyTint[0], 0.5, 1.5) * 180);
    const tg = Math.round(clampRange(skyTint[1], 0.5, 1.5) * 180);
    const tb = Math.round(clampRange(skyTint[2], 0.5, 1.5) * 180);
    ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, 0.12)`;
    ctx.fillRect(0, 0, width, height);
  }

  // Primary atmospheric focal glow (lantern / sun / aurora / hearth / bokeh)
  const gx = width * (scene.id === 'alpine-hearth' ? 0.22 : scene.id === 'kyoto-rain' ? 0.28 : 0.52 + (px - 0.5) * 0.08);
  const gy = height * (scene.id === 'alpine-hearth' ? 0.78 : scene.id === 'aurora-fjord' ? 0.34 : 0.46 + (py - 0.5) * 0.06);
  const radius = Math.max(width, height) * (0.42 + bass * 0.08);
  const radial = ctx.createRadialGradient(gx, gy, radius * 0.03, gx, gy, radius);
  radial.addColorStop(0, `${pal.glow}66`);
  radial.addColorStop(0.45, `${pal.accent}2e`);
  radial.addColorStop(1, `${pal.bgDark}00`);
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Scene-specific procedural artistry layers
  if (scene.id === 'aurora-fjord' || scene.id === 'golden-coast') {
    for (let band = 0; band < 4; band += 1) {
      ctx.beginPath();
      const baseY = height * (scene.id === 'aurora-fjord' ? 0.22 + band * 0.07 : 0.62 + band * 0.08);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= width; x += Math.max(24, width / 28)) {
        const wave = Math.sin(x * 0.006 + t * (0.5 + band * 0.15) + band) * height * (0.035 + mid * 0.015);
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = band % 2 === 0 ? `${pal.accent}1f` : `${pal.secondary}1a`;
      ctx.fill();
    }
  } else {
    // Organic bokeh / bioluminescent / snowfall / lantern orbs
    for (let i = 0; i < 14; i += 1) {
      const seedA = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
      const fx = seedA - Math.floor(seedA);
      const seedB = Math.sin(i * 78.233 + 1.7) * 24634.6345;
      const fy = seedB - Math.floor(seedB);

      const ox = ((fx + Math.sin(t * 0.22 + i) * 0.05 + 1) % 1) * width;
      const oy = ((fy + t * (scene.id === 'abyssal-glow' ? -0.02 : 0.025) + 10) % 1) * height;
      const r = Math.max(12, Math.min(width, height) * (0.022 + (i % 5) * 0.014) * (1 + high * 0.15));

      const orbGrad = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
      const colorHex = i % 2 === 0 ? pal.accent : pal.secondary;
      orbGrad.addColorStop(0, `${colorHex}55`);
      orbGrad.addColorStop(0.65, `${colorHex}22`);
      orbGrad.addColorStop(1, `${colorHex}00`);
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Interactive & ambient concentric ripples
  for (let i = 0; i < ripples.length; i += 1) {
    const rp = ripples[i];
    const rx = rp.x * width;
    const ry = rp.y * height;
    const rr = (0.02 + rp.progress * 0.28) * Math.max(width, height);
    const alpha = Math.max(0, (1 - rp.progress) * 0.42 * (rp.strength ?? 1));
    ctx.strokeStyle = pal.glow;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // World-specific Harmonia blooms on Canvas2D fallback
  if (blooms.length > 0) {
    renderHarmoniaBlooms2D(ctx, width, height, scene, blooms, t);
  }

  // Exponential sleep ritual luminance veil
  if (sleepDim < 0.999) {
    ctx.globalAlpha = clamp01(1 - sleepDim);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Shader allocation failed');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  // Submit both shaders before synchronizing with the GPU at program link.
  return shader;
}

/**
 * 60fps WebGL2 Generative Cinema World Renderer with 1.8s dual-scene crossfade,
 * circadian sky color-temperature modulation, 6-world Harmonia blooms, sleep fade-out,
 * reduced-motion pacing, audio-reactive envelope smoothing, and Canvas2D fallback.
 */
export class LivingWorldRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas || null;
    this.crossfadeDurationSec = options.crossfadeDurationSec ?? 1.8;

    const initialScene = getWorldScene(options.initialScene || options.worldId || 'kyoto-rain');
    this.sceneFrom = initialScene;
    this.sceneTo = initialScene;
    this.transitionProgress = 1.0;
    this.transitionElapsedSec = this.crossfadeDurationSec;

    this.ripples = new RippleRingBuffer(8, 4.2);
    this._rippleUniformBuffer = new Float32Array(32);

    this.blooms = new BloomRingBuffer(6, 3.2);
    this._bloomUniformBuffer = new Float32Array(24);

    this.pointer = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };
    this.audio = { bass: 0.08, mid: 0.06, high: 0.05, targetBass: 0.08, targetMid: 0.06, targetHigh: 0.05 };

    const initDaylight = options.theme
      ? this._themeToDaylight(options.theme)
      : clamp01(Number(options.daylight ?? 0));
    this.daylight = initDaylight;
    this.targetDaylight = initDaylight;

    this.skyTint = [1.0, 1.0, 1.0];
    this.targetSkyTint = [1.0, 1.0, 1.0];

    const initNight = Number.isFinite(options.nightFactor) ? clamp01(options.nightFactor) : 0.85;
    this.nightFactor = initNight;
    this.targetNightFactor = initNight;

    const initSleep = Number.isFinite(options.sleepBrightness) ? clamp01(options.sleepBrightness) : 1.0;
    this.sleepBrightness = initSleep;
    this.targetSleepBrightness = initSleep;

    this.reducedMotion = Boolean(options.reducedMotion ?? this._detectReducedMotion());
    this.clockSec = 0;
    this.shaderTimeSec = 0;
    this._lastTimestampMs = null;
    this._rafId = null;
    this.isRunning = false;
    this.fps = 60;

    this.backend = 'headless';
    this.gl = null;
    this.ctx2d = null;
    this._vs = null;
    this._scenePrograms = new Array(WORLD_SCENES.length).fill(null);
    this._vao = null;

    if (options.circadianProfile && typeof options.circadianProfile === 'object') {
      this.setCircadianProfile(options.circadianProfile, true);
    }

    this.lanternX = this.lanternTarget = 0.25;
    this.shaderMs = 0;
    this._initGraphicsContext(Boolean(options.forceCanvas2D));
    this.resize();
  }

  _detectReducedMotion() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch {
        return false;
      }
    }
    return false;
  }

  _themeToDaylight(theme) {
    const norm = String(theme || '').toLowerCase();
    return norm === 'light' || norm === 'daylight' || norm === 'mist' || norm === 'morning' ? 1.0 : 0.0;
  }

  _initGraphicsContext(forceCanvas2D) {
    if (!this.canvas || typeof this.canvas.getContext !== 'function') {
      this.backend = 'headless';
      return;
    }

    if (!forceCanvas2D) {
      try {
        const gl = this.canvas.getContext('webgl2', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          premultipliedAlpha: false,
          preserveDrawingBuffer: true,
          powerPreference: 'default'
        });
        if (gl && typeof gl.createProgram === 'function') {
          this._setupWebGL2(gl);
          this.gl = gl;
          this.backend = 'webgl2';
          return;
        }
      } catch {
        // Fall through cleanly to artistic 60fps Canvas2D fallback
      }
    }

    try {
      const ctx2d = this.canvas.getContext('2d');
      if (ctx2d) {
        this.ctx2d = ctx2d;
        this.backend = 'canvas2d';
        return;
      }
    } catch {
      this.backend = 'headless';
    }
  }

  _setupWebGL2(gl) {
    const started = performance.now();
    this._vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_GLSL);
    this._vao = typeof gl.createVertexArray === 'function' ? gl.createVertexArray() : null;
    this._ensureSceneProgram(this.sceneTo.index, gl);
    this.shaderMs = performance.now() - started;
  }

  _ensureSceneProgram(sceneIndex, glInstance) {
    const gl = glInstance || this.gl;
    if (!gl) return null;
    const idx = Math.max(0, Math.min(WORLD_SCENES.length - 1, sceneIndex | 0));
    if (this._scenePrograms[idx]) return this._scenePrograms[idx];

    const vs = this._vs || compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_GLSL);
    this._vs = vs;
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, buildSceneFragmentShader(idx));
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const info = [gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs), gl.getProgramInfoLog(prog)].filter(Boolean).join('\n') || 'Program link failed';
      gl.deleteProgram(prog);
      throw new Error(info);
    }

    const entry = {
      program: prog,
      uniforms: {
        u_resolution: gl.getUniformLocation(prog, 'u_resolution'),
        u_time: gl.getUniformLocation(prog, 'u_time'),
        u_lanternX: gl.getUniformLocation(prog, 'u_lanternX'),
        u_rippleEnd: gl.getUniformLocation(prog, 'u_rippleEnd'),
        u_bloomEnd: gl.getUniformLocation(prog, 'u_bloomEnd'),
        u_sceneFrom: gl.getUniformLocation(prog, 'u_sceneFrom'),
        u_sceneTo: gl.getUniformLocation(prog, 'u_sceneTo'),
        u_transition: gl.getUniformLocation(prog, 'u_transition'),
        u_alpha: gl.getUniformLocation(prog, 'u_alpha'),
        u_pointer: gl.getUniformLocation(prog, 'u_pointer'),
        u_ripples: gl.getUniformLocation(prog, 'u_ripples[0]'),
        u_blooms: gl.getUniformLocation(prog, 'u_blooms[0]'),
        u_bass: gl.getUniformLocation(prog, 'u_bass'),
        u_mid: gl.getUniformLocation(prog, 'u_mid'),
        u_high: gl.getUniformLocation(prog, 'u_high'),
        u_daylight: gl.getUniformLocation(prog, 'u_daylight'),
        u_skyTint: gl.getUniformLocation(prog, 'u_skyTint'),
        u_nightFactor: gl.getUniformLocation(prog, 'u_nightFactor'),
        u_sleepDim: gl.getUniformLocation(prog, 'u_sleepDim')
      }
    };
    this._scenePrograms[idx] = entry;
    return entry;
  }

  resize(explicitWidth, explicitHeight, explicitDpr) {
    if (!this.canvas) return;
    const dpr = Math.min(2, Math.max(1, Number(explicitDpr || (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1)));
    const cssW = Number(explicitWidth || this.canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0) || this.canvas.width || 1440);
    const cssH = Number(explicitHeight || this.canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 0) || this.canvas.height || 900);

    const targetW = Math.max(1, Math.round(cssW * dpr));
    const targetH = Math.max(1, Math.round(cssH * dpr));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    if (this.backend === 'webgl2' && this.gl) {
      this.gl.viewport(0, 0, targetW, targetH);
    }
  }

  setWorld(sceneId, options = {}) {
    const nextScene = getWorldScene(sceneId);
    const immediate = Boolean(options.immediate);

    if (immediate || nextScene.id !== this.sceneTo.id) {
      this.blooms.clear();
    }

    if (immediate || nextScene.id === this.sceneTo.id && this.transitionProgress >= 1.0) {
      this.sceneFrom = nextScene;
      this.sceneTo = nextScene;
      this.transitionProgress = 1.0;
      this.transitionElapsedSec = this.crossfadeDurationSec;
      return nextScene;
    }

    // If switched mid-transition, start cleanly from whichever scene dominates
    this.sceneFrom = this.transitionProgress >= 0.5 ? this.sceneTo : this.sceneFrom;
    this.sceneTo = nextScene;
    this.transitionElapsedSec = 0;
    this.transitionProgress = 0;
    return nextScene;
  }

  setScene(sceneId, options = {}) {
    return this.setWorld(sceneId, options);
  }

  getWorld() {
    return this.sceneTo;
  }

  getCurrentScene() {
    return this.sceneTo;
  }

  setTheme(theme, immediate = false) {
    const dl = this._themeToDaylight(theme);
    this.targetNightFactor = 1.0 - dl * 0.85;
    if (immediate) {
      this.nightFactor = this.targetNightFactor;
    }
    return this.setDaylight(dl, immediate);
  }

  setDaylight(value, immediate = false) {
    const target = typeof value === 'boolean' ? (value ? 1.0 : 0.0) : clamp01(Number(value));
    this.targetDaylight = target;
    if (immediate) {
      this.daylight = target;
    }
    return this.targetDaylight;
  }

  setCircadianProfile(profile, immediate = false) {
    if (!profile || typeof profile !== 'object') return this.getState();

    if (Array.isArray(profile.skyTint) && profile.skyTint.length >= 3) {
      const r = clampRange(Number(profile.skyTint[0]), 0.45, 1.65);
      const g = clampRange(Number(profile.skyTint[1]), 0.45, 1.65);
      const b = clampRange(Number(profile.skyTint[2]), 0.45, 1.65);
      this.targetSkyTint[0] = r;
      this.targetSkyTint[1] = g;
      this.targetSkyTint[2] = b;
      if (immediate) {
        this.skyTint[0] = r;
        this.skyTint[1] = g;
        this.skyTint[2] = b;
      }
    }

    if (Number.isFinite(profile.nightFactor)) {
      const nf = clamp01(profile.nightFactor);
      this.targetNightFactor = nf;
      if (immediate) {
        this.nightFactor = nf;
      }
    }

    if (Number.isFinite(profile.daylight)) {
      this.setDaylight(profile.daylight, immediate);
    }

    return this.getState();
  }

  setSleepBrightness(mult, immediate = false) {
    const target = clamp01(Number.isFinite(Number(mult)) ? Number(mult) : 1.0);
    this.targetSleepBrightness = target;
    if (immediate) {
      this.sleepBrightness = target;
    }
    return this.targetSleepBrightness;
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  setPointer(normX, normY) {
    this.pointer.targetX = clamp01(normX);
    this.pointer.targetY = clamp01(normY);
  }

  onPointerMove(normX, normY) {
    this.setPointer(normX, normY);
  }

  addRipple(normX, normY, strength = 1.0) {
    return this.ripples.push(normX, normY, strength, this.clockSec);
  }

  triggerRipple(normX, normY, strength = 1.0) {
    return this.addRipple(normX, normY, strength);
  }

  addHarmoniaBloom(normX, normY, pitchNorm = 0.5, strength = 1.0) {
    const effectiveStrength = this.reducedMotion ? Math.min(0.65, strength) : strength;
    return this.blooms.push(normX, normY, pitchNorm, effectiveStrength, this.clockSec);
  }

  setAudioReactive(audioState = {}) {
    if (!audioState || typeof audioState !== 'object') return;
    const bass = audioState.bass ?? audioState.low ?? audioState.rms ?? 0;
    const mid = audioState.mid ?? audioState.rms ?? 0;
    const high = audioState.high ?? 0;
    this.audio.targetBass = clamp01(bass);
    this.audio.targetMid = clamp01(mid);
    this.audio.targetHigh = clamp01(high);
  }

  updateAudio(audioState) {
    this.setAudioReactive(audioState);
  }

  stepState(dtSec) {
    const dt = Math.max(0, Math.min(0.1, Number.isFinite(dtSec) ? dtSec : 1 / 60));
    this.lanternX += (this.lanternTarget - this.lanternX) * (this.reducedMotion ? 1 : 1 - Math.exp(-dt * 12));
    this.clockSec += dt;

    // Respects prefers-reduced-motion: slows shader time velocity smoothly by 85% (0.15x)
    const timeVelocity = this.reducedMotion ? 0.15 : 1.0;
    this.shaderTimeSec += dt * timeVelocity;

    if (this.transitionProgress < 1.0) {
      const duration = Math.max(0.05, this.crossfadeDurationSec);
      this.transitionElapsedSec = Math.min(duration, this.transitionElapsedSec + dt);
      this.transitionProgress = clamp01(this.transitionElapsedSec / duration);
      if (this.transitionProgress >= 1.0) {
        this.sceneFrom = this.sceneTo;
      }
    }

    const smoothRate = 1.0 - Math.exp(-dt * 6.5);
    this.daylight += (this.targetDaylight - this.daylight) * smoothRate;
    this.nightFactor += (this.targetNightFactor - this.nightFactor) * smoothRate;
    this.skyTint[0] += (this.targetSkyTint[0] - this.skyTint[0]) * smoothRate;
    this.skyTint[1] += (this.targetSkyTint[1] - this.skyTint[1]) * smoothRate;
    this.skyTint[2] += (this.targetSkyTint[2] - this.skyTint[2]) * smoothRate;

    const sleepRate = 1.0 - Math.exp(-dt * 10.0);
    this.sleepBrightness += (this.targetSleepBrightness - this.sleepBrightness) * sleepRate;
    if (Math.abs(this.targetSleepBrightness - this.sleepBrightness) < 1e-4) {
      this.sleepBrightness = this.targetSleepBrightness;
    }

    this.pointer.x += (this.pointer.targetX - this.pointer.x) * smoothRate;
    this.pointer.y += (this.pointer.targetY - this.pointer.y) * smoothRate;

    // Damp rapid audio transient flashes when reducedMotion is enabled
    const audioRate = this.reducedMotion ? 1.0 - Math.exp(-dt * 2.5) : 1.0 - Math.exp(-dt * 11.0);
    const maxAudioAmp = this.reducedMotion ? 0.35 : 1.0;
    this.audio.bass += (Math.min(maxAudioAmp, this.audio.targetBass) - this.audio.bass) * audioRate;
    this.audio.mid += (Math.min(maxAudioAmp, this.audio.targetMid) - this.audio.mid) * audioRate;
    this.audio.high += (Math.min(maxAudioAmp, this.audio.targetHigh) - this.audio.high) * audioRate;

    if (dt > 0.0005) {
      const instFps = 1 / dt;
      this.fps = this.fps * 0.9 + instFps * 0.1;
    }
  }

  renderFrame(timestampMs) {
    if (typeof timestampMs === 'number' && Number.isFinite(timestampMs)) {
      const dtSec = this._lastTimestampMs === null ? 1 / 60 : (timestampMs - this._lastTimestampMs) / 1000;
      this._lastTimestampMs = timestampMs;
      this.stepState(dtSec);
    } else {
      this.stepState(1 / 60);
    }

    if (this.backend === 'webgl2' && this.gl) {
      this._drawWebGL2();
    } else if (this.backend === 'canvas2d' && this.ctx2d && this.canvas) {
      this._drawCanvas2D();
    }
  }

  _drawScenePassGL(gl, entry, w, h, alpha) {
    const u = entry.uniforms;
    gl.useProgram(entry.program);
    gl.uniform2f(u.u_resolution, w, h);
    gl.uniform1f(u.u_time, this.shaderTimeSec);
    gl.uniform1i(u.u_sceneFrom, this.sceneFrom.index);
    gl.uniform1i(u.u_sceneTo, this.sceneTo.index);
    gl.uniform1f(u.u_transition, this.transitionProgress);
    gl.uniform1f(u.u_alpha, alpha);
    gl.uniform2f(u.u_pointer, this.pointer.x, 1.0 - this.pointer.y);
    if (u.u_lanternX) gl.uniform1f(u.u_lanternX, this.lanternX);
    gl.uniform1i(u.u_rippleEnd, this.ripples.uniformEnd);
    gl.uniform1i(u.u_bloomEnd, this.blooms.uniformEnd);
    gl.uniform4fv(u.u_ripples, this._rippleUniformBuffer);
    gl.uniform4fv(u.u_blooms, this._bloomUniformBuffer);
    gl.uniform1f(u.u_bass, this.audio.bass);
    gl.uniform1f(u.u_mid, this.audio.mid);
    gl.uniform1f(u.u_high, this.audio.high);
    gl.uniform1f(u.u_daylight, this.daylight);
    if (typeof gl.uniform3f === 'function') {
      gl.uniform3f(u.u_skyTint, this.skyTint[0], this.skyTint[1], this.skyTint[2]);
    } else if (typeof gl.uniform3fv === 'function') {
      gl.uniform3fv(u.u_skyTint, this.skyTint);
    }
    gl.uniform1f(u.u_nightFactor, this.nightFactor);
    gl.uniform1f(u.u_sleepDim, this.sleepBrightness);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  _drawWebGL2() {
    const gl = this.gl;
    const w = this.canvas.width || 1440;
    const h = this.canvas.height || 900;

    gl.viewport(0, 0, w, h);
    if (this._vao) gl.bindVertexArray(this._vao);
    this.ripples.toUniformArray(this.clockSec, this._rippleUniformBuffer);
    this.blooms.toUniformArray(this.clockSec, this._bloomUniformBuffer);

    const canBlend = typeof gl.enable === 'function' && typeof gl.disable === 'function' && typeof gl.blendFunc === 'function';
    const isCrossfading = this.sceneFrom.index !== this.sceneTo.index && this.transitionProgress > 0.001 && this.transitionProgress < 0.999;

    if (!isCrossfading) {
      if (canBlend) gl.disable(gl.BLEND);
      const targetIdx = this.transitionProgress <= 0.001 ? this.sceneFrom.index : this.sceneTo.index;
      const entry = this._ensureSceneProgram(targetIdx, gl);
      if (entry) this._drawScenePassGL(gl, entry, w, h, 1.0);
      return;
    }

    // Two-pass hardware alpha crossfade (SRC_ALPHA, ONE_MINUS_SRC_ALPHA uses zero DST_ALPHA)
    const fromEntry = this._ensureSceneProgram(this.sceneFrom.index, gl);
    const toEntry = this._ensureSceneProgram(this.sceneTo.index, gl);
    const blend = this.transitionProgress * this.transitionProgress * (3.0 - 2.0 * this.transitionProgress);

    if (canBlend) gl.disable(gl.BLEND);
    if (fromEntry) this._drawScenePassGL(gl, fromEntry, w, h, 1.0);

    if (toEntry) {
      if (canBlend) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      this._drawScenePassGL(gl, toEntry, w, h, blend);
      if (canBlend) gl.disable(gl.BLEND);
    }
  }

  _drawCanvas2D() {
    const ctx = this.ctx2d;
    const w = this.canvas.width || 1440;
    const h = this.canvas.height || 900;
    const activeRipples = this.ripples.getActive(this.clockSec);
    const activeBlooms = this.blooms.getActive(this.clockSec);
    const frameState = {
      timeSec: this.shaderTimeSec,
      daylight: this.daylight,
      skyTint: this.skyTint,
      nightFactor: this.nightFactor,
      sleepDim: this.sleepBrightness,
      bass: this.audio.bass,
      mid: this.audio.mid,
      high: this.audio.high,
      pointerX: this.pointer.x,
      pointerY: this.pointer.y,
      ripples: activeRipples,
      blooms: activeBlooms
    };

    if (this.transitionProgress >= 0.999 || this.sceneFrom.id === this.sceneTo.id) {
      renderProceduralWorld2D(ctx, w, h, this.sceneTo, frameState);
    } else {
      renderProceduralWorld2D(ctx, w, h, this.sceneFrom, frameState);
      ctx.save();
      ctx.globalAlpha = cubicEaseInOut(this.transitionProgress);
      renderProceduralWorld2D(ctx, w, h, this.sceneTo, frameState);
      ctx.restore();
    }
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this._lastTimestampMs = null;

    const tick = (nowMs) => {
      if (!this.isRunning) return;
      this.renderFrame(nowMs);
      if (typeof requestAnimationFrame === 'function') {
        this._rafId = requestAnimationFrame(tick);
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(tick);
    } else {
      this.renderFrame(0);
    }
  }

  stop() {
    this.isRunning = false;
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
    }
    this._rafId = null;
  }

  destroy() {
    this.stop();
    if (this.gl) {
      try {
        if (this._vao) this.gl.deleteVertexArray(this._vao);
        for (let i = 0; i < this._scenePrograms.length; i += 1) {
          const entry = this._scenePrograms[i];
          if (entry && entry.program) this.gl.deleteProgram(entry.program);
          this._scenePrograms[i] = null;
        }
        if (this._vs && typeof this.gl.deleteShader === 'function') {
          this.gl.deleteShader(this._vs);
        }
      } catch {
        // Ignore context loss cleanup errors
      }
    }
    this._vs = null;
    this._vao = null;
  }

  dispose() {
    this.destroy();
  }

  getState() {
    return {
      worldId: this.sceneTo.id,
      worldTitle: this.sceneTo.title,
      fromWorldId: this.sceneFrom.id,
      transitionProgress: Number(this.transitionProgress.toFixed(4)),
      isTransitioning: this.transitionProgress < 0.999 && this.sceneFrom.id !== this.sceneTo.id,
      backend: this.backend,
      shaderMs: Math.round(this.shaderMs),
      daylight: Number(this.daylight.toFixed(4)),
      nightFactor: Number(this.nightFactor.toFixed(4)),
      skyTint: [
        Number(this.skyTint[0].toFixed(4)),
        Number(this.skyTint[1].toFixed(4)),
        Number(this.skyTint[2].toFixed(4))
      ],
      sleepBrightness: Number(this.sleepBrightness.toFixed(4)),
      reducedMotion: this.reducedMotion,
      activeRipples: this.ripples.getActive(this.clockSec).length,
      activeBlooms: this.blooms.getActive(this.clockSec).length,
      fps: Math.round(this.fps)
    };
  }
}
