// AuraSphere · Procedural Spatial Audio DSP & Organic Foley Synthesizers
// Pure WebAudio real-time physical-modeling synthesis — zero external assets.

export const SOUND_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'rain',
    label: '檐下细雨 · Rain & Droplets',
    shortLabel: '细雨',
    nameZh: '檐下细雨',
    nameEn: 'Rain & Droplets',
    color: '#6ec6ff',
    defaultLevel: 0.72,
    defaultX: -0.28,
    defaultY: 0.28,
  }),
  Object.freeze({
    id: 'tide',
    label: '午夜潮汐 · Ocean Swell',
    shortLabel: '潮汐',
    nameZh: '午夜潮汐',
    nameEn: 'Ocean Swell',
    color: '#3dd6c6',
    defaultLevel: 0.0,
    defaultX: 0.30,
    defaultY: 0.60,
  }),
  Object.freeze({
    id: 'wind',
    label: '松林晚风 · Pine Breeze',
    shortLabel: '晚风',
    nameZh: '松林晚风',
    nameEn: 'Pine Breeze',
    color: '#8be28b',
    defaultLevel: 0.26,
    defaultX: 0.42,
    defaultY: 0.44,
  }),
  Object.freeze({
    id: 'hearth',
    label: '雪夜壁炉 · Hearth Fire',
    shortLabel: '壁炉',
    nameZh: '雪夜壁炉',
    nameEn: 'Hearth Fire',
    color: '#ffb067',
    defaultLevel: 0.0,
    defaultX: -0.14,
    defaultY: 0.22,
  }),
  Object.freeze({
    id: 'vinyl',
    label: '黑胶暖噪 · Analog Vinyl',
    shortLabel: '黑胶',
    nameZh: '黑胶暖噪',
    nameEn: 'Analog Vinyl',
    color: '#e5a4cb',
    defaultLevel: 0.14,
    defaultX: 0.12,
    defaultY: 0.20,
  }),
  Object.freeze({
    id: 'chime',
    label: '风铃泛音 · Wind Chimes',
    shortLabel: '风铃',
    nameZh: '风铃泛音',
    nameEn: 'Wind Chimes',
    color: '#ffd97d',
    defaultLevel: 0.34,
    defaultX: 0.54,
    defaultY: 0.36,
  }),
]);

export const SOUND_CHANNEL_IDS = Object.freeze(SOUND_CHANNELS.map((c) => c.id));
export const SOUND_CHANNEL_MAP = Object.freeze(
  Object.fromEntries(SOUND_CHANNELS.map((c) => [c.id, c]))
);

const CHIME_PENTATONIC_HZ = Object.freeze([
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.00, // A5
  987.77, // B5
  1174.66, // D6
  1318.51, // E6
]);

export const clamp = (v, min, max) => {
  const num = Number.isFinite(v) ? v : min;
  return num < min ? min : num > max ? max : num;
};

export function createSeededRng(seed = 20261227) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure 3D spatial acoustic mapping from listener radar coordinates:
 * - x in [-1, 1]: azimuth stereo panning (-1 left, 0 center, +1 right)
 * - y in [0, 1]: radial depth/distance (0 intimate near-field, 1 distant horizon)
 */
export function computeSpatialAcousticParams({
  level = 0.5,
  x = 0,
  y = 0.3,
  muted = false,
  solo = false,
  anySolo = false,
} = {}) {
  const clampedLevel = clamp(level, 0, 1);
  const azimuth = clamp(x, -1, 1);
  const distance = clamp(y, 0, 1);
  const isAudible = !muted && (!anySolo || Boolean(solo));
  const effectiveLevel = isAudible ? clampedLevel : 0;

  // Equal-power stereo panning gains
  const angle = (azimuth + 1) * Math.PI * 0.25;
  const gainL = Math.cos(angle);
  const gainR = Math.sin(angle);

  // Atmospheric high-frequency air absorption: 16.5 kHz near -> 1.35 kHz far
  const airCutoffHz = 16500 * Math.pow(1350 / 16500, distance);

  // Inverse-distance direct attenuation + progressive sanctuary reverb bloom
  const distanceAttenuation = 1 / (1 + 0.85 * distance);
  const directGain = effectiveLevel * distanceAttenuation;
  const reverbSend = effectiveLevel * (0.10 + 0.72 * Math.pow(distance, 0.85));

  return {
    level: clampedLevel,
    effectiveLevel,
    pan: azimuth,
    distance,
    gainL,
    gainR,
    airCutoffHz,
    directGain,
    reverbSend,
  };
}

/**
 * Synthesizes seamless loopable organic colored noise ('pink' | 'brown' | 'velvet').
 */
export function synthesizeColoredNoise(
  sampleRate = 44100,
  durationSec = 6.5,
  color = 'pink',
  seed = 104729
) {
  const sr = Math.max(8000, Math.floor(sampleRate));
  const fadeSamples = Math.min(Math.floor(sr * 0.12), Math.floor(sr * durationSec * 0.2));
  const totalSamples = Math.max(512, Math.floor(sr * durationSec));
  const rawLen = totalSamples + fadeSamples;
  const raw = new Float32Array(rawLen);
  const rng = createSeededRng(seed);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let brown = 0;

  for (let i = 0; i < rawLen; i += 1) {
    const white = rng() * 2 - 1;
    if (color === 'brown') {
      brown = (brown + 0.022 * white) / 1.022;
      raw[i] = Math.tanh(brown * 3.1) * 0.78;
    } else if (color === 'velvet') {
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.042;
      brown = (brown + 0.018 * white) / 1.018;
      raw[i] = Math.tanh((b0 + b1 + brown * 1.8) * 1.35) * 0.72;
    } else {
      // Paul Kellet 7-pole pink noise filter
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      raw[i] = Math.tanh(pink * 0.13) * 0.76;
    }
  }

  // Equal-power crossfade tail into head for zero-seam continuous looping
  const out = new Float32Array(totalSamples);
  out.set(raw.subarray(0, totalSamples));
  for (let i = 0; i < fadeSamples; i += 1) {
    const phase = (i / Math.max(1, fadeSamples)) * Math.PI * 0.5;
    const fadeIn = Math.sin(phase);
    const fadeOut = Math.cos(phase);
    out[i] = raw[i] * fadeIn + raw[totalSamples + i] * fadeOut;
  }

  // Remove residual DC offset
  let mean = 0;
  for (let i = 0; i < totalSamples; i += 1) mean += out[i];
  mean /= totalSamples;
  for (let i = 0; i < totalSamples; i += 1) out[i] -= mean;

  return out;
}

// A drop striking a wet surface starts with a short broadband impact,
// followed by a much quieter spray. No sustained pitched tone. Seeded
// variants can be cached and reused without allocating sample buffers at
// every contact. Window glass rounds off the attack and high frequencies.
export function synthesizeRainContact(sampleRate, seed, indoors = false) {
  const sr = Math.max(8000, Math.floor(sampleRate));
  const random = createSeededRng(seed);
  const wet = random();
  const body = (indoors ? 710 : 1530) + wet*(indoors ? 420 : 1940);
  const slow = 1 - Math.exp(-2*Math.PI*(indoors ? 185 : 340)/sr);
  const fast = 1 - Math.exp(-2*Math.PI*body/sr);
  const decay = 0.008 + random()*0.013;
  const delay = 0.008 + random()*0.017;
  const duration = 0.140;
  const out = new Float32Array(Math.ceil(sr*duration));
  let lo = 0, hi = 0, damp = 0;
  for (let i=0; i<out.length; i++) {
    const seconds = i/sr;
    const n = 2*random()-1;
    hi += fast*(n-hi);
    lo += slow*(n-lo);
    damp += fast*(hi-lo-damp);
    const attack = 1-Math.exp(-seconds/(indoors ? 0.002 : 0.0008));
    const sprayAge = Math.max(0,seconds-delay);
    const spray = 38*sprayAge*Math.exp(-sprayAge/0.018);
    const env = attack*Math.exp(-seconds/decay)+spray*(0.32+wet*0.72);
    const end = Math.min(1,(out.length-1-i)/(0.012*sr));
    out[i] = Math.tanh((indoors ? damp*0.84 : (hi-lo)*0.7+damp*0.52)*env)*end;
  }
  return out;
}

/**
 * Modal water droplet ping (800..2600 Hz) with upward bubble-cavitation chirp.
 */
export function synthesizeDropletPing(sampleRate = 44100, baseFreq = 1380) {
  const sr = Math.max(8000, Math.floor(sampleRate));
  const f0 = clamp(baseFreq, 800, 2600);
  const durationSec = 0.085;
  const len = Math.floor(sr * durationSec);
  const out = new Float32Array(len);
  let phase1 = 0;
  let phase2 = 0;

  for (let i = 0; i < len; i += 1) {
    const t = i / sr;
    const attack = t < 0.0025 ? 0.5 * (1 - Math.cos((Math.PI * t) / 0.0025)) : 1;
    const chirp = 1 + 0.085 * (1 - Math.exp(-t / 0.014));
    const instFreq = f0 * chirp;
    phase1 += (2 * Math.PI * instFreq) / sr;
    phase2 += (2 * Math.PI * instFreq * 2.14) / sr;
    const env1 = Math.exp(-t / 0.017);
    const env2 = Math.exp(-t / 0.007);
    out[i] = attack * (Math.sin(phase1) * env1 * 0.72 + Math.sin(phase2) * env2 * 0.16);
  }
  return out;
}

/**
 * Pentatonic wind-chime resonance with delicate harmonic & modal shimmer partials.
 */
export function synthesizeChimeBell(sampleRate = 44100, baseFreq = 880, durationSec = 3.0) {
  const sr = Math.max(8000, Math.floor(sampleRate));
  const f0 = clamp(baseFreq, 320, 2400);
  const dur = clamp(durationSec, 0.5, 6.0);
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);
  const partials = [
    { ratio: 1.0, amp: 0.56, tau: dur * 0.46 },
    { ratio: 2.002, amp: 0.22, tau: dur * 0.30 },
    { ratio: 2.756, amp: 0.11, tau: dur * 0.21 },
    { ratio: 4.085, amp: 0.05, tau: dur * 0.12 },
  ];

  for (let i = 0; i < len; i += 1) {
    const t = i / sr;
    const attack = t < 0.014 ? 0.5 * (1 - Math.cos((Math.PI * t) / 0.014)) : 1;
    let sample = 0;
    for (let p = 0; p < partials.length; p += 1) {
      const part = partials[p];
      sample += part.amp * Math.sin(2 * Math.PI * f0 * part.ratio * t) * Math.exp(-t / part.tau);
    }
    const tailFade = i > len - 512 ? (len - i) / 512 : 1;
    out[i] = Math.tanh(sample * 1.1) * attack * tailFade * 0.78;
  }
  return out;
}

/**
 * Warm multi-inharmonic modal singing-bowl hit for Focus Timer completion & Breathing cues.
 * Smooth wool-mallet attack, radial split-mode acoustic beating, zero harshness.
 */
export function synthesizeSingingBowlHit(
  sampleRate = 44100,
  baseFreq = 256,
  durationSec = 5.2
) {
  const sr = Math.max(8000, Math.floor(sampleRate));
  const f0 = clamp(baseFreq, 110, 880);
  const dur = clamp(durationSec, 0.8, 10.0);
  const len = Math.floor(sr * dur);
  const out = new Float32Array(len);

  // Authentic Tibetan/crystal singing-bowl modal ratios with subtle split-mode beating
  const modes = [
    { freq: f0 * 0.5, amp: 0.14, tau: dur * 0.14 },
    { freq: f0 * 1.0, amp: 0.44, tau: dur * 0.54 },
    { freq: f0 * 1.0034, amp: 0.32, tau: dur * 0.50 },
    { freq: f0 * 2.712, amp: 0.17, tau: dur * 0.34 },
    { freq: f0 * 2.718, amp: 0.11, tau: dur * 0.31 },
    { freq: f0 * 5.154, amp: 0.045, tau: dur * 0.17 },
  ];

  const attackSec = 0.042;
  const fadeOutSamples = Math.min(2048, Math.floor(len * 0.12));

  for (let i = 0; i < len; i += 1) {
    const t = i / sr;
    const attack = t < attackSec ? 0.5 * (1 - Math.cos((Math.PI * t) / attackSec)) : 1;
    let sum = 0;
    for (let m = 0; m < modes.length; m += 1) {
      const mode = modes[m];
      sum += mode.amp * Math.sin(2 * Math.PI * mode.freq * t) * Math.exp(-t / mode.tau);
    }
    const tail = i >= len - fadeOutSamples ? (len - 1 - i) / Math.max(1, fadeOutSamples) : 1;
    out[i] = Math.tanh(sum * 0.92) * attack * tail * 0.82;
  }

  return out;
}

/**
 * Plays a warm singing-bowl chime onto a WebAudio AudioContext (or safe no-op when offline/headless).
 */
export function playCompletionBowl(ctx = null, destinationNode = null, options = {}) {
  const opts =
    ctx && typeof ctx.createBuffer !== 'function' && typeof ctx === 'object'
      ? ctx
      : options || {};
  const audioCtx = ctx && typeof ctx.createBuffer === 'function' ? ctx : null;
  const baseFreq = clamp(opts.baseFreq ?? 256, 110, 880);
  const gainLevel = clamp(opts.gain ?? 0.44, 0, 1);
  const durationSec = clamp(opts.durationSec ?? 5.2, 1.2, 8.0);

  if (!audioCtx) {
    const preview = synthesizeSingingBowlHit(44100, baseFreq, Math.min(durationSec, 1.5));
    return { played: false, baseFreq, gain: gainLevel, peak: maxAbs(preview) };
  }

  const samples = synthesizeSingingBowlHit(audioCtx.sampleRate, baseFreq, durationSec);
  const buffer = audioCtx.createBuffer(1, samples.length, audioCtx.sampleRate);
  buffer.getChannelData(0).set(samples);

  const src = audioCtx.createBufferSource();
  src.buffer = buffer;

  const gainNode = audioCtx.createGain();
  gainNode.gain.value = gainLevel;

  const target = destinationNode || audioCtx.destination;
  if (typeof audioCtx.createStereoPanner === 'function' && Number.isFinite(opts.pan)) {
    const panner = audioCtx.createStereoPanner();
    panner.pan.value = clamp(opts.pan, -1, 1);
    src.connect(panner);
    panner.connect(gainNode);
  } else {
    src.connect(gainNode);
  }

  gainNode.connect(target);
  if (opts.wetDestination) {
    const wetSend = audioCtx.createGain();
    wetSend.gain.value = gainLevel * 0.65;
    gainNode.connect(wetSend);
    wetSend.connect(opts.wetDestination);
  }

  const now = audioCtx.currentTime;
  src.start(now);
  src.stop(now + durationSec + 0.05);
  return { played: true, baseFreq, gain: gainLevel, durationSec };
}

function maxAbs(arr) {
  let m = 0;
  for (let i = 0; i < arr.length; i += 1) {
    const a = Math.abs(arr[i]);
    if (a > m) m = a;
  }
  return m;
}

function makeSoftSaturationCurve(drive = 1.45, samples = 512) {
  const curve = new Float32Array(samples);
  const norm = Math.tanh(drive);
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * drive) / norm;
  }
  return curve;
}

function createStereoPanStage(ctx) {
  if (typeof ctx.createStereoPanner === 'function') {
    const node = ctx.createStereoPanner();
    return {
      input: node,
      output: node,
      setPan(pan, now, tau = 0.06) {
        if (node.pan && typeof node.pan.setTargetAtTime === 'function') {
          node.pan.setTargetAtTime(clamp(pan, -1, 1), now, tau);
        } else if (node.pan) {
          node.pan.value = clamp(pan, -1, 1);
        }
      },
    };
  }
  const pass = ctx.createGain();
  return {
    input: pass,
    output: pass,
    setPan() {},
  };
}

// Uncorrelated, short, wet impacts scattered across a circular buffer.
// Drawing each tail through the seam avoids both clicks and a periodic dip.
// Separate lengths, rates and seeds keep the two sides from drifting in sync.
export function rainScatter(sr, lengthSec, seed) {
  const samples = new Float32Array(Math.ceil(sr*lengthSec));
  const rng = createSeededRng(seed);
  for (let j=0; j<lengthSec*227; j++) {
    const at = Math.floor(rng()*samples.length);
    const fine = rng();
    const decay = (0.0031+0.0057*(1-fine))*sr;
    const gain = 0.076+0.39*rng()**3;
    const k = 1-Math.exp(-2*Math.PI*(970+fine*4700)/sr);
    const end = Math.ceil(5.3*decay);
    let smooth = 0, low = 0, env = gain, attack = gain;
    const fall = Math.exp(-1/decay), rise = Math.exp(-13/decay);
    for (let i=0;i<end;i++) {
      smooth += k*(2*rng()-1-smooth);
      low += k*0.36*(smooth-low);
      samples[(at+i)%samples.length] += (smooth-low)*(env-attack);
      env *= fall;
      attack *= rise;
    }
  }
  return samples;
}

export function createSharedNoiseBank(ctx) {
  const sr = ctx.sampleRate;
  const makeBuf = (arr) => {
    const buf = ctx.createBuffer(1, arr.length, sr);
    buf.getChannelData(0).set(arr);
    return buf;
  };
  return {
    pinkA: makeBuf(synthesizeColoredNoise(sr, 7.3, 'pink', 11027)),
    pinkB: makeBuf(synthesizeColoredNoise(sr, 11.1, 'pink', 33941)),
    brown: makeBuf(synthesizeColoredNoise(sr, 8.9, 'brown', 52711)),
    velvet: makeBuf(synthesizeColoredNoise(sr, 9.7, 'velvet', 78193)),
    saturationCurve: makeSoftSaturationCurve(1.45, 512),
    chimeCache: CHIME_PENTATONIC_HZ.map((hz) => makeBuf(synthesizeChimeBell(sr, hz, 3.1))),
  };
}

function createLoopSource(ctx, buffer, playbackRate = 1.0) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.playbackRate.value = playbackRate;
  return src;
}

/**
 * Builds one of the 6 physical-modeling procedural audio channels in WebAudio.
 */
export function createFoleyChannelRig(
  ctx,
  channelId,
  { dryInput, wetInput, noiseBank, rng = Math.random, onWindPeak = null } = {}
) {
  const channelSum = ctx.createGain();
  channelSum.gain.value = 1.0;

  const airFilter = ctx.createBiquadFilter();
  airFilter.type = 'lowpass';
  airFilter.frequency.value = 11000;
  airFilter.Q.value = 0.45;

  const panStage = createStereoPanStage(ctx);
  const directGainNode = ctx.createGain();
  const reverbSendNode = ctx.createGain();
  directGainNode.gain.value = 0;
  reverbSendNode.gain.value = 0;

  channelSum.connect(airFilter);
  airFilter.connect(panStage.input);
  panStage.output.connect(directGainNode);
  panStage.output.connect(reverbSendNode);
  directGainNode.connect(dryInput);
  reverbSendNode.connect(wetInput);

  const ownedSources = [];
  const ownedOscillators = [];
  let currentSpatial = computeSpatialAcousticParams({ level: 0, x: 0, y: 0.3 });
  let nextEventAt = 0;
  let windPhaseA = rng() * Math.PI * 2;
  let windPhaseB = rng() * Math.PI * 2;
  let lastWindChimeAt = 0;
  let shelter = null, rainTone = null;
  const contacts = new Map();

  const startLoop = (buf, rate = 1.0) => {
    const s = createLoopSource(ctx, buf, rate);
    s.start(ctx.currentTime + (rng() * 0.03));
    ownedSources.push(s);
    return s;
  };

  const startLfo = (freqHz, depthVal, targetParam) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freqHz;
    const depth = ctx.createGain();
    depth.gain.value = depthVal;
    osc.connect(depth);
    depth.connect(targetParam);
    osc.start();
    ownedOscillators.push(osc);
    return osc;
  };

  if (channelId === 'rain') {
    // Warm pink/velvet rain canopy + gentle LFO intensity swell
    const bedSrc = startLoop(noiseBank.pinkA, 1.0);
    const bodyBp = ctx.createBiquadFilter();
    bodyBp.type = 'bandpass';
    bodyBp.frequency.value = 820;
    bodyBp.Q.value = 0.52;

    const canopyLp = ctx.createBiquadFilter();
    canopyLp.type = 'lowpass';
    canopyLp.frequency.value = 3400;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.48;
    startLfo(0.071, 0.10, bedGain.gain);

    bedSrc.connect(bodyBp);
    bodyBp.connect(canopyLp);
    canopyLp.connect(bedGain);
    bedGain.connect(channelSum);

    // Secondary soft eaves mist layer
    const mistSrc = startLoop(noiseBank.velvet, 0.94);
    const mistLp = ctx.createBiquadFilter();
    mistLp.type = 'lowpass';
    mistLp.frequency.value = 1650;
    const mistGain = ctx.createGain();
    mistGain.gain.value = 0.24;
    const mistHp = ctx.createBiquadFilter();
    mistHp.type = 'highpass';
    mistHp.Q.value = 0.57;
    mistHp.frequency.value = 12;
    mistSrc.connect(mistHp);
    mistHp.connect(mistLp);
    mistLp.connect(mistGain);
    mistGain.connect(channelSum);
    const scattered = ctx.createGain();
    scattered.gain.value = 0;
    const behindGlass = ctx.createBiquadFilter();
    behindGlass.type = 'lowpass';
    behindGlass.frequency.value = 7600;
    behindGlass.Q.value = 0.43;
    scattered.connect(behindGlass);
    behindGlass.connect(channelSum);
    let rainBedStarted = false;
    const addScatter = (pan, period, seed, rate) => {
      const data = rainScatter(ctx.sampleRate,period,seed);
      const track = ctx.createBuffer(1,data.length,ctx.sampleRate);
      track.getChannelData(0).set(data);
      const stage = createStereoPanStage(ctx);
      stage.setPan(pan,ctx.currentTime,0.03);
      startLoop(track,rate).connect(stage.input);
      stage.output.connect(scattered);
    };
    rainTone = (next, now) => {
      if (shelter === next) return;
      shelter = next;
      const inside = next === 'mountain-cat';
      const outside = next === 'garden-eaves';
      if (!rainBedStarted && (inside || outside)) {
        addScatter(-0.86,6.73,63711,0.948);
        addScatter(0.82,8.51,13859,1.026);
        rainBedStarted = true;
      }
      // Roll off the deep rumble from velvet noise before the room send.
      mistHp.frequency.setTargetAtTime(inside ? 95 : outside ? 126 : 12,now,0.32);
      mistGain.gain.setTargetAtTime(inside ? 0.102 : outside ? 0.078 : 0.24,now,0.35);
      bedGain.gain.setTargetAtTime(inside ? 0.33 : outside ? 0.28 : 0.48,now,0.35);
      scattered.gain.setTargetAtTime(inside ? 0.404 : outside ? 0.46 : 0,now,0.39);
      behindGlass.frequency.setTargetAtTime(inside ? 2430 : 6800,now,0.32);
      bodyBp.frequency.setTargetAtTime(inside ? 585 : outside ? 1160 : 820, now, 0.38);
      canopyLp.frequency.setTargetAtTime(inside ? 1540 : outside ? 4570 : 3400, now, 0.38);
      mistLp.frequency.setTargetAtTime(inside ? 985 : outside ? 2320 : 1650, now, 0.38);
      nextEventAt = now + 0.15 + rng()*0.25;
    };
  } else if (channelId === 'tide') {
    // Dual slow-LFO phase-offset stereo wave surf + deep sub-aquatic warmth
    const surfLeft = startLoop(noiseBank.pinkB, 0.92);
    const surfLpA = ctx.createBiquadFilter();
    surfLpA.type = 'lowpass';
    surfLpA.frequency.value = 540;
    surfLpA.Q.value = 1.15;
    const surfGainA = ctx.createGain();
    surfGainA.gain.value = 0.34;
    const surfPanA = createStereoPanStage(ctx);
    surfPanA.setPan(-0.36, ctx.currentTime, 0.01);

    startLfo(0.083, 380, surfLpA.frequency);
    startLfo(0.083, 0.22, surfGainA.gain);

    surfLeft.connect(surfLpA);
    surfLpA.connect(surfGainA);
    surfGainA.connect(surfPanA.input);
    surfPanA.output.connect(channelSum);

    const surfRight = startLoop(noiseBank.velvet, 1.06);
    const surfLpB = ctx.createBiquadFilter();
    surfLpB.type = 'lowpass';
    surfLpB.frequency.value = 460;
    surfLpB.Q.value = 1.05;
    const surfGainB = ctx.createGain();
    surfGainB.gain.value = 0.30;
    const surfPanB = createStereoPanStage(ctx);
    surfPanB.setPan(0.36, ctx.currentTime, 0.01);

    startLfo(0.059, 320, surfLpB.frequency);
    startLfo(0.059, 0.19, surfGainB.gain);

    surfRight.connect(surfLpB);
    surfLpB.connect(surfGainB);
    surfGainB.connect(surfPanB.input);
    surfPanB.output.connect(channelSum);

    // Deep sub-aquatic warmth (< 145 Hz)
    const subSrc = startLoop(noiseBank.brown, 0.85);
    const subLp = ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.value = 140;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.42;
    subSrc.connect(subLp);
    subLp.connect(subGain);
    subGain.connect(channelSum);
  } else if (channelId === 'wind') {
    // Sweeping dual-bandpass formant wind gusts moving gently across stereo field
    const gustSrc = startLoop(noiseBank.pinkB, 0.88);
    const formantA = ctx.createBiquadFilter();
    formantA.type = 'bandpass';
    formantA.frequency.value = 430;
    formantA.Q.value = 3.2;

    const formantB = ctx.createBiquadFilter();
    formantB.type = 'bandpass';
    formantB.frequency.value = 920;
    formantB.Q.value = 4.1;

    const gustPan = createStereoPanStage(ctx);
    const gustGainA = ctx.createGain();
    gustGainA.gain.value = 0.44;
    const gustGainB = ctx.createGain();
    gustGainB.gain.value = 0.24;

    startLfo(0.053, 155, formantA.frequency);
    startLfo(0.089, 260, formantB.frequency);
    startLfo(0.067, 0.18, gustGainA.gain);
    if (gustPan.input && gustPan.input.pan) {
      startLfo(0.047, 0.42, gustPan.input.pan);
    }

    gustSrc.connect(formantA);
    gustSrc.connect(formantB);
    formantA.connect(gustGainA);
    formantB.connect(gustGainB);
    gustGainA.connect(gustPan.input);
    gustGainB.connect(gustPan.input);
    gustPan.output.connect(channelSum);
  } else if (channelId === 'hearth') {
    // Warm low ember body (< 180 Hz) + stochastic wood crackle/pop micro-impulses
    const emberSrc = startLoop(noiseBank.brown, 0.96);
    const emberLp = ctx.createBiquadFilter();
    emberLp.type = 'lowpass';
    emberLp.frequency.value = 168;
    emberLp.Q.value = 0.75;

    const emberGain = ctx.createGain();
    emberGain.gain.value = 0.56;
    startLfo(0.21, 0.12, emberGain.gain);

    emberSrc.connect(emberLp);
    emberLp.connect(emberGain);
    emberGain.connect(channelSum);

    // Gentle flame draft air (240..580 Hz)
    const draftSrc = startLoop(noiseBank.velvet, 1.02);
    const draftBp = ctx.createBiquadFilter();
    draftBp.type = 'bandpass';
    draftBp.frequency.value = 340;
    draftBp.Q.value = 1.2;
    const draftGain = ctx.createGain();
    draftGain.gain.value = 0.14;
    draftSrc.connect(draftBp);
    draftBp.connect(draftGain);
    draftGain.connect(channelSum);
  } else if (channelId === 'vinyl') {
    // 33 1/3 RPM (0.5556 Hz) subtle surface warmth, gentle dust ticks & tape saturation
    const vinylSrc = startLoop(noiseBank.velvet, 1.0);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 210;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2550;

    let saturator = null;
    if (typeof ctx.createWaveShaper === 'function') {
      saturator = ctx.createWaveShaper();
      saturator.curve = noiseBank.saturationCurve;
      saturator.oversample = '2x';
    }

    const grooveGain = ctx.createGain();
    grooveGain.gain.value = 0.22;
    // 33 1/3 RPM rotational modulation (33.333 / 60 = 0.5556 Hz)
    startLfo(0.5556, 0.055, grooveGain.gain);

    vinylSrc.connect(hp);
    hp.connect(lp);
    if (saturator) {
      lp.connect(saturator);
      saturator.connect(grooveGain);
    } else {
      lp.connect(grooveGain);
    }
    grooveGain.connect(channelSum);
  } else if (channelId === 'chime') {
    // Subtle high harmonic air shimmer bed supporting wind chime bell resonances
    const airSrc = startLoop(noiseBank.pinkA, 1.12);
    const airBp = ctx.createBiquadFilter();
    airBp.type = 'bandpass';
    airBp.frequency.value = 1175; // D6 resonant halo
    airBp.Q.value = 12.0;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.035;
    startLfo(0.11, 0.018, airGain.gain);
    airSrc.connect(airBp);
    airBp.connect(airGain);
    airGain.connect(channelSum);
  }

  function triggerDroplet(now, freqHz, velocity = 0.4) {
    const inside = shelter === 'mountain-cat';
    if (inside || shelter === 'garden-eaves') {
      const index = Math.floor(rng()*12) + (inside ? 12 : 0);
      if (!contacts.has(index)) {
        const data = synthesizeRainContact(ctx.sampleRate, 5379+index*711, inside);
        const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
        buf.getChannelData(0).set(data);
        contacts.set(index,buf);
      }
      const src = ctx.createBufferSource();
      src.buffer = contacts.get(index);
      src.playbackRate.value = 0.8 + rng()*0.42;
      const gain = ctx.createGain();
      gain.gain.value = clamp(velocity,0.05,0.85)*(inside ? 0.42 : 0.30);
      src.connect(gain);
      gain.connect(channelSum);
      src.start(now);
      return;
    }
    const samples = synthesizeDropletPing(ctx.sampleRate, freqHz);
    const buf = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buf.getChannelData(0).set(samples);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = clamp(velocity, 0.05, 0.85) * 0.36;
    src.connect(g);
    g.connect(channelSum);
    src.start(now);
  }

  function triggerHearthCrackle(now, intensity = 0.5) {
    // High-passed crisp wood snap + warm hollow ember pop
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const snapFreq = 1450 + rng() * 2600;
    osc.frequency.setValueAtTime(snapFreq, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.016);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;

    const env = ctx.createGain();
    const peak = clamp(intensity, 0.08, 0.9) * 0.26;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.0018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    osc.connect(hp);
    hp.connect(env);
    env.connect(channelSum);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  function triggerVinylDustTick(now) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2400 + rng() * 1900, now);
    osc.frequency.exponentialRampToValueAtTime(750, now + 0.004);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.05 + rng() * 0.06, now + 0.0008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.0055);
    osc.connect(env);
    env.connect(channelSum);
    osc.start(now);
    osc.stop(now + 0.008);
  }

  function triggerChimeNote(now, noteIndex = -1, velocity = 0.55) {
    const idx =
      noteIndex >= 0
        ? noteIndex % noiseBank.chimeCache.length
        : Math.floor(rng() * noiseBank.chimeCache.length);
    const src = ctx.createBufferSource();
    src.buffer = noiseBank.chimeCache[idx];
    src.playbackRate.value = 0.996 + rng() * 0.008;
    const g = ctx.createGain();
    g.gain.value = clamp(velocity, 0.08, 1.0) * 0.44;
    src.connect(g);
    g.connect(channelSum);
    src.start(now);
  }

  return {
    id: channelId,
    applySpatialState(state, rampSec = 0.08) {
      currentSpatial = computeSpatialAcousticParams(state);
      const now = ctx.currentTime;
      const tau = Math.max(0.015, rampSec * 0.35);
      rainTone?.(state.sceneId || null, now);
      airFilter.frequency.setTargetAtTime(currentSpatial.airCutoffHz, now, tau);
      panStage.setPan(currentSpatial.pan, now, tau);
      directGainNode.gain.setTargetAtTime(currentSpatial.directGain, now, tau);
      reverbSendNode.gain.setTargetAtTime(currentSpatial.reverbSend, now, tau);
      return currentSpatial;
    },
    tick(nowSec = ctx.currentTime) {
      if (currentSpatial.effectiveLevel <= 0.01) return;

      if (channelId === 'wind') {
        const gust =
          0.5 +
          0.28 * Math.sin(nowSec * 2 * Math.PI * 0.053 + windPhaseA) +
          0.22 * Math.sin(nowSec * 2 * Math.PI * 0.089 + windPhaseB);
        if (gust > 0.84 && nowSec - lastWindChimeAt > 3.6 && typeof onWindPeak === 'function') {
          lastWindChimeAt = nowSec;
          onWindPeak(gust, nowSec);
        }
        return;
      }

      if (nowSec < nextEventAt) return;

      if (channelId === 'rain') {
        const inside = shelter === 'mountain-cat';
        const drops = rng() < (inside ? 0.12 : 0.28) ? 2 : 1;
        for (let d = 0; d < drops; d += 1) {
          const freq = 820 + Math.pow(rng(), 1.35) * 1760; // 820..2580 Hz
          triggerDroplet(nowSec + d * (0.03 + rng() * 0.06), freq, 0.25 + rng() * 0.45);
        }
        nextEventAt = nowSec + (inside ? 0.27 + rng()*0.92 : 0.11 + rng()*0.34);
      } else if (channelId === 'hearth') {
        const cluster = rng() < 0.32 ? 2 + Math.floor(rng() * 2) : 1;
        for (let c = 0; c < cluster; c += 1) {
          triggerHearthCrackle(nowSec + c * (0.018 + rng() * 0.045), 0.28 + rng() * 0.55);
        }
        nextEventAt = nowSec + 0.14 + rng() * 0.58;
      } else if (channelId === 'vinyl') {
        triggerVinylDustTick(nowSec + rng() * 0.03);
        nextEventAt = nowSec + 0.28 + rng() * 0.95;
      } else if (channelId === 'chime') {
        triggerChimeNote(nowSec + rng() * 0.05, -1, 0.30 + rng() * 0.38);
        if (rng() < 0.35) {
          triggerChimeNote(nowSec + 0.18 + rng() * 0.24, -1, 0.22 + rng() * 0.28);
        }
        nextEventAt = nowSec + 3.2 + rng() * 5.4;
      }
    },
    triggerOneShot({ freqHz = null, noteIndex = -1, velocity = 0.55, delaySec = 0 } = {}) {
      const when = ctx.currentTime + Math.max(0, delaySec);
      if (channelId === 'chime') {
        triggerChimeNote(when, noteIndex, velocity);
      } else if (channelId === 'rain') {
        triggerDroplet(when, freqHz ?? 1100 + rng() * 1100, velocity);
      }
    },
    getSpatialParams() {
      return currentSpatial;
    },
    dispose() {
      for (const s of ownedSources) {
        try {
          s.stop();
          s.disconnect();
        } catch {}
      }
      for (const o of ownedOscillators) {
        try {
          o.stop();
          o.disconnect();
        } catch {}
      }
      try {
        channelSum.disconnect();
        airFilter.disconnect();
        directGainNode.disconnect();
        reverbSendNode.disconnect();
      } catch {}
    },
  };
}
