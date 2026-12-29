/**
 * AuraSphere · 灵境 2.2.0 — Photographic scenes with live light and weather
 * WebGL2 GLSL ES 3.00 + embedded scenes + Circadian Sky + Harmonia World Blooms + Canvas2D Fallback
 */

import { GARDEN_GLSL, MOUNTAIN_GLSL, WINDOW_GLIDE } from './quiet-weather.mjs';
import { createPondPass } from './pond-gl.mjs';
import { paintRain } from './rain-2d.mjs';
import { photoFrame, portraitFrame } from './framing.mjs';

export const WORLD_SCENES = Object.freeze([
  Object.freeze({
    id: 'kyoto-rain',
    pond: true,
    index: 0,
    shortTitle: '京都夜雨',
    title: '京都夜雨 · 金阁听雨',
    enTitle: 'Kyoto Golden Pavilion · Night Rain',
    subtitle: '金阁灯影映照深靛池水，细雨涟漪与薄雾缓行',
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
    title: '深海微光 · 蓝洞银鱼',
    enTitle: 'Blue Grotto · Silver Shoal',
    subtitle: '一束天光穿过岩隙，银色鱼群游过深蓝洞口',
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
    title: '落日胶片 · 海岬晚霞',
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
    subtitle: '松木壁炉琥珀火光摇曳，窗外雪松倒映在湖面',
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
  }),
  Object.freeze({
    id: 'garden-eaves', index: 6, pond: true,
    shortTitle: '江南檐雨', title: '江南檐雨 · 水榭听雨',
    enTitle: 'Jiangnan · Beneath the Eaves',
    subtitle: '檐雨落入池心，隔水有两扇亮着灯的窗',
    moodTag: '廊下听雨', locationLabel: '江南 · WATER GARDEN',
    defaultMusicMood: 'off',
    palette: Object.freeze({
      bgDark:'#0b1614', bgLight:'#31443b', horizonDark:'#21362f', horizonLight:'#657467',
      accent:'#d8b378', secondary:'#869a86', glow:'#f3d39a', water:'#293732',
    }),
  }),
  Object.freeze({
    id: 'mountain-cat', index: 7,
    shortTitle: '山居有猫', title: '山居有猫 · 雾过青山',
    enTitle: 'Mist on the Ridge · A Cat at the Window',
    subtitle: '山雾漫过树梢，猫在窗前陪你听雨',
    moodTag: '倚窗读书', locationLabel: '山居 · FOREST WINDOW',
    defaultMusicMood: 'off',
    palette: Object.freeze({
      bgDark:'#16191a', bgLight:'#657569', horizonDark:'#303f3d', horizonLight:'#9baaa5',
      accent:'#d4ad71', secondary:'#839890', glow:'#ffdc99', water:'#414e4d',
    }),
  }),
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
uniform highp sampler2D u_photo;
uniform vec4 u_frame;
uniform float u_motion;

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

// Photo coordinates run down from the top. Interactive coordinates run up
// from the bottom, so project a waterline into the current viewport first.
float waterline(float photoY) {
  return clamp(1.0 - (photoY - u_frame.y) / u_frame.w, 0.0, 1.0);
}

float glints(vec2 p, float t) {
  float wave = noise2(p * vec2(78.0, 245.0) + vec2(0.35*t, -1.1*t));
  return (wave - 0.48) * (0.16 + u_high * 0.08);
}

// Independent drifting, fading particles. Use source aspect for round specks.
float flakes(vec2 p, float density, vec2 drift, float t) {
  vec2 coord = p * vec2(1.777, 1.0) * density - drift * t;
  vec2 cell = floor(coord);
  vec2 seed = hash22(cell);
  vec2 d = fract(coord) - (0.12 + seed * 0.76);
  float radius = 0.018 + seed.y * 0.032;
  float disk = 1.0 - smoothstep(0.0, radius, length(d));
  return disk * smoothstep(0.55, 0.94, seed.x) * (0.65 + 0.35 * sin(t + seed.y*28.0));
}

float touchLight(vec2 uv, float aspect, float horizon) {
  float light = 0.0;
  for (int i = 0; i < u_rippleEnd; i++) {
    vec4 rp = u_ripples[i];
    if (rp.w <= 0.001 || rp.z < 0.0) continue;
    vec2 offset = uv - rp.xy;
    if (horizon > 0.0) {
      offset.y = (uv.y - min(rp.y, horizon - 0.052)) * 3.0;
    }
    float dist = length(offset * vec2(aspect, 1.0));
    float delta = dist - rp.z * 0.15;
    light += (0.5 + 0.5 * cos(delta * 245.0)) * exp(-abs(delta) * 48.0) * rp.w;
  }
  if (horizon > 0.0) light *= 1.0 - smoothstep(horizon - 0.03, horizon, uv.y);
  return light * 0.135;
}
`;

const SCENE_0_KYOTO_GLSL = `
// 0: Kyoto Night Rain · Moss Garden Fireflies & Reflecting Pond
#define LOCAL_TOUCH
uniform highp sampler2D u_pond;
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  float horizon = waterline(0.604);

  for (int i = 0; i < u_bloomEnd; i++) {
    vec4 bm = u_blooms[i];
    if (bm.w <= 0.001 || bm.z < 0.0) continue;
    float age = bm.z;
    float amp = bm.w;

    float waterY = min(bm.y * 0.72, horizon - 0.052);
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
    acc += fireflyGlow * amp;
  }
  return acc;
}

// The silhouette of the bank and its reflection in source space.
float openPond(vec2 p) {
  vec2 q = p*vec2(1672.0,941.0);
  float bank = 554.0 + 11.0*cos(q.x*0.0038) + 12.0*smoothstep(1540.0,1640.0,q.x);
  float water = smoothstep(bank,bank+18.0,q.y);
  float inlet = 584.0 + 30.0*smoothstep(216.0,278.0,q.x) + 36.0*smoothstep(278.0,310.0,q.x)
              - 36.0*smoothstep(326.0,354.0,q.x) + 50.0*smoothstep(371.0,439.0,q.x)
              + 44.0*smoothstep(451.0,493.0,q.x);
  float rocks = (1.0-smoothstep(485.0,499.0,q.x)) * (1.0-smoothstep(750.0,769.0,q.y+q.x*0.103));
  rocks *= 1.0-smoothstep(164.0,180.0,q.x)*(1.0-smoothstep(inlet-8.0,inlet,q.y));
  return water*(1.0-rocks)*(1.0-smoothstep(0.996,1.003,p.y));
}

vec3 renderScene(vec2 p, vec3 base, float t) {
  if (p.y < 0.0 || p.y > 1.0) return base;
  vec4 rain = texture(u_pond,p);
  float water = openPond(p);
  if (water>0.0) {
    float depth = smoothstep(0.57,1.0,p.y);
    // Ripples travel over an already moving surface. Shear and break up
    // their specular response with shorter, wind-driven capillary waves.
    vec2 q = p*vec2(1672.0,941.0);
    float swell = noise2(q*vec2(0.021,0.184) + vec2(0.38,-0.81)*t)-0.5;
    float chop = noise2(q*vec2(0.064,0.53) - vec2(0.6,-1.28)*t)-0.5;
    float facets = noise2(q*vec2(0.31,0.84)+vec2(0.44,1.9)*t)-0.5;
    vec2 drift = vec2(swell*2.8, chop*0.73+swell*0.97);
    vec4 packet = texture(u_pond,p+drift/vec2(1672.0,941.0));
    float slope = (packet.r-packet.g) * (1.04+facets+0.55*chop);
    float ridges = noise2(q*vec2(0.085,0.98) + vec2(0.87*t,0.41*t+1.72*swell+0.62*chop))-0.5;
    float wind = (swell*0.46+0.64*chop+0.31*facets+0.92*ridges)*(0.66+depth*0.38);
    vec2 d = vec2(wind*1.17+slope*2.0,wind*3.7+slope*12.0);
    vec2 uv = p+d/vec2(1672.0,941.0)*water;
    // Separate the still photograph into broad reflected colours and
    // local detail. Replace the frozen highlights on open water, while
    // retaining the thin, warm vertical reflections of the pavilion.
    float gold = smoothstep(0.62,0.69,p.x)*(1.0-smoothstep(0.92,0.985,p.x));
    float low = smoothstep(0.60,0.73,p.y);
    float level = mix(0.48+low*3.27,0.10+low*0.42,gold);
    vec3 reflected = textureLod(u_photo,uv,level).rgb;
    vec3 detail = textureLod(u_photo,uv+vec2(0.0,wind*0.017),0.35).rgb;
    reflected = mix(reflected,detail,0.205*(1.0-gold));
    float warmth = smoothstep(0.0,0.15,reflected.r-reflected.b);
    vec3 sky = mix(vec3(0.55,0.74,0.89),vec3(1.0,0.72,0.33),warmth);
    // The two faces of a wave see different parts of the sky and bank.
    // Only the facets facing a light source catch a short glint.
    float normal = 0.23*wind + slope;
    float glint = max(0.0,slope) + max(0.0,-slope)*0.54;
    float exposure = 0.22+1.19*smoothstep(-0.37,0.36,swell + chop*0.67 + facets*0.28);
    float light = normal*0.125 + exposure*0.365*(1.0-exp(-glint*2.85)) + packet.a*0.31;
    vec3 lake = reflected + sky*light + reflected*(0.24*wind - 0.37*slope);
    base = mix(base,lake,water);
  }
  vec3 veil = mix(vec3(0.64,0.76,0.89),vec3(1.0,0.82,0.60),smoothstep(0.0,0.4,base.r-base.b));
  return mix(base,veil,min(0.42,rain.b*1.41));
}
`;

const SCENE_1_AURORA_GLSL = `
// 1: Icelandic Aurora · Emerald-Violet Shooting Star & Fjord Mirror Shimmer
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  float waterLine = waterline(0.595);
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

vec3 renderScene(vec2 p, vec3 base, float t) {
  // Light passes along the folds of the curtain. Only the green part of
  // the exposed sky and the open water see it, never the mountain ridge.
  float sky = 1.0-smoothstep(0.25,0.54,p.y);
  float aurora = smoothstep(0.027,0.23,base.g-base.r) * sky;
  float arc = p.x-0.19*p.y + 0.028*sin(6.4*p.x+3.2*p.y-t*0.21);
  float glow = sin(arc*10.0+t*0.37) + 0.42*sin(arc*24.71-t*0.63);
  if (aurora>0.0) {
    float fold = noise2(vec2(27.0*arc-t*0.36,p.y*2.4+t*0.12))-0.5;
    float rays = noise2(vec2(arc*156.0+fold*2.2+t*0.53,p.y*4.3-t*0.27))-0.5;
    float light = 0.73*glow+1.19*fold+1.54*rays+0.38*u_mid;
    base += vec3(0.022,0.099,0.073)*aurora*light;
    base += vec3(0.038,0.015,0.072)*aurora*max(0.0,fold-rays);
  }
  float sea = smoothstep(0.591,0.613,p.y)*(1.0-smoothstep(0.75,0.877,p.y));
  sea *= smoothstep(0.085,0.22,base.b);
  if (sea>0.0) {
    float wave = noise2(p*vec2(23.0,208.0)+vec2(0.5*t,-1.08*t))-0.5;
    float shine = glints(p,t)+wave*0.085;
    float tower = exp(-abs(p.x-0.943)*122.0);
    base += (base*shine + vec3(0.009,0.026,0.016)*glow*(0.4+wave)
          + vec3(1.0,0.79,0.47)*tower*shine*1.47)*sea;
  }
  return base;
}

float waterHorizon() { return waterline(0.595); }
`;

const SCENE_2_ABYSSAL_GLSL = `
// 2: Abyssal Bioluminescence · Grotto Pulse Rings & Rising Luminous Spores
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

vec3 renderScene(vec2 p, vec3 base, float t) {
  // The light source is the small opening above the cave. The school stays
  // in its original 03A composition. Glints travel across the silver scales.
  float blue = smoothstep(0.025,0.24,base.b-base.r);
  float ray = (p.x-0.032)/(p.y+0.135);
  float beam = exp(-abs(ray-0.39)*3.9)*blue*(1.0-smoothstep(0.57,0.99,p.x));
  if (beam>0.005) {
    float focus = noise2(vec2(ray*13.0+t*0.33,t*0.32))-0.5;
    float fingers = noise2(vec2(ray*47.0+1.72*focus-t*0.66,t*0.70))-0.5;
    base *= 1.0 + beam*(0.35*focus+0.19*fingers+0.055*u_mid);
  }
  float silver = smoothstep(0.39,0.80,base.g)*smoothstep(0.15,0.27,p.y)
               *(1.0-smoothstep(0.24,0.36,p.x))*(1.0-smoothstep(0.56,0.70,p.y));
  float school = smoothstep(0.38,0.94,sin(28.0*p.x-13.4*p.y+t*1.6));
  base += vec3(0.14,0.18,0.21)*silver*school;
  float sand = smoothstep(0.65,0.94,p.y)*smoothstep(0.14,0.46,base.g)*blue;
  if (sand>0.0) {
    vec2 a = p*vec2(37.0,74.0);
    float scour = noise2(a*0.48+vec2(t*0.57,-t*0.31));
    float band = abs(noise2(a+2.6*scour+vec2(-t*0.69,t*0.52))-0.5);
    base += vec3(0.047,0.109,0.134)*sand*(exp(-band*14.0)-0.22);
  }
  float fine = flakes(p,33.0,vec2(0.091,-0.112),t);
  float nearDust = flakes(p,16.0,vec2(0.079,-0.18),t+1.7);
  return base + vec3(0.37,0.83,1.0)*(0.71*fine+0.38*nearDust)*(0.13*blue+0.68*beam);
}

float waterHorizon() { return 0.0; }
`;

const SCENE_3_GOLDEN_GLSL = `
// 3: Golden Coast · 35mm Cinema Anamorphic Warm-Gold Streak & Localized Ocean Sparkles
vec3 evalWorldHarmoniaBloom(vec2 uv, float aspect, float t) {
  vec3 acc = vec3(0.0);
  float horizon = waterline(0.527);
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

vec3 renderScene(vec2 p, vec3 base, float t) {
  // Two directional wave trains converge. Their slopes catch grazing
  // light on the sun path and on the lip of the breaking wave.
  float rim = 1.066-0.174*p.x-0.263*p.x*p.x;
  float water = smoothstep(0.522,0.539,p.y)*(1.0-smoothstep(rim-0.05,rim+0.034,p.y));
  if (water<=0.0) return base;
  float depth = 1.0/(0.75+p.y);
  vec2 q = vec2(p.x*depth*74.0,log(max(p.y-0.45,0.01))*37.0);
  float swell = noise2(q*vec2(0.24,0.58)+vec2(t*0.27,-t*0.77))-0.5;
  float chop = noise2(q*vec2(0.8,3.4)+vec2(-t*1.17,swell*2.4-t*2.04))-0.5;
  float cap = noise2(q*vec2(2.7,6.7)+vec2(-t*1.66,swell*2.1-t*3.17))-0.5;
  float slope = 0.49*swell+0.90*chop+0.56*cap;
  float sun = exp(-abs(p.x-0.222-swell*0.035)*24.0);
  float facet = smoothstep(0.23,0.66,slope);
  float roll = smoothstep(0.43,0.78,base.r)*(1.0-smoothstep(0.38,0.60,p.x))
             * exp(-pow(abs(p.y+0.042*p.x-0.655)*16.0,2.0));
  float foam = smoothstep(0.43,0.76,base.b)*(1.0-smoothstep(0.025,0.16,abs(p.y-rim)));
  vec3 gold = vec3(1.0,0.82,0.46);
  vec3 scatter = gold*(sun*(0.24*slope+0.43*facet)+roll*(0.25*slope+0.13*facet));
  return base + water*(scatter + base*(0.13*slope+0.24*foam*chop));
}

float waterHorizon() { return waterline(0.527); }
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

vec3 renderScene(vec2 p, vec3 base, float t) {
  // Unsteady convection above the log. The ember bed, masonry and window
  // frame are fixed. Illumination falls away towards the cold window.
  float warm = smoothstep(0.06,0.38,base.r-base.b);
  float flicker = noise2(vec2(t*3.1,0.32*t)) + 0.47*noise2(vec2(9.1*t,53.1))-0.735;
  float warmth = 0.39+0.61*(1.0-smoothstep(0.22,0.81,p.x));
  base *= 1.0+warm*warmth*(0.21*flicker+0.036*u_bass);
  vec2 q = p*vec2(1672.0,941.0);
  float height = 553.0-0.206*q.x-q.y;
  if (q.x>105.0 && q.x<338.0 && height>1.0 && height<213.0) {
    float fire = smoothstep(105.0,148.0,q.x)*(1.0-smoothstep(299.0,338.0,q.x));
    fire *= smoothstep(1.0,11.0,height)*(1.0-smoothstep(173.0,213.0,height));
    float flow = noise2(vec2(q.x*0.038,q.y*0.018+2.71*t))-0.5;
    float tongues = noise2(vec2(q.x*0.088+1.57*flow,q.y*0.031+t*4.07))-0.5;
    float convect = 0.61*flow+0.45*tongues+0.14*flicker;
    float plume = 1.0-abs(q.x-217.0+0.12*height+flow*53.0)/(97.0-0.24*height);
    float flame = smoothstep(0.09,0.57,plume+convect-height*0.0041);
    float edge = smoothstep(0.0,0.35,0.2+convect);
    float core = smoothstep(0.27,0.87,base.g);
    vec3 radiance = mix(vec3(1.0,0.35,0.043), vec3(1.0,0.87,0.51),edge*flame);
    vec3 gas = base*(1.0+(0.22+0.56*core)*convect);
    gas += max(radiance-gas,vec3(0.0))*flame*(0.3+0.47*edge);
    base = mix(base,gas,fire);
  }
  float pane = smoothstep(0.359,0.365,p.x) * (1.0-smoothstep(0.951,0.963,p.x))
             * smoothstep(0.137-p.x*0.169,0.152-p.x*0.169,p.y)
             * (1.0-smoothstep(0.565,0.637,p.y)) * smoothstep(0.01,0.09,base.b-base.r);
  if (pane>0.0) {
    float wind = 0.009*sin(t*0.85+p.y*8.8) + 0.003*sin(t*1.47-p.y*19.1);
    float snow = 0.46*flakes(p+vec2(wind,0.0),16.0,vec2(-0.21,0.81),t)
               + 0.34*flakes(p+vec2(wind*0.41,0.0),33.0,vec2(-0.17,0.92),t);
    base += vec3(0.84,0.91,1.0)*snow*pane;
  }
  return base;
}

float waterHorizon() { return 0.0; }
`;

const SCENE_5_NEOTOKYO_GLSL = `
${WINDOW_GLIDE}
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

// The path is a function of height, so a rivulet follows its leading
// bead exactly. The varying slope alternates adhesion and fast run-off.
float runnel(float y, float seed) {
  return 0.0023*sin(y*23.0+seed) + 0.0013*sin(y*54.0+seed*6.0)
       + 0.00044*sin(y*136.0+seed*3.0);
}

vec3 rainOnPane(vec2 p, vec3 base, float t, float columns, float scale) {
  float lane = floor(p.x * columns);
  vec2 seed = hash22(vec2(lane,columns));
  float clock = t*(0.061 + 0.082*seed.x) + seed.y*10.0;
  float phase = fract(clock);
  float k = seed.y*31.0 + floor(clock)*2.34;
  float glide = glassTravel(phase,seed,floor(clock));
  float y = -0.18 + 1.52*glide;
  float x = (lane + 0.33 + 0.34*fract(k*0.74))/columns;
  float fall = y-p.y;
  if (fall < -0.16 || fall > 0.30 || seed.x < 0.11) return base;
  float radius = scale * (0.0049+0.0063*seed.y*seed.y);
  float winding = runnel(p.y,k);
  float dx = (p.x-x-winding)*1.777;
  float age = smoothstep(0.0,0.24,fall);
  float trail = (1.0-smoothstep(0.0, radius*(0.72-0.28*age), abs(dx)))
                * (1.0-age) * smoothstep(0.0,0.012,fall);
  if (trail > 0.0) {
    vec3 wet = texture(u_photo,p+vec2(dx*1.85,0.003)).rgb;
    float border = smoothstep(0.2,0.6,abs(dx)/radius);
    float film = noise2(vec2(lane*4.27,p.y*112.0));
    base = mix(base,wet*0.71+vec3(0.042,0.067,0.078)+0.26*border,trail*(0.38+0.56*film));
    base += vec3(0.055,0.086,0.129)*trail*film*(1.0-border);
  }
  vec2 d = vec2((p.x-x-runnel(y,k))*1.777,-fall) / radius;
  d.y *= 0.69;
  d.x *= 1.0+0.21*clamp(-d.y,-1.0,1.0);
  // Smaller beads are picked up as the leading drop reaches them.
  float row = floor(p.y*13.0);
  float dotY = (row + 0.22 + 0.56*hash12(vec2(row,k)))/13.0;
  vec2 bead = vec2((p.x-x-runnel(dotY,k))*1.777,p.y-dotY) / (radius*0.34);
  float pickup = 1.0 - smoothstep(0.07,0.15,dotY-y);
  if (dotY > y && length(bead) < length(d)) d = bead / max(pickup,0.001);
  float r2 = dot(d,d);
  if (r2 >= 1.12) return base;
  float z = sqrt(max(0.0,1.0-r2));
  vec2 shift = vec2(0.018,0.037) * d * (0.9+z) * scale;
  vec3 lens = texture(u_photo,p-shift+vec2(0.0,0.012)).rgb;
  float gleam = 1.0-smoothstep(0.04,0.28,length(d-vec2(-0.31,-0.42)));
  float rim = smoothstep(0.42,0.96,r2);
  vec3 light = mix(vec3(0.67,0.83,1.0),vec3(1.0,0.72,0.45),smoothstep(0.34,0.79,lens.r));
  lens *= 0.78 - 0.54*rim;
  float underside = smoothstep(0.1,0.91,d.y) * smoothstep(0.09,0.55,r2);
  lens += light * (0.83*gleam + 0.5*underside + 0.058*z);
  return mix(base,lens,0.89*(1.0-smoothstep(0.64,1.12,r2)));
}

vec3 renderScene(vec2 p, vec3 base, float t) {
  float pane = 1.0 - smoothstep(0.766,0.87,p.y);
  if (pane <= 0.0) return base;
  vec3 wet = rainOnPane(p,base,t,26.0,1.08);
  wet = rainOnPane(p,wet,t*0.83+7.1,40.0,0.65);
  return mix(base,wet,pane);
}

float waterHorizon() { return 0.0; }
`;

const COMMON_FRAGMENT_MAIN_GLSL = `
void main() {
  vec2 uv = v_uv;
  float aspect = max(u_resolution.x / max(u_resolution.y, 1.0), 0.25);
  vec2 p = u_frame.xy + vec2(uv.x, 1.0-uv.y)*u_frame.zw;
  vec3 base = texture(u_photo,p).rgb;
  vec3 col = u_motion > 0.5 ? renderScene(p,base,u_time) : base;

  // Embedded textures are already display-referred. Keep the original grade
  // near the default 21:30 profile instead of applying a second film curve.
  float daylight = clamp(u_daylight,0.0,1.0);
  float light = 0.92 + 0.08*(1.0-u_nightFactor) + daylight*0.065;
  vec3 tint = mix(vec3(1.0),u_skyTint,0.36);
  col *= light * tint;
  col += (1.0-col)*daylight*0.052*smoothstep(0.05,0.88,uv.y);
  if (u_frame.w > 1.0) {
    float edge = min(p.y, 1.0-p.y);
    float feather = min(0.09, (u_frame.w-1.0)*0.35);
    col = mix(vec3(0.024,0.043,0.078), col, smoothstep(0.0,feather,edge));
  }
#ifndef LOCAL_TOUCH
  col += vec3(0.72,0.90,1.0) * touchLight(uv,aspect,waterHorizon());
#endif
  col += evalWorldHarmoniaBloom(uv, aspect, u_time) * 0.68;
  col = clamp(col, 0.0, 1.0);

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
  SCENE_5_NEOTOKYO_GLSL,
  GARDEN_GLSL,
  MOUNTAIN_GLSL,
]);

export const SCENE_FRAGMENT_SHADERS = Object.freeze(
  SCENE_BODIES_GLSL.map((body) => `${COMMON_FRAGMENT_HEADER_GLSL}${body}${COMMON_FRAGMENT_MAIN_GLSL}`)
);

// A driver can accept WebGL2 yet reject a particular effects program.
// A canvas with a GL context cannot then be reopened with a 2D context.
// Keep its still image, crop, time of day, fades and sleep dimmer working.
const STILL_FRAGMENT = COMMON_FRAGMENT_HEADER_GLSL + `
#define LOCAL_TOUCH
vec3 evalWorldHarmoniaBloom(vec2 uv,float aspect,float t) { return vec3(0.0); }
vec3 renderScene(vec2 p,vec3 base,float t) { return base; }
` + COMMON_FRAGMENT_MAIN_GLSL;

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
    if (scene.pond) {
      // Pond reflections respond in the same pass as the rain.
      const pondY = Math.max(height * 0.58, height * (1 - Math.min((1 - bm.y) * 0.72, 0.418)));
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
      // Bioluminescent grotto pulse rings + floating plankton spores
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
    } else if (scene.id === 'mountain-cat') {
      // Reflected light, without concentric interface rings.
      ctx.globalAlpha = amp*0.17;
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(bx,by,scale*(0.011+progress*0.013),0,Math.PI*2);
      ctx.fill();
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

  const opacity = ctx.globalAlpha ?? 1;
  const photo = state.photos?.[scene.id];
  const frame = state.frames?.get(scene.id);
  if (photo && frame) {
    const [x, y, w, h] = frame;
    const { naturalWidth: iw, naturalHeight: ih } = photo;
    if (h > 1) {
      const top = -y * height / h;
      const bottom = top + height / h;
      ctx.fillStyle = '#060b14';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(photo, x * iw, 0, w * iw, ih, 0, top, width, bottom - top);
      const veil = ctx.createLinearGradient(0, top, 0, bottom);
      const feather = Math.min(0.09, (h - 1) * 0.35);
      veil.addColorStop(0, '#060b14');
      veil.addColorStop(feather, '#060b1400');
      veil.addColorStop(1 - feather, '#060b1400');
      veil.addColorStop(1, '#060b14');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.drawImage(photo, x * iw, y * ih, w * iw, h * ih, 0, 0, width, height);
    }
    if (!state.reducedMotion && (scene.pond || scene.id === 'neotokyo-glass' || scene.id === 'mountain-cat')) {
      paintRain(ctx, scene.id, t, width, height, frame, photo, ripples, blooms);
    }
    const shade = daylight * 0.05 - (state.nightFactor || 0) * 0.075;
    ctx.fillStyle = shade > 0 ? '#fff7e9' : '#06102a';
    ctx.globalAlpha = opacity * Math.abs(shade);
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = opacity;
  } else {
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
  }

  // Kyoto projects these events into the reflection pass above.
  for (const rp of scene.pond || scene.id === 'mountain-cat' ? [] : ripples) {
    const rx = rp.x * width;
    const ry = rp.y * height;
    const rr = (0.02 + rp.progress * 0.28) * Math.max(width, height);
    const alpha = Math.max(0, (1 - rp.progress) * 0.42 * (rp.strength ?? 1));
    ctx.strokeStyle = pal.glow;
    ctx.globalAlpha = opacity * alpha;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = opacity;

  // World-specific Harmonia blooms on Canvas2D fallback
  if (blooms.length > 0) {
    renderHarmoniaBlooms2D(ctx, width, height, scene, blooms, t);
  }

  // Exponential sleep ritual luminance veil
  if (sleepDim < 0.999) {
    ctx.globalAlpha = opacity * clamp01(1 - sleepDim);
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

    this.photos = options.photos || {};
    this._frames = new Map();
    this._portrait = [];
    this.immersive = false;
    this.folded = Boolean(options.folded);
    this._zoom = 0;

    if (options.circadianProfile && typeof options.circadianProfile === 'object') {
      this.setCircadianProfile(options.circadianProfile, true);
    }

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
          this._onLost = event => event.preventDefault();
          this._onRestore = () => {
            this._scenePrograms.fill(null);
            this._setupWebGL2(gl);
            this.resize();
          };
          this.canvas.addEventListener?.('webglcontextlost', this._onLost);
          this.canvas.addEventListener?.('webglcontextrestored', this._onRestore);
          return;
        }
      } catch (error) {
        console.warn('WebGL setup failed', error);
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
    this._pond = null;
    this._pondFailed = false;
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
    const link = source => {
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, source);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(fs);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) return prog;
      const info = [gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs), gl.getProgramInfoLog(prog)].filter(Boolean).join('\n');
      gl.deleteProgram(prog);
      throw new Error(info || 'Program link failed');
    };
    let prog, still = false;
    try {
      prog = link(buildSceneFragmentShader(idx));
    } catch (err) {
      console.warn('Using still scene', WORLD_SCENES[idx].id, err.message);
      prog = link(STILL_FRAGMENT);
      still = true;
    }

    const entry = {
      scene: WORLD_SCENES[idx],
      still,
      texture: null,
      program: prog,
      uniforms: {
        u_resolution: gl.getUniformLocation(prog, 'u_resolution'),
        u_time: gl.getUniformLocation(prog, 'u_time'),
        u_photo: gl.getUniformLocation(prog, 'u_photo'),
        u_pond: gl.getUniformLocation(prog, 'u_pond'),
        u_frame: gl.getUniformLocation(prog, 'u_frame'),
        u_motion: gl.getUniformLocation(prog, 'u_motion'),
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

    this._portrait.length = 0;
    this._zoom = this.immersive ? 2 : Number(this.folded);
    for (const [id, image] of Object.entries(this.photos)) {
      const full = photoFrame(id, targetW, targetH, image.naturalWidth, image.naturalHeight);
      const compact = portraitFrame(id, cssW, cssH, image.naturalWidth, image.naturalHeight);
      const open = compact && portraitFrame(id, cssW, cssH, image.naturalWidth, image.naturalHeight, true);
      const frame = new Float32Array(this.immersive || !compact ? full : this.folded ? open : compact);
      this._frames.set(id, frame);
      if (compact) this._portrait.push({ frame, full, open, compact });
    }
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    if (this.backend === 'webgl2' && this.gl) {
      this.gl.viewport(0, 0, targetW, targetH);
    }
  }

  photoCenterY() {
    const frame = this._frames.get(this.sceneTo.id);
    // The portrait control area sits below the scene. Center a landscape
    // postcard on the visible subject rather than on the device midpoint.
    return frame && frame[3] > 1 ? (0.43 - frame[1]) / frame[3] : 0.5;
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

    // A quick return should retrace the dissolve without a jump in
    // exposure. smoothstep(1-x) == 1-smoothstep(x) in both passes.
    if (nextScene === this.sceneTo) return nextScene;
    if (nextScene === this.sceneFrom && this.transitionProgress < 1) {
      this.sceneFrom = this.sceneTo;
      this.sceneTo = nextScene;
      this.transitionProgress = 1-this.transitionProgress;
      this.transitionElapsedSec = this.transitionProgress*this.crossfadeDurationSec;
      return nextScene;
    }
    // A third selection starts from the currently dominant shot.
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
    this.clockSec += dt;

    const zoomTarget = this.immersive ? 2 : Number(this.folded);
    if (this._portrait.length && this._zoom !== zoomTarget) {
      const delta = zoomTarget - this._zoom;
      this._zoom += this.reducedMotion || Math.abs(delta) < 0.002 ? delta : delta * (1 - Math.exp(-dt * 10));
      const wide = this._zoom >= 1;
      const mix = wide ? this._zoom - 1 : this._zoom;
      for (const { frame, full, open, compact } of this._portrait) {
        const from = wide ? open : compact;
        const to = wide ? full : open;
        for (let i = 0; i < 4; i++) frame[i] = from[i] + mix * (to[i] - from[i]);
      }
    }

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

  _bindPhoto(gl, entry) {
    const target = gl.TEXTURE_2D;
    gl.activeTexture(gl.TEXTURE0);
    if (entry.texture) {
      gl.bindTexture(target, entry.texture);
      return;
    }

    // Only the two scenes being blended need GPU storage. Keep decoded
    // sources available for revisits, Canvas2D, and context restoration.
    for (const old of this._scenePrograms) {
      if (old?.texture && old.scene !== this.sceneFrom && old.scene !== this.sceneTo) {
        gl.deleteTexture(old.texture);
        old.texture = null;
      }
    }
    entry.texture = gl.createTexture();
    gl.bindTexture(target, entry.texture);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const image = this.photos[entry.scene.id];
    if (image) {
      gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      if (entry.scene.pond && gl.generateMipmap) {
        gl.generateMipmap(target);
        gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
    } else {
      const color = parseInt(entry.scene.palette.bgDark.slice(1), 16);
      gl.texImage2D(target, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
        new Uint8Array([color >> 16, color >> 8, color, 255]));
    }
  }

  _drawScenePassGL(gl, entry, w, h, alpha) {
    const u = entry.uniforms;
    const frame = this._frames.get(entry.scene.id) || [0,0,1,1];
    // Two ponds have different shorelines. Reuse the same off-screen field
    // sequentially even when one rainy scene dissolves into the other.
    if (this._pond && entry.scene.pond && !entry.still) {
      this._pond.render(this.shaderTimeSec, frame, this.ripples.getActive(this.clockSec),
        this.blooms.getActive(this.clockSec), entry.scene.id === 'garden-eaves');
      gl.viewport(0,0,w,h);
      gl.bindVertexArray(this._vao);
      if (alpha < 1) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      }
    }
    gl.useProgram(entry.program);
    gl.uniform2f(u.u_resolution, w, h);
    gl.uniform1f(u.u_time, this.shaderTimeSec);
    gl.uniform1i(u.u_sceneFrom, this.sceneFrom.index);
    gl.uniform1i(u.u_sceneTo, this.sceneTo.index);
    gl.uniform1f(u.u_transition, this.transitionProgress);
    gl.uniform1f(u.u_alpha, alpha);
    gl.uniform2f(u.u_pointer, this.pointer.x, 1.0 - this.pointer.y);
    if (typeof gl.createTexture === 'function') this._bindPhoto(gl, entry);
    gl.uniform1i(u.u_photo, 0);
    if (u.u_pond) gl.uniform1i(u.u_pond, this._pond ? 1 : 0);
    gl.uniform4fv(u.u_frame, frame);
    const staticPhoto = this.reducedMotion || (entry.scene.pond && !this._pond);
    gl.uniform1f(u.u_motion, staticPhoto ? 0 : 1);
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
    if (gl.isContextLost?.()) return;
    const w = this.canvas.width || 1440;
    const h = this.canvas.height || 900;

    const showingPond = this.sceneTo.pond || (this.sceneFrom.pond && this.transitionProgress < 0.999);
    if (showingPond && !this.reducedMotion && gl.drawArraysInstanced && !this._pondFailed) {
      if (!this._pond) {
        try {
          this._pond = createPondPass(gl, compileShader);
        } catch (error) {
          this._pondFailed = true;
          console.warn('Pond pass unavailable', error);
        }
      }
    } else if (this._pond) {
      this._pond.destroy();
      this._pond = null;
    }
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
      photos: this.photos,
      reducedMotion: this.reducedMotion,
      frames: this._frames,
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
      this.canvas.removeEventListener?.('webglcontextlost', this._onLost);
      this.canvas.removeEventListener?.('webglcontextrestored', this._onRestore);
      try {
        this._pond?.destroy();
        if (this._vao) this.gl.deleteVertexArray(this._vao);
        for (let i = 0; i < this._scenePrograms.length; i += 1) {
          const entry = this._scenePrograms[i];
          if (entry?.texture) this.gl.deleteTexture(entry.texture);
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
      stillFallback: Boolean(this._scenePrograms[this.sceneTo.index]?.still),
      photosLoaded: this._frames.size,
      hasPhoto: this._frames.has(this.sceneTo.id),
      photoCrop: Array.from(this._frames.get(this.sceneTo.id) || []),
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
