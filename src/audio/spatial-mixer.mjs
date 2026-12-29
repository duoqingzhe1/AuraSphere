// AuraSphere · Spatial Audio Engine, Sanctuary Convolution Reverb & Curated World Recipes
// Pure WebAudio procedural spatial mixer with 64-bin FFT reactivity, Harmonia 8-string pad & Sleep fade.

import {
  SOUND_CHANNELS,
  SOUND_CHANNEL_IDS,
  SOUND_CHANNEL_MAP,
  clamp,
  computeSpatialAcousticParams,
  createFoleyChannelRig,
  createSeededRng,
  createSharedNoiseBank,
  playCompletionBowl,
  synthesizeSingingBowlHit,
} from './dsp-channels.mjs';

import {
  BINAURAL_MODES,
  BINAURAL_MODE_IDS,
  BINAURAL_MODE_MAP,
  COMPOSER_MOODS,
  COMPOSER_MOOD_IDS,
  COMPOSER_MOOD_MAP,
  GenerativeComposer,
} from './generative-composer.mjs';

import {
  HARMONIA_KEYCAPS,
  HARMONIA_KEYS,
  HARMONIA_VOICES,
  HARMONIA_VOICE_IDS,
  HARMONIA_VOICE_MAP,
  midiToNoteName,
  resolveHarmoniaScaleVoicing,
  resolveHarmoniaStringIndex,
  synthesizeHarmoniaPluck,
} from './harmonia-instrument.mjs';

import {
  SLEEP_PRESETS,
  SLEEP_PRESET_IDS,
  SLEEP_PRESET_MAP,
  SleepRitualController,
  computeSleepFadeEnvelope,
  formatSleepCountdown,
} from './sleep-ritual.mjs';

export {
  SOUND_CHANNELS,
  SOUND_CHANNEL_IDS,
  SOUND_CHANNEL_MAP,
  computeSpatialAcousticParams,
  synthesizeSingingBowlHit,
  playCompletionBowl,
  COMPOSER_MOODS,
  COMPOSER_MOOD_IDS,
  COMPOSER_MOOD_MAP,
  BINAURAL_MODES,
  BINAURAL_MODE_IDS,
  BINAURAL_MODE_MAP,
  GenerativeComposer,
  HARMONIA_KEYS,
  HARMONIA_KEYCAPS,
  HARMONIA_VOICES,
  HARMONIA_VOICE_IDS,
  HARMONIA_VOICE_MAP,
  midiToNoteName,
  resolveHarmoniaStringIndex,
  resolveHarmoniaScaleVoicing,
  synthesizeHarmoniaPluck,
  SLEEP_PRESETS,
  SLEEP_PRESET_IDS,
  SLEEP_PRESET_MAP,
  formatSleepCountdown,
  computeSleepFadeEnvelope,
  SleepRitualController,
};

export const SCENE_CROSSFADE_SEC = 1.6;
const CUSTOM_MIX_STORAGE_KEY = 'aurasphere.customMixes.v1';

export const SCENE_RECIPES = Object.freeze({
  'kyoto-rain': Object.freeze({
    id: 'kyoto-rain',
    title: '京都夜雨 · 金阁听雨',
    shortTitle: '京都夜雨',
    subtitle: 'Pavilion Eaves & Felt Piano',
    composerMood: 'zen',
    composerLevel: 0.62,
    binauralMode: 'alpha',
    binauralLevel: 0.14,
    reverbMix: 0.44,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.72, x: -0.28, y: 0.28 }),
      tide: Object.freeze({ level: 0.00, x: 0.30, y: 0.65 }),
      wind: Object.freeze({ level: 0.26, x: 0.42, y: 0.44 }),
      hearth: Object.freeze({ level: 0.00, x: -0.20, y: 0.30 }),
      vinyl: Object.freeze({ level: 0.14, x: 0.10, y: 0.20 }),
      chime: Object.freeze({ level: 0.34, x: 0.54, y: 0.36 }),
    }),
  }),

  'aurora-fjord': Object.freeze({
    id: 'aurora-fjord',
    title: '冰岛极光 · 午夜峡湾',
    shortTitle: '冰岛极光',
    subtitle: 'Midnight Fjord Swell & Lydian Aurora',
    composerMood: 'cosmos',
    composerLevel: 0.68,
    binauralMode: 'theta',
    binauralLevel: 0.16,
    reverbMix: 0.58,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.00, x: -0.35, y: 0.50 }),
      tide: Object.freeze({ level: 0.44, x: -0.38, y: 0.62 }),
      wind: Object.freeze({ level: 0.54, x: 0.46, y: 0.48 }),
      hearth: Object.freeze({ level: 0.00, x: 0.00, y: 0.35 }),
      vinyl: Object.freeze({ level: 0.08, x: -0.12, y: 0.25 }),
      chime: Object.freeze({ level: 0.30, x: 0.58, y: 0.52 }),
    }),
  }),

  'abyssal-glow': Object.freeze({
    id: 'abyssal-glow',
    title: '深海微光 · 蓝洞银鱼',
    shortTitle: '深海微光',
    subtitle: 'Blue Grotto & Sanctuary Pad',
    composerMood: 'cosmos',
    composerLevel: 0.64,
    binauralMode: 'theta',
    binauralLevel: 0.18,
    reverbMix: 0.64,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.16, x: -0.42, y: 0.72 }),
      tide: Object.freeze({ level: 0.74, x: 0.24, y: 0.54 }),
      wind: Object.freeze({ level: 0.18, x: -0.32, y: 0.68 }),
      hearth: Object.freeze({ level: 0.00, x: 0.00, y: 0.40 }),
      vinyl: Object.freeze({ level: 0.10, x: 0.08, y: 0.30 }),
      chime: Object.freeze({ level: 0.28, x: 0.46, y: 0.60 }),
    }),
  }),

  'golden-coast': Object.freeze({
    id: 'golden-coast',
    title: '落日胶片 · 海岬晚霞',
    shortTitle: '落日胶片',
    subtitle: '35mm Sunset Surf & Warm Maj9 Rhodes',
    composerMood: 'lofi',
    composerLevel: 0.66,
    binauralMode: 'alpha',
    binauralLevel: 0.14,
    reverbMix: 0.36,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.00, x: -0.30, y: 0.40 }),
      tide: Object.freeze({ level: 0.58, x: -0.44, y: 0.46 }),
      wind: Object.freeze({ level: 0.34, x: 0.40, y: 0.38 }),
      hearth: Object.freeze({ level: 0.00, x: 0.15, y: 0.30 }),
      vinyl: Object.freeze({ level: 0.46, x: 0.16, y: 0.16 }),
      chime: Object.freeze({ level: 0.22, x: 0.52, y: 0.42 }),
    }),
  }),

  'alpine-hearth': Object.freeze({
    id: 'alpine-hearth',
    title: '雪夜木屋 · 壁炉暖火',
    shortTitle: '雪夜壁炉',
    subtitle: 'Timber Cabin Hearth & Distant Snow Breeze',
    composerMood: 'zen',
    composerLevel: 0.56,
    binauralMode: 'delta',
    binauralLevel: 0.15,
    reverbMix: 0.34,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.00, x: -0.40, y: 0.55 }),
      tide: Object.freeze({ level: 0.00, x: 0.30, y: 0.60 }),
      wind: Object.freeze({ level: 0.42, x: 0.58, y: 0.66 }),
      hearth: Object.freeze({ level: 0.78, x: -0.12, y: 0.18 }),
      vinyl: Object.freeze({ level: 0.32, x: 0.22, y: 0.20 }),
      chime: Object.freeze({ level: 0.10, x: -0.48, y: 0.58 }),
    }),
  }),

  'neotokyo-glass': Object.freeze({
    id: 'neotokyo-glass',
    title: '微雨窗景 · 城市霓虹',
    shortTitle: '微雨窗景',
    subtitle: 'Rainy Window Bokeh & Midnight Lo-Fi',
    composerMood: 'lofi',
    composerLevel: 0.70,
    binauralMode: 'beta',
    binauralLevel: 0.16,
    reverbMix: 0.46,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.66, x: 0.30, y: 0.34 }),
      tide: Object.freeze({ level: 0.14, x: -0.45, y: 0.74 }),
      wind: Object.freeze({ level: 0.22, x: -0.36, y: 0.52 }),
      hearth: Object.freeze({ level: 0.18, x: -0.14, y: 0.28 }),
      vinyl: Object.freeze({ level: 0.42, x: 0.14, y: 0.16 }),
      chime: Object.freeze({ level: 0.20, x: 0.48, y: 0.44 }),
    }),
  }),
  // Two quiet listening rooms. Start with the natural tracks alone.
  'garden-eaves': Object.freeze({
    id: 'garden-eaves', title: '江南檐雨 · 水榭听雨', shortTitle: '江南檐雨',
    subtitle: 'Rain on Tiles & Leaves',
    composerMood: 'off', composerLevel: 0.32,
    binauralMode: 'off', binauralLevel: 0.10, reverbMix: 0.25,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.72, x: 0.15, y: 0.26 }),
      tide: Object.freeze({ level: 0, x: -0.14, y: 0.71 }),
      wind: Object.freeze({ level: 0.15, x: -0.41, y: 0.57 }),
      hearth: Object.freeze({ level: 0, x: -0.41, y: 0.39 }),
      vinyl: Object.freeze({ level: 0, x: -0.06, y: 0.15 }),
      chime: Object.freeze({ level: 0, x: 0.54, y: 0.35 }),
    }),
  }),
  'mountain-cat': Object.freeze({
    id: 'mountain-cat', title: '山居有猫 · 雾过青山', shortTitle: '山居有猫',
    subtitle: 'Forest Mist & Distant Rain',
    composerMood: 'off', composerLevel: 0.26,
    binauralMode: 'off', binauralLevel: 0.10, reverbMix: 0.17,
    channels: Object.freeze({
      rain: Object.freeze({ level: 0.52, x: -0.19, y: 0.54 }),
      tide: Object.freeze({ level: 0, x: 0.30, y: 0.65 }),
      wind: Object.freeze({ level: 0.10, x: 0.33, y: 0.65 }),
      hearth: Object.freeze({ level: 0, x: -0.20, y: 0.30 }),
      vinyl: Object.freeze({ level: 0, x: 0.10, y: 0.20 }),
      chime: Object.freeze({ level: 0, x: 0.54, y: 0.36 }),
    }),
  }),
});

export const SCENE_RECIPE_IDS = Object.freeze(Object.keys(SCENE_RECIPES));
export const SCENE_RECIPE_LIST = Object.freeze(SCENE_RECIPE_IDS.map((id) => SCENE_RECIPES[id]));

/**
 * Synthesizes a lush stereo hall/sanctuary convolution impulse response in pure Float32 math.
 * Features 14ms pre-delay, decorrelated early cedar/stone reflections, and progressive HF air damping.
 */
export function synthesizeSanctuaryImpulseResponse(
  sampleRate = 44100,
  durationSec = 2.9,
  decaySec = 1.95,
  seed = 20261227
) {
  const sr = Math.max(8000, Math.floor(sampleRate));
  const dur = clamp(durationSec, 0.5, 6.0);
  const tau = clamp(decaySec, 0.25, 5.0);
  const len = Math.floor(sr * dur);

  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rngL = createSeededRng(seed ^ 0x517cc1b7);
  const rngR = createSeededRng(seed ^ 0x27d4eb2f);

  // Decorrelated stereo early reflections (ms, ampL, ampR)
  const earlyTaps = [
    [0.014, 0.48, 0.36],
    [0.021, -0.32, 0.44],
    [0.029, 0.36, -0.28],
    [0.039, 0.26, 0.31],
    [0.052, -0.24, 0.22],
    [0.068, 0.19, -0.23],
    [0.087, 0.15, 0.17],
  ];

  for (const [sec, aL, aR] of earlyTaps) {
    const idx = Math.floor(sec * sr);
    if (idx < len) {
      left[idx] += aL;
      right[idx] += aR;
    }
  }

  // Diffuse sanctuary tail with progressive high-frequency air damping
  const preDelaySamples = Math.floor(0.014 * sr);
  let lpL = 0;
  let lpR = 0;

  for (let i = preDelaySamples; i < len; i += 1) {
    const t = (i - preDelaySamples) / sr;
    const bloom = t < 0.045 ? t / 0.045 : 1.0;
    const decayEnv = Math.exp((-3.0 * t) / tau) * bloom;
    // Progressive air-damping one-pole coefficient: bright early -> warm velvety tail
    const alpha = clamp(0.58 * Math.exp(-t * 0.65) + 0.12, 0.12, 0.72);

    const nL = rngL() * 2 - 1;
    const nR = rngR() * 2 - 1;
    lpL += alpha * (nL - lpL);
    lpR += alpha * (nR - lpR);

    left[i] += lpL * decayEnv * 0.52;
    right[i] += lpR * decayEnv * 0.52;
  }

  // Remove DC offset and soft-normalize below 0.75
  let meanL = 0;
  let meanR = 0;
  for (let i = 0; i < len; i += 1) {
    meanL += left[i];
    meanR += right[i];
  }
  meanL /= len;
  meanR /= len;

  let peak = 1e-6;
  for (let i = 0; i < len; i += 1) {
    left[i] -= meanL;
    right[i] -= meanR;
    const aL = Math.abs(left[i]);
    const aR = Math.abs(right[i]);
    if (aL > peak) peak = aL;
    if (aR > peak) peak = aR;
  }

  const scale = 0.72 / peak;
  const tailFade = Math.min(2048, Math.floor(len * 0.1));
  for (let i = 0; i < len; i += 1) {
    const fade = i >= len - tailFade ? (len - 1 - i) / Math.max(1, tailFade) : 1;
    left[i] *= scale * fade;
    right[i] *= scale * fade;
  }

  return { left, right, sampleRate: sr, durationSec: dur };
}

/**
 * Smooth exponential crossfade curve mapping [0, 1] -> [0, 1] with exact boundary endpoints.
 */
export function exponentialCrossfadeCurve(progress01) {
  const t = clamp(progress01, 0, 1);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const k = 4.2;
  return (1 - Math.exp(-k * t)) / (1 - Math.exp(-k));
}

/**
 * Pure interpolation between two mix snapshots over progress t in [0, 1].
 */
export function interpolateMixRecipes(fromMix, toMix, progress01) {
  const w = exponentialCrossfadeCurve(progress01);
  const lerp = (a, b) => w === 1 ? b : a + (b - a) * w;

  const channels = {};
  for (const id of SOUND_CHANNEL_IDS) {
    const def = SOUND_CHANNEL_MAP[id];
    const src = (fromMix && fromMix.channels && fromMix.channels[id]) || def;
    const dst = (toMix && toMix.channels && toMix.channels[id]) || def;
    channels[id] = {
      level: clamp(lerp(src.level ?? 0, dst.level ?? 0), 0, 1),
      x: clamp(lerp(src.x ?? def.defaultX, dst.x ?? def.defaultX), -1, 1),
      y: clamp(lerp(src.y ?? def.defaultY, dst.y ?? def.defaultY), 0, 1),
      muted: w < 0.5 ? Boolean(src.muted) : Boolean(dst.muted),
      solo: w < 0.5 ? Boolean(src.solo) : Boolean(dst.solo),
    };
  }

  return {
    sceneId: w < 0.5 ? (fromMix.sceneId ?? fromMix.id ?? 'kyoto-rain') : (toMix.sceneId ?? toMix.id ?? 'kyoto-rain'),
    composerMood: w < 0.5 ? (fromMix.composerMood ?? 'zen') : (toMix.composerMood ?? 'zen'),
    composerLevel: clamp(lerp(fromMix.composerLevel ?? 0.6, toMix.composerLevel ?? 0.6), 0, 1),
    binauralMode: w < 0.5 ? (fromMix.binauralMode ?? 'off') : (toMix.binauralMode ?? 'off'),
    binauralLevel: clamp(lerp(fromMix.binauralLevel ?? 0.15, toMix.binauralLevel ?? 0.15), 0, 1),
    reverbMix: clamp(lerp(fromMix.reverbMix ?? 0.44, toMix.reverbMix ?? 0.44), 0, 1),
    channels,
  };
}

/**
 * Validates and serializes a user custom mix snapshot into clean portable JSON object.
 */
export function serializeCustomMix(snapshot, meta = {}) {
  const id = String(meta.id || snapshot.id || `mix-${Date.now().toString(36)}`);
  const name = String(meta.name || snapshot.name || '灵境私享混音').trim().slice(0, 48) || '灵境私享混音';
  const sceneId = SCENE_RECIPES[snapshot.sceneId] ? snapshot.sceneId : 'kyoto-rain';
  const channels = {};

  for (const chId of SOUND_CHANNEL_IDS) {
    const def = SOUND_CHANNEL_MAP[chId];
    const raw = (snapshot.channels && snapshot.channels[chId]) || {};
    channels[chId] = {
      level: Number(clamp(raw.level ?? def.defaultLevel, 0, 1).toFixed(4)),
      x: Number(clamp(raw.x ?? def.defaultX, -1, 1).toFixed(4)),
      y: Number(clamp(raw.y ?? def.defaultY, 0, 1).toFixed(4)),
      muted: Boolean(raw.muted),
      solo: Boolean(raw.solo),
    };
  }

  return {
    schema: 'aurasphere.mix.v1',
    version: '1.0.0',
    id,
    name,
    sceneId,
    createdAt: meta.createdAt || snapshot.createdAt || new Date().toISOString(),
    masterVolume: Number(clamp(snapshot.masterVolume ?? 0.82, 0, 1).toFixed(4)),
    reverbMix: Number(clamp(snapshot.reverbMix ?? 0.44, 0, 1).toFixed(4)),
    composerMood: COMPOSER_MOOD_MAP[snapshot.composerMood] ? snapshot.composerMood : 'zen',
    composerLevel: Number(clamp(snapshot.composerLevel ?? 0.62, 0, 1).toFixed(4)),
    binauralMode: BINAURAL_MODE_MAP[snapshot.binauralMode] ? snapshot.binauralMode : 'off',
    binauralLevel: Number(clamp(snapshot.binauralLevel ?? 0.15, 0, 1).toFixed(4)),
    channels,
  };
}

/**
 * Parses and sanitizes a JSON string or raw object into a verified custom mix snapshot.
 */
export function deserializeCustomMix(input) {
  const parsed = typeof input === 'string' ? JSON.parse(input) : input;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid AuraSphere custom mix payload');
  }
  return serializeCustomMix(parsed, {
    id: parsed.id,
    name: parsed.name,
    createdAt: parsed.createdAt,
  });
}

function getBrowserStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage || null;
  } catch {
    return null;
  }
}

function readStorageMixes(fallbackList) {
  const store = getBrowserStorage();
  if (!store) return [...fallbackList];
  try {
    const raw = store.getItem(CUSTOM_MIX_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return arr.map((item) => deserializeCustomMix(item));
      }
    }
  } catch {}
  return [...fallbackList];
}

function writeStorageMixes(list) {
  const store = getBrowserStorage();
  if (!store) return false;
  try {
    store.setItem(CUSTOM_MIX_STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch { return false; }
}

export class SpatialAudioEngine {
  constructor({
    initialSceneId = 'kyoto-rain',
    seed = 20261227,
    audioContextFactory = null,
    onNote = null,
    onHarmoniaNote = null,
    harmoniaVoice = 'crystal-harp',
  } = {}) {
    this.seed = seed >>> 0;
    this._rng = createSeededRng(this.seed);
    this._audioContextFactory = audioContextFactory;
    this.onHarmoniaNote = onHarmoniaNote;

    const recipe = SCENE_RECIPES[initialSceneId] || SCENE_RECIPES['kyoto-rain'];
    this._activeSceneId = recipe.id;
    this._masterVolume = 0.82;
    this._sleepMultiplier = 1.0;
    this._reverbMix = recipe.reverbMix;
    this._playing = false;

    // Harmonia 8-string spatial instrument state
    this._harmoniaVoice = HARMONIA_VOICE_MAP[harmoniaVoice] ? harmoniaVoice : 'crystal-harp';
    this._harmoniaOctaveShift = 0;
    this._instrumentAwake = false;
    this._instrumentActiveUntilMs = 0;
    this._lastHarmoniaEvent = null;

    this._channels = {};
    for (const ch of SOUND_CHANNELS) {
      const rCh = recipe.channels[ch.id] || ch;
      this._channels[ch.id] = {
        id: ch.id,
        level: clamp(rCh.level ?? ch.defaultLevel, 0, 1),
        x: clamp(rCh.x ?? ch.defaultX, -1, 1),
        y: clamp(rCh.y ?? ch.defaultY, 0, 1),
        muted: false,
        solo: false,
      };
    }

    this.composer = new GenerativeComposer({
      seed: this.seed,
      mood: recipe.composerMood,
      level: recipe.composerLevel,
      binauralMode: recipe.binauralMode,
      binauralLevel: recipe.binauralLevel,
      onNote,
    });

    // Crossfade state
    this._crossfade = null;
    this._crossfadeTimer = null;

    // WebAudio graph handles (lazily initialized on user play/init/pluck)
    this._ctx = null;
    this._masterGain = null;
    this._dryBus = null;
    this._wetInput = null;
    this._ambientDryGate = null;
    this._ambientWetGate = null;
    this._wetGain = null;
    this._convolver = null;
    this._compressor = null;
    this._analyser = null;
    this._freqBins = new Uint8Array(32);
    this._timeBins = new Uint8Array(64);
    this._spectrum32 = new Float32Array(32);
    this._reactiveSmooth = { rms: 0.14, low: 0.18, mid: 0.14, high: 0.10 };
    this._channelRigs = {};
    this._foleyTickTimer = null;

    // Custom mixes store & state subscribers
    this._memoryMixes = [];
    this._customMixes = readStorageMixes(this._memoryMixes);
    this._subscribers = new Set();
  }

  get isPlaying() {
    return this._playing;
  }

  get activeSceneId() {
    return this._activeSceneId;
  }

  get harmoniaVoice() {
    return this._harmoniaVoice;
  }

  _getEffectiveMasterGain() {
    return clamp(this._masterVolume * this._sleepMultiplier, 0, 1);
  }

  subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    this._subscribers.add(listener);
    return () => {
      this._subscribers.delete(listener);
    };
  }

  _emitChange() {
    const snap = this.getState();
    for (const fn of this._subscribers) {
      try {
        fn(snap);
      } catch {}
    }
  }

  _resolveAudioContext() {
    if (this._ctx) return this._ctx;
    if (typeof this._audioContextFactory === 'function') {
      this._ctx = this._audioContextFactory();
    } else if (typeof globalThis.AudioContext === 'function') {
      this._ctx = new globalThis.AudioContext({ latencyHint: 'interactive' });
    } else if (typeof globalThis.webkitAudioContext === 'function') {
      this._ctx = new globalThis.webkitAudioContext();
    }
    if (this._ctx) {
      this._buildAudioGraph(this._ctx);
    }
    return this._ctx;
  }

  _buildAudioGraph(ctx) {
    this._dryBus = ctx.createGain();
    this._dryBus.gain.value = 1.0;

    this._wetInput = ctx.createGain();
    this._wetInput.gain.value = 1.0;

    // Dedicated ambient foley gates keep nature loops completely silent while _playing is false,
    // allowing Harmonia plucks to ring cleanly through Sanctuary Reverb without waking background beds.
    this._ambientDryGate = ctx.createGain();
    this._ambientDryGate.gain.value = this._playing ? 1.0 : 0.0;
    this._ambientDryGate.connect(this._dryBus);

    this._ambientWetGate = ctx.createGain();
    this._ambientWetGate.gain.value = this._playing ? 1.0 : 0.0;
    this._ambientWetGate.connect(this._wetInput);

    this._wetGain = ctx.createGain();
    this._wetGain.gain.value = this._reverbMix;

    // Synthesize stereo sanctuary convolution reverb impulse response
    const ir = synthesizeSanctuaryImpulseResponse(ctx.sampleRate, 2.8, 1.95, this.seed);
    const irBuffer = ctx.createBuffer(2, ir.left.length, ctx.sampleRate);
    irBuffer.getChannelData(0).set(ir.left);
    irBuffer.getChannelData(1).set(ir.right);

    this._convolver = ctx.createConvolver();
    this._convolver.buffer = irBuffer;

    this._masterGain = ctx.createGain();
    this._masterGain.gain.value =
      this._playing || this._instrumentAwake ? this._getEffectiveMasterGain() : 0;

    // Transparent sanctuary mastering limiter preventing clipping
    if (typeof ctx.createDynamicsCompressor === 'function') {
      this._compressor = ctx.createDynamicsCompressor();
      this._compressor.threshold.value = -8;
      this._compressor.knee.value = 14;
      this._compressor.ratio.value = 3.5;
      this._compressor.attack.value = 0.008;
      this._compressor.release.value = 0.22;
    }

    // 64-bin real-time FFT AnalyserNode -> 32 frequency bins
    if (typeof ctx.createAnalyser === 'function') {
      this._analyser = ctx.createAnalyser();
      this._analyser.fftSize = 64;
      this._analyser.smoothingTimeConstant = 0.82;
      this._freqBins = new Uint8Array(this._analyser.frequencyBinCount);
      this._timeBins = new Uint8Array(this._analyser.fftSize);
    }

    this._wetInput.connect(this._convolver);
    this._convolver.connect(this._wetGain);

    const preMaster = this._compressor || this._masterGain;
    this._dryBus.connect(preMaster);
    this._wetGain.connect(preMaster);

    if (this._compressor) {
      this._compressor.connect(this._masterGain);
    }

    if (this._analyser) {
      this._masterGain.connect(this._analyser);
      this._analyser.connect(ctx.destination);
    } else {
      this._masterGain.connect(ctx.destination);
    }

    const noiseBank = createSharedNoiseBank(ctx);
    for (const ch of SOUND_CHANNELS) {
      this._channelRigs[ch.id] = createFoleyChannelRig(ctx, ch.id, {
        dryInput: this._ambientDryGate,
        wetInput: this._ambientWetGate,
        noiseBank,
        rng: this._rng,
        onWindPeak: (gust) => {
          // Wind gusts naturally stir wind chimes when chimes channel is active
          const chimeRig = this._channelRigs.chime;
          const chimeState = this._channels.chime;
          if (chimeRig && chimeState && !chimeState.muted && chimeState.level > 0.05) {
            chimeRig.triggerOneShot({ velocity: clamp(gust * 0.65, 0.2, 0.72) });
          }
        },
      });
    }

    this.composer.attachAudio(ctx, {
      dryNode: this._dryBus,
      wetNode: this._wetInput,
    });

    this._syncAllChannelsToAudio(0.04);
  }

  _anySoloActive() {
    for (const id of SOUND_CHANNEL_IDS) {
      if (this._channels[id].solo) return true;
    }
    return false;
  }

  _syncAllChannelsToAudio(rampSec = 0.08) {
    if (!this._ctx) return;
    const anySolo = this._anySoloActive();
    for (const id of SOUND_CHANNEL_IDS) {
      const rig = this._channelRigs[id];
      if (rig) {
        rig.applySpatialState({ ...this._channels[id], anySolo, sceneId: this._activeSceneId }, rampSec);
      }
    }
    if (this._wetGain) {
      this._wetGain.gain.setTargetAtTime(
        this._reverbMix,
        this._ctx.currentTime,
        Math.max(0.02, rampSec * 0.35)
      );
    }
  }

  init() {
    const ctx = this._resolveAudioContext();
    if (ctx?.state === 'suspended') ctx.resume?.()?.catch?.(() => {});
    return Boolean(ctx);
  }

  play() {
    const ctx = this._resolveAudioContext();
    this._playing = true;

    if (ctx) {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {}
      }
      if (this._ambientDryGate) {
        this._ambientDryGate.gain.setTargetAtTime(1.0, ctx.currentTime, 0.14);
      }
      if (this._ambientWetGate) {
        this._ambientWetGate.gain.setTargetAtTime(1.0, ctx.currentTime, 0.14);
      }
      if (this._masterGain) {
        this._masterGain.gain.setTargetAtTime(this._getEffectiveMasterGain(), ctx.currentTime, 0.14);
      }
      this._syncAllChannelsToAudio(0.12);
      if (this._foleyTickTimer === null) {
        this._foleyTickTimer = setInterval(() => {
          if (!this._playing || !this._ctx) return;
          const nowSec = this._ctx.currentTime;
          for (const id of SOUND_CHANNEL_IDS) {
            const rig = this._channelRigs[id];
            if (rig) rig.tick(nowSec);
          }
        }, 90);
      }
    }

    this.composer.start();
    this._emitChange();
    return this._playing;
  }

  pause() {
    this._playing = false;
    this._instrumentAwake = false;
    this._instrumentActiveUntilMs = 0;
    if (this._ctx) {
      if (this._ambientDryGate) {
        this._ambientDryGate.gain.setTargetAtTime(0, this._ctx.currentTime, 0.12);
      }
      if (this._ambientWetGate) {
        this._ambientWetGate.gain.setTargetAtTime(0, this._ctx.currentTime, 0.12);
      }
      if (this._masterGain) {
        this._masterGain.gain.setTargetAtTime(0, this._ctx.currentTime, 0.12);
      }
    }
    if (this._foleyTickTimer !== null) {
      clearInterval(this._foleyTickTimer);
      this._foleyTickTimer = null;
    }
    this.composer.stop();
    this._emitChange();
    return this._playing;
  }

  togglePlay() {
    return this._playing ? this.pause() : this.play();
  }

  setMasterVolume(volume, rampSec = 0.08) {
    this._masterVolume = clamp(volume, 0, 1);
    if (this._ctx && this._masterGain && (this._playing || this._instrumentAwake)) {
      this._masterGain.gain.setTargetAtTime(
        this._getEffectiveMasterGain(),
        this._ctx.currentTime,
        Math.max(0.015, rampSec * 0.35)
      );
    }
    this._emitChange();
    return this._masterVolume;
  }

  getMasterVolume() {
    return this._masterVolume;
  }

  /**
   * Scales effective master gain by the Sleep Fade-Out Ritual multiplier (0..1)
   * without altering the user's configured _masterVolume readout.
   */
  setSleepVolumeMultiplier(multiplier, rampSec = 0.12) {
    this._sleepMultiplier = clamp(multiplier, 0, 1);
    if (this._ctx && this._masterGain && (this._playing || this._instrumentAwake)) {
      this._masterGain.gain.setTargetAtTime(
        this._getEffectiveMasterGain(),
        this._ctx.currentTime,
        Math.max(0.015, rampSec * 0.35)
      );
    }
    this._emitChange();
    return this._sleepMultiplier;
  }

  getSleepVolumeMultiplier() {
    return this._sleepMultiplier;
  }

  setHarmoniaVoice(voiceId) {
    if (HARMONIA_VOICE_MAP[voiceId]) {
      this._harmoniaVoice = voiceId;
      this._emitChange();
    }
    return this._harmoniaVoice;
  }

  setHarmoniaOctaveShift(octaveShift = 0) {
    this._harmoniaOctaveShift = clamp(
      Math.round(Number.isFinite(octaveShift) ? octaveShift : 0),
      -2,
      2
    );
    this._emitChange();
    return this._harmoniaOctaveShift;
  }

  getHarmoniaState(octaveShift = this._harmoniaOctaveShift) {
    const harmony = this.composer.getHarmonyContext(octaveShift);
    return {
      voice: this._harmoniaVoice,
      voiceMeta: HARMONIA_VOICE_MAP[this._harmoniaVoice],
      octaveShift: this._harmoniaOctaveShift,
      mood: harmony.mood,
      effectiveMood: harmony.effectiveMood,
      chordIndex: harmony.chordIndex,
      chordName: harmony.chordName,
      scalePitchClasses: harmony.scalePitchClasses,
      keys: HARMONIA_KEYS,
      strings: harmony.strings,
      lastNote: this._lastHarmoniaEvent,
    };
  }

  // Both the pad and the focus chime use the master bus, even with the soundscape off.
  _wakeInstrument(ctx, durationMs) {
    const wasSilentIdle = !this._playing && !this._instrumentAwake;
    this._instrumentAwake = true;
    this._instrumentActiveUntilMs = Math.max(this._instrumentActiveUntilMs, performance.now() + durationMs);

    if (ctx) {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {}
      }
      if (!this._playing) {
        if (this._ambientDryGate) this._ambientDryGate.gain.setValueAtTime(0, ctx.currentTime);
        if (this._ambientWetGate) this._ambientWetGate.gain.setValueAtTime(0, ctx.currentTime);
      }
      if (this._masterGain) {
        const effectiveGain = this._getEffectiveMasterGain();
        if (wasSilentIdle) {
          this._masterGain.gain.setValueAtTime(effectiveGain, ctx.currentTime);
        } else {
          this._masterGain.gain.setTargetAtTime(effectiveGain, ctx.currentTime, 0.015);
        }
      }
    }
  }

  /**
   * Plucks one of the 8 Harmonia spatial strings (0..7 or 'a'..'k' / 'A'..'K').
   * Automatically wakes the WebAudio context and routes the pluck into Sanctuary Reverb
   * while keeping ambient nature beds peacefully muted when _playing is false.
   */
  triggerHarmoniaString(
    indexOrKey,
    {
      velocity = 0.72,
      octaveShift = this._harmoniaOctaveShift,
      voice = null,
      normY = null,
    } = {}
  ) {
    const stringIndex = resolveHarmoniaStringIndex(indexOrKey);
    if (stringIndex < 0) return null;

    const ctx = this._resolveAudioContext();
    this._wakeInstrument(ctx, 2600);

    const harmony = this.composer.getHarmonyContext(octaveShift);
    const stringSpec = harmony.strings[stringIndex];
    const activeVoice = voice && HARMONIA_VOICE_MAP[voice] ? voice : this._harmoniaVoice;
    const clampedVelocity = clamp(velocity, 0.08, 1.0);
    const resolvedNormY = Number.isFinite(normY)
      ? clamp(normY, 0.08, 0.92)
      : Number((0.58 - stringSpec.pitchNorm * 0.22).toFixed(4));

    const synth = synthesizeHarmoniaPluck(
      ctx,
      { dryNode: this._dryBus, wetNode: this._wetInput },
      {
        midi: stringSpec.midi,
        freqHz: stringSpec.freqHz,
        pan: stringSpec.pan,
        velocity: clampedVelocity,
        voice: activeVoice,
      }
    );

    const noteEvent = {
      triggered: synth.played,
      played: synth.played,
      index: stringSpec.index,
      key: stringSpec.key,
      keycap: stringSpec.keycap,
      midi: stringSpec.midi,
      pitchClass: stringSpec.pitchClass,
      noteName: stringSpec.noteName,
      freqHz: stringSpec.freqHz,
      isChordTone: stringSpec.isChordTone,
      pan: stringSpec.pan,
      normX: stringSpec.normX,
      normY: resolvedNormY,
      pitchNorm: stringSpec.pitchNorm,
      velocity: clampedVelocity,
      voice: activeVoice,
      mood: harmony.mood,
      effectiveMood: harmony.effectiveMood,
      chordIndex: harmony.chordIndex,
      chordName: harmony.chordName,
      octaveShift: clamp(Math.round(Number.isFinite(octaveShift) ? octaveShift : 0), -2, 2),
      sceneId: this._activeSceneId,
    };

    this._lastHarmoniaEvent = noteEvent;
    if (typeof this.onHarmoniaNote === 'function') {
      this.onHarmoniaNote(noteEvent);
    }
    return noteEvent;
  }

  setReverbMix(mix, rampSec = 0.12) {
    this._reverbMix = clamp(mix, 0, 1);
    if (this._ctx && this._wetGain) {
      this._wetGain.gain.setTargetAtTime(
        this._reverbMix,
        this._ctx.currentTime,
        Math.max(0.02, rampSec * 0.35)
      );
    }
    this._emitChange();
    return this._reverbMix;
  }

  setChannelState(channelId, partial = {}, rampSec = 0.08) {
    const ch = this._channels[channelId];
    if (!ch) return null;
    if (partial.level !== undefined) ch.level = clamp(partial.level, 0, 1);
    if (partial.x !== undefined) ch.x = clamp(partial.x, -1, 1);
    if (partial.y !== undefined) ch.y = clamp(partial.y, 0, 1);
    if (partial.muted !== undefined) ch.muted = Boolean(partial.muted);
    if (partial.solo !== undefined) ch.solo = Boolean(partial.solo);
    // An edit during a transition pins this control, leaving other tracks in motion.
    if (this._crossfade) {
      for (const key of ['level', 'x', 'y', 'muted', 'solo']) {
        if (partial[key] === undefined) continue;
        for (const end of [this._crossfade.fromSnap, this._crossfade.toSnap]) {
          end.channels[channelId][key] = ch[key];
        }
      }
    }

    this._syncAllChannelsToAudio(rampSec);
    this._emitChange();
    return { ...ch };
  }

  setChannelLevel(channelId, level) {
    return this.setChannelState(channelId, { level });
  }

  setChannelPosition(channelId, x, y) {
    return this.setChannelState(channelId, { x, y });
  }

  toggleChannelMute(channelId) {
    const ch = this._channels[channelId];
    if (!ch) return null;
    return this.setChannelState(channelId, { muted: !ch.muted });
  }

  toggleChannelSolo(channelId) {
    const ch = this._channels[channelId];
    if (!ch) return null;
    return this.setChannelState(channelId, { solo: !ch.solo });
  }

  _keepDuringFade(key, value) {
    if (!this._crossfade) return;
    this._crossfade.fromSnap[key] = value;
    this._crossfade.toSnap[key] = value;
  }

  setComposerMood(mood) {
    const next = this.composer.setMood(mood);
    this._keepDuringFade('composerMood', this.composer.mood);
    this._emitChange();
    return next;
  }

  setComposerLevel(level) {
    const next = this.composer.setLevel(level);
    this._keepDuringFade('composerLevel', this.composer.level);
    this._emitChange();
    return next;
  }

  setBinauralMode(mode) {
    const next = this.composer.setBinauralMode(mode);
    this._keepDuringFade('binauralMode', this.composer.binauralMode);
    this._emitChange();
    return next;
  }

  setBinauralLevel(level) {
    const next = this.composer.setBinauralLevel(level);
    this._keepDuringFade('binauralLevel', this.composer.binauralLevel);
    this._emitChange();
    return next;
  }

  _cancelActiveCrossfade() {
    if (this._crossfadeTimer !== null) {
      clearInterval(this._crossfadeTimer);
      this._crossfadeTimer = null;
    }
    this._crossfade = null;
  }

  /**
   * Applies one of the 8 curated scene sound recipes with a 1.6-second smooth exponential crossfade.
   */
  applySceneRecipe(sceneId, { durationSec = SCENE_CROSSFADE_SEC, immediate = false } = {}) {
    const recipe = SCENE_RECIPES[sceneId];
    if (!recipe) return null;

    this._cancelActiveCrossfade();
    const fromSnap = this._captureCurrentMixSnapshot();
    const toSnap = {
      sceneId: recipe.id,
      composerMood: recipe.composerMood,
      composerLevel: recipe.composerLevel,
      binauralMode: recipe.binauralMode,
      binauralLevel: recipe.binauralLevel,
      reverbMix: recipe.reverbMix,
      channels: {},
    };

    for (const id of SOUND_CHANNEL_IDS) {
      const rCh = recipe.channels[id] || SOUND_CHANNEL_MAP[id];
      toSnap.channels[id] = {
        level: rCh.level ?? 0,
        x: rCh.x ?? 0,
        y: rCh.y ?? 0.3,
        muted: false,
        solo: false,
      };
    }

    this._activeSceneId = recipe.id;
    const durMs = Math.max(0, durationSec * 1000);

    if (immediate || durMs <= 16) {
      this._applyInterpolatedSnapshot(toSnap, 0.06);
      this._emitChange();
      return this.getState();
    }

    const startMs = performance.now();
    this._crossfade = { fromSnap, toSnap, startMs, durMs };

    // Immediately switch target harmonic mood & binaural frequency smoothly
    this.composer.setMood(toSnap.composerMood);
    this.composer.setBinauralMode(toSnap.binauralMode);

    this._crossfadeTimer = setInterval(() => {
      this.stepCrossfade(performance.now());
    }, 40);

    this._emitChange();
    return this.getState();
  }

  /**
   * Advances active crossfade deterministically to timestamp nowMs.
   */
  stepCrossfade(nowMs = performance.now()) {
    if (!this._crossfade) return false;
    const { fromSnap, toSnap, startMs, durMs } = this._crossfade;
    const progress = clamp((nowMs - startMs) / Math.max(1, durMs), 0, 1);
    const blended = interpolateMixRecipes(fromSnap, toSnap, progress);
    this._applyInterpolatedSnapshot(blended, 0.08, progress >= 1);

    if (progress >= 1) {
      this._cancelActiveCrossfade();
    }
    this._emitChange();
    return progress < 1;
  }

  _applyInterpolatedSnapshot(snap, rampSec = 0.08, updateMoodSwitch = true) {
    this._reverbMix = clamp(snap.reverbMix ?? this._reverbMix, 0, 1);
    for (const id of SOUND_CHANNEL_IDS) {
      const src = snap.channels[id];
      if (!src) continue;
      this._channels[id].level = clamp(src.level, 0, 1);
      this._channels[id].x = clamp(src.x, -1, 1);
      this._channels[id].y = clamp(src.y, 0, 1);
      this._channels[id].muted = Boolean(src.muted);
      this._channels[id].solo = Boolean(src.solo);
    }
    if (updateMoodSwitch) {
      this.composer.setMood(snap.composerMood);
      this.composer.setBinauralMode(snap.binauralMode);
    }
    this.composer.setLevel(snap.composerLevel, rampSec);
    this.composer.setBinauralLevel(snap.binauralLevel);
    this._syncAllChannelsToAudio(rampSec);
  }

  _captureCurrentMixSnapshot() {
    const channels = {};
    for (const id of SOUND_CHANNEL_IDS) {
      channels[id] = { ...this._channels[id] };
    }
    return {
      sceneId: this._activeSceneId,
      masterVolume: this._masterVolume,
      reverbMix: this._reverbMix,
      composerMood: this.composer.mood,
      composerLevel: this.composer.level,
      binauralMode: this.composer.binauralMode,
      binauralLevel: this.composer.binauralLevel,
      channels,
    };
  }

  /**
   * Triggers a warm multi-inharmonic modal singing-bowl chime for Focus Timer or Breathing rituals.
   */
  playCompletionBowl(options = {}) {
    const ctx = this._resolveAudioContext();
    const durationSec = clamp(options.durationSec ?? 5.2, 1.2, 8);
    if (ctx) this._wakeInstrument(ctx, durationSec * 1000);
    return playCompletionBowl(ctx, this._dryBus || (ctx && ctx.destination) || null, {
      baseFreq: options.baseFreq ?? 256,
      gain: clamp(options.gain ?? 0.44, 0, 0.9),
      pan: options.pan ?? 0,
      durationSec,
      wetDestination: this._wetInput || null,
    });
  }

  /**
   * Gently chimes or drops a resonant water droplet when the user interacts with the living canvas.
   */
  triggerInteractionRipple(normX = 0.5, normY = 0.5, velocity = 0.55) {
    if (!this._playing || !this._ctx) return { triggered: false };
    const chimeState = this._channels.chime;
    const rainState = this._channels.rain;
    const chimeRig = this._channelRigs.chime;
    const rainRig = this._channelRigs.rain;

    const noteIndex = Math.floor(clamp(1 - normY, 0, 0.999) * 7);
    let triggered = false;

    if (chimeRig && chimeState && !chimeState.muted && chimeState.level > 0.04) {
      chimeRig.triggerOneShot({
        noteIndex,
        velocity: clamp(velocity * (0.5 + chimeState.level * 0.6), 0.15, 0.85),
      });
      triggered = true;
    } else if (rainRig && rainState && !rainState.muted && rainState.level > 0.08) {
      const freqHz = 950 + clamp(1 - normY, 0, 1) * 1250 + (normX - 0.5) * 180;
      rainRig.triggerOneShot({ freqHz, velocity: clamp(velocity * 0.6, 0.15, 0.75) });
      triggered = true;
    }

    return { triggered, azimuth: clamp(normX * 2 - 1, -1, 1), noteIndex };
  }

  /**
   * Returns 64-bin FFT audio-reactive envelope { rms, low, mid, high, bass, spectrum32, isLiveAudio }.
   * Provides a serene breathing reactive envelope before first play so visual worlds breathe gracefully.
   */
  getAudioReactiveState(nowMs = performance.now()) {
    const t = nowMs * 0.001;
    let rawRms = 0;
    let rawLow = 0;
    let rawMid = 0;
    let rawHigh = 0;
    let liveDetected = false;

    const liveGate = this._playing || nowMs < this._instrumentActiveUntilMs;
    if (liveGate && this._analyser && this._ctx && this._ctx.state === 'running') {
      this._analyser.getByteFrequencyData(this._freqBins);
      this._analyser.getByteTimeDomainData(this._timeBins);

      let sumSq = 0;
      for (let i = 0; i < this._timeBins.length; i += 1) {
        const centered = (this._timeBins[i] - 128) / 128;
        sumSq += centered * centered;
      }
      rawRms = Math.min(1, Math.sqrt(sumSq / this._timeBins.length) * 3.2);

      let lowAcc = 0;
      let midAcc = 0;
      let highAcc = 0;
      for (let i = 0; i < 32; i += 1) {
        const v = this._freqBins[i] / 255;
        this._spectrum32[i] = v;
        if (i < 6) lowAcc += v;
        else if (i < 16) midAcc += v;
        else highAcc += v;
      }
      rawLow = lowAcc / 6;
      rawMid = midAcc / 10;
      rawHigh = highAcc / 16;
      liveDetected = rawRms > 0.002 || rawLow + rawMid + rawHigh > 0.005;
    }

    if (!liveDetected) {
      // Graceful organic breathing fallback shaped by active recipe energy weights
      const tideW = this._channels.tide.level;
      const hearthW = this._channels.hearth.level;
      const rainW = this._channels.rain.level;
      const chimeW = this._channels.chime.level;
      const windW = this._channels.wind.level;

      const breathSlow = 0.5 + 0.5 * Math.sin(t * 0.72);
      const breathMid = 0.5 + 0.5 * Math.sin(t * 1.18 + 1.1);
      const breathShimmer = 0.5 + 0.5 * Math.sin(t * 1.93 + 2.4);

      rawLow = clamp(0.14 + (0.14 + (tideW + hearthW) * 0.18) * breathSlow, 0.06, 0.65);
      rawMid = clamp(0.11 + (0.12 + (windW + rainW) * 0.15) * breathMid, 0.05, 0.58);
      rawHigh = clamp(0.08 + (0.09 + (chimeW + rainW) * 0.14) * breathShimmer, 0.04, 0.52);
      rawRms = clamp(rawLow * 0.45 + rawMid * 0.35 + rawHigh * 0.20, 0.06, 0.62);

      for (let i = 0; i < 32; i += 1) {
        const normBin = i / 31;
        const arch = Math.exp(-normBin * 2.1);
        const ripple = 0.5 + 0.5 * Math.sin(t * (0.9 + normBin * 1.7) + i * 0.38);
        this._spectrum32[i] = clamp((0.10 + 0.34 * arch * ripple) * (0.7 + rawRms), 0.02, 0.85);
      }
    }

    const smooth = (prev, target) => prev + (target - prev) * (target > prev ? 0.26 : 0.14);
    this._reactiveSmooth.rms = smooth(this._reactiveSmooth.rms, rawRms);
    this._reactiveSmooth.low = smooth(this._reactiveSmooth.low, rawLow);
    this._reactiveSmooth.mid = smooth(this._reactiveSmooth.mid, rawMid);
    this._reactiveSmooth.high = smooth(this._reactiveSmooth.high, rawHigh);

    return {
      rms: this._reactiveSmooth.rms,
      low: this._reactiveSmooth.low,
      mid: this._reactiveSmooth.mid,
      high: this._reactiveSmooth.high,
      bass: this._reactiveSmooth.low,
      spectrum32: this._spectrum32,
      isLiveAudio: liveDetected,
    };
  }

  getChannelStates() {
    const anySolo = this._anySoloActive();
    return SOUND_CHANNELS.map((meta) => {
      const st = this._channels[meta.id];
      const acoustic = computeSpatialAcousticParams({ ...st, anySolo });
      return {
        ...meta,
        level: st.level,
        x: st.x,
        y: st.y,
        muted: st.muted,
        solo: st.solo,
        effectiveLevel: acoustic.effectiveLevel,
        airCutoffHz: acoustic.airCutoffHz,
        reverbSend: acoustic.reverbSend,
      };
    });
  }

  /**
   * Returns active sound channels formatted for the 360 Radar & Sonic Postcard Constellation bar.
   */
  getActiveConstellation() {
    return this.getChannelStates().filter((ch) => ch.effectiveLevel > 0.02);
  }

  getState() {
    const channels = {};
    const anySolo = this._anySoloActive();
    for (const id of SOUND_CHANNEL_IDS) {
      const st = this._channels[id];
      const acoustic = computeSpatialAcousticParams({ ...st, anySolo });
      channels[id] = {
        ...st,
        effectiveLevel: acoustic.effectiveLevel,
        airCutoffHz: acoustic.airCutoffHz,
        reverbSend: acoustic.reverbSend,
      };
    }

    return {
      isPlaying: this._playing,
      activeSceneId: this._activeSceneId,
      masterVolume: this._masterVolume,
      sleepVolumeMultiplier: this._sleepMultiplier,
      effectiveMasterVolume: this._getEffectiveMasterGain(),
      reverbMix: this._reverbMix,
      composerMood: this.composer.mood,
      composerLevel: this.composer.level,
      binauralMode: this.composer.binauralMode,
      binauralLevel: this.composer.binauralLevel,
      harmoniaVoice: this._harmoniaVoice,
      harmoniaChordName: this.composer._liveChordName,
      crossfading: Boolean(this._crossfade),
      channels,
    };
  }

  // Custom User Mix Persistence & JSON Import/Export

  listCustomMixes() {
    return this._customMixes.map((m) => ({ ...m }));
  }

  saveCustomMix(name = '灵境私享混音') {
    const serialized = serializeCustomMix(this._captureCurrentMixSnapshot(), {
      id: `mix-${Date.now().toString(36)}-${Math.floor(this._rng() * 1e4).toString(36)}`,
      name,
    });
    this._customMixes = [serialized, ...this._customMixes.filter((m) => m.id !== serialized.id)].slice(
      0,
      24
    );
    this._memoryMixes = [...this._customMixes];
    this.mixesPersisted = writeStorageMixes(this._customMixes);
    this._emitChange();
    return serialized;
  }

  loadCustomMix(idOrPayload, { durationSec = 1.0, immediate = false } = {}) {
    let target = null;
    if (typeof idOrPayload === 'string' && !idOrPayload.trim().startsWith('{')) {
      target = this._customMixes.find((m) => m.id === idOrPayload) || null;
    } else {
      target = deserializeCustomMix(idOrPayload);
    }
    if (!target) return null;

    this._cancelActiveCrossfade();
    this._activeSceneId = target.sceneId || this._activeSceneId;
    this.setMasterVolume(target.masterVolume ?? this._masterVolume);

    if (immediate || durationSec <= 0.02) {
      this._applyInterpolatedSnapshot(target, 0.06, true);
      this._emitChange();
      return target;
    }

    const fromSnap = this._captureCurrentMixSnapshot();
    const startMs = performance.now();
    const durMs = durationSec * 1000;
    this._crossfade = { fromSnap, toSnap: structuredClone(target), startMs, durMs };
    this.composer.setMood(target.composerMood);
    this.composer.setBinauralMode(target.binauralMode);
    this._crossfadeTimer = setInterval(() => this.stepCrossfade(performance.now()), 40);
    this._emitChange();
    return target;
  }

  deleteCustomMix(mixId) {
    const before = this._customMixes.length;
    this._customMixes = this._customMixes.filter((m) => m.id !== mixId);
    this._memoryMixes = [...this._customMixes];
    this.mixesPersisted = writeStorageMixes(this._customMixes);
    if (this._customMixes.length !== before) {
      this._emitChange();
      return true;
    }
    return false;
  }

  exportMixJSON(name = '灵境私享混音') {
    const payload = serializeCustomMix(this._captureCurrentMixSnapshot(), { name });
    return JSON.stringify(payload, null, 2);
  }

  importMixJSON(jsonString, { saveToLibrary = true, immediate = true } = {}) {
    const mix = deserializeCustomMix(jsonString);
    if (saveToLibrary) {
      this._customMixes = [mix, ...this._customMixes.filter((m) => m.id !== mix.id)].slice(0, 24);
      this._memoryMixes = [...this._customMixes];
      this.mixesPersisted = writeStorageMixes(this._customMixes);
    }
    this.loadCustomMix(mix, { immediate });
    return mix;
  }

  dispose() {
    this._cancelActiveCrossfade();
    this.pause();
    this.composer.dispose();
    for (const id of SOUND_CHANNEL_IDS) {
      if (this._channelRigs[id]) {
        this._channelRigs[id].dispose();
      }
    }
    this._channelRigs = {};
    if (this._ctx && typeof this._ctx.close === 'function') {
      try {
        this._ctx.close();
      } catch {}
    }
    this._ctx = null;
    this._subscribers.clear();
  }
}
