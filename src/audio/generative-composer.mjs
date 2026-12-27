// AuraSphere · Endless Algorithmic Ambient Felt-Piano, Warm Rhodes & Lush Pad Composer
// Deterministic seeded Markov harmonic generator + WebAudio voice & Binaural Flow synthesis.

import { clamp, createSeededRng } from './dsp-channels.mjs';
import { resolveHarmoniaScaleVoicing } from './harmonia-instrument.mjs';

export const COMPOSER_MOODS = Object.freeze([
  Object.freeze({
    id: 'zen',
    label: '京都五声 · Zen Pentatonic',
    shortLabel: '京都五声',
    nameZh: '京都五声',
    nameEn: 'Zen Pentatonic',
    voice: 'felt-piano',
    description: '静谧毛毡钢琴五声留白与泛音呼吸',
  }),
  Object.freeze({
    id: 'lofi',
    label: '落日爵士 · Warm Maj9 Lo-Fi',
    shortLabel: '落日爵士',
    nameZh: '落日爵士',
    nameEn: 'Warm Maj9 Lo-Fi',
    voice: 'warm-rhodes',
    description: '温暖电钢琴七九和弦与微摇摆律动',
  }),
  Object.freeze({
    id: 'cosmos',
    label: '极光漂浮 · Lydian Ambient Pad',
    shortLabel: '极光漂浮',
    nameZh: '极光漂浮',
    nameEn: 'Lydian Ambient Pad',
    voice: 'shimmer-pad',
    description: '辽阔利底亚绵延合成铺底与悬浮五度',
  }),
  Object.freeze({
    id: 'off',
    label: '纯自然声景 · Pure Nature',
    shortLabel: '纯自然',
    nameZh: '纯自然声景',
    nameEn: 'Pure Nature',
    voice: 'none',
    description: '关闭旋律织体，沉浸纯粹自然声场',
  }),
]);

export const COMPOSER_MOOD_IDS = Object.freeze(COMPOSER_MOODS.map((m) => m.id));
export const COMPOSER_MOOD_MAP = Object.freeze(
  Object.fromEntries(COMPOSER_MOODS.map((m) => [m.id, m]))
);

export const BINAURAL_MODES = Object.freeze([
  Object.freeze({
    id: 'off',
    label: '关闭双耳波 · Off',
    shortLabel: '关',
    beatHz: 0,
    carrierLeftHz: 0,
    carrierRightHz: 0,
    description: '关闭双耳节拍载波',
  }),
  Object.freeze({
    id: 'alpha',
    label: 'Alpha 10 Hz · 轻松阅读',
    shortLabel: 'Alpha',
    beatHz: 10,
    carrierLeftHz: 200,
    carrierRightHz: 210,
    description: '10 Hz 轻松阅读与松弛专注 (200 Hz L / 210 Hz R)',
  }),
  Object.freeze({
    id: 'beta',
    label: 'Beta 16 Hz · 深度心流',
    shortLabel: 'Beta',
    beatHz: 16,
    carrierLeftHz: 210,
    carrierRightHz: 226,
    description: '16 Hz 深度心流与敏捷构思 (210 Hz L / 226 Hz R)',
  }),
  Object.freeze({
    id: 'theta',
    label: 'Theta 6 Hz · 冥想放空',
    shortLabel: 'Theta',
    beatHz: 6,
    carrierLeftHz: 180,
    carrierRightHz: 186,
    description: '6 Hz 冥想放空与内观漫游 (180 Hz L / 186 Hz R)',
  }),
  Object.freeze({
    id: 'delta',
    label: 'Delta 2.5 Hz · 助眠深睡',
    shortLabel: 'Delta',
    beatHz: 2.5,
    carrierLeftHz: 140,
    carrierRightHz: 142.5,
    description: '2.5 Hz 晚间舒缓与助眠深睡 (140 Hz L / 142.5 Hz R)',
  }),
]);

export const BINAURAL_MODE_IDS = Object.freeze(BINAURAL_MODES.map((b) => b.id));
export const BINAURAL_MODE_MAP = Object.freeze(
  Object.fromEntries(BINAURAL_MODES.map((b) => [b.id, b]))
);

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Strict harmonic & scale pitch-class models for deterministic Markov composition
export const MOOD_HARMONY_MODELS = Object.freeze({
  zen: Object.freeze({
    // D Pentatonic collection: D(2), E(4), G(7), A(9), B(11)
    scalePitchClasses: Object.freeze([2, 4, 7, 9, 11]),
    melodyPool: Object.freeze([62, 64, 67, 69, 71, 74, 76, 79, 81]),
    restProbability: 0.22,
    stepRangeSec: Object.freeze([2.8, 4.4]),
    swingRangeMs: Object.freeze([8, 22]),
    chords: Object.freeze([
      Object.freeze({ name: 'Dsus2', notes: Object.freeze([50, 57, 62, 64]) }),
      Object.freeze({ name: 'Gadd9', notes: Object.freeze([43, 50, 57, 59, 62]) }),
      Object.freeze({ name: 'Bm11', notes: Object.freeze([47, 57, 62, 64]) }),
      Object.freeze({ name: 'Asus4', notes: Object.freeze([45, 52, 57, 62, 67]) }),
      Object.freeze({ name: 'Em11', notes: Object.freeze([40, 47, 55, 62, 69]) }),
    ]),
    transitions: Object.freeze([
      Object.freeze([0.10, 0.35, 0.20, 0.20, 0.15]),
      Object.freeze([0.28, 0.10, 0.22, 0.25, 0.15]),
      Object.freeze([0.22, 0.30, 0.08, 0.20, 0.20]),
      Object.freeze([0.42, 0.24, 0.14, 0.08, 0.12]),
      Object.freeze([0.26, 0.28, 0.16, 0.22, 0.08]),
    ]),
  }),

  lofi: Object.freeze({
    // F Ionian / Warm Maj9 collection: C(0), D(2), E(4), F(5), G(7), A(9), Bb(10)
    scalePitchClasses: Object.freeze([0, 2, 4, 5, 7, 9, 10]),
    melodyPool: Object.freeze([64, 65, 67, 69, 72, 74, 76, 77]),
    restProbability: 0.12,
    stepRangeSec: Object.freeze([2.2, 3.2]),
    swingRangeMs: Object.freeze([26, 48]),
    chords: Object.freeze([
      Object.freeze({ name: 'Fmaj9', notes: Object.freeze([41, 48, 52, 55, 57]) }),
      Object.freeze({ name: 'Dm9', notes: Object.freeze([38, 45, 48, 52, 53]) }),
      Object.freeze({ name: 'Gm9', notes: Object.freeze([43, 50, 53, 57, 58]) }),
      Object.freeze({ name: 'C13sus4', notes: Object.freeze([36, 46, 50, 53, 57]) }),
      Object.freeze({ name: 'Am11', notes: Object.freeze([45, 52, 55, 60, 62]) }),
    ]),
    transitions: Object.freeze([
      Object.freeze([0.08, 0.34, 0.22, 0.12, 0.24]),
      Object.freeze([0.14, 0.08, 0.44, 0.18, 0.16]),
      Object.freeze([0.16, 0.12, 0.08, 0.52, 0.12]),
      Object.freeze([0.52, 0.18, 0.10, 0.06, 0.14]),
      Object.freeze([0.20, 0.34, 0.28, 0.12, 0.06]),
    ]),
  }),

  cosmos: Object.freeze({
    // C Lydian collection: C(0), D(2), E(4), F#(6), G(7), A(9), B(11)
    scalePitchClasses: Object.freeze([0, 2, 4, 6, 7, 9, 11]),
    melodyPool: Object.freeze([64, 66, 67, 69, 71, 74, 76, 78]),
    restProbability: 0.10,
    stepRangeSec: Object.freeze([4.2, 6.4]),
    swingRangeMs: Object.freeze([0, 14]),
    chords: Object.freeze([
      Object.freeze({ name: 'Cmaj7#11', notes: Object.freeze([36, 43, 50, 54, 59, 64]) }),
      Object.freeze({ name: 'Gmaj9', notes: Object.freeze([43, 50, 54, 57, 59]) }),
      Object.freeze({ name: 'Dadd9/F#', notes: Object.freeze([42, 50, 57, 62, 64]) }),
      Object.freeze({ name: 'Em9', notes: Object.freeze([40, 47, 54, 55, 62]) }),
      Object.freeze({ name: 'Bm11', notes: Object.freeze([47, 54, 57, 62, 64]) }),
    ]),
    transitions: Object.freeze([
      Object.freeze([0.12, 0.32, 0.24, 0.18, 0.14]),
      Object.freeze([0.30, 0.10, 0.24, 0.20, 0.16]),
      Object.freeze([0.24, 0.26, 0.10, 0.22, 0.18]),
      Object.freeze([0.28, 0.22, 0.20, 0.10, 0.20]),
      Object.freeze([0.34, 0.24, 0.18, 0.16, 0.08]),
    ]),
  }),
});

function sampleMarkovNext(row, rand01) {
  let acc = 0;
  for (let i = 0; i < row.length; i += 1) {
    acc += row[i];
    if (rand01 <= acc) return i;
  }
  return row.length - 1;
}

function hashSeed(baseSeed, mood) {
  let h = (baseSeed >>> 0) ^ 0x9e3779b9;
  for (let i = 0; i < mood.length; i += 1) {
    h = Math.imul(h ^ mood.charCodeAt(i), 0x85ebca6b);
  }
  return (h >>> 0) || 1;
}

export class GenerativeComposer {
  constructor({
    seed = 20261227,
    mood = 'zen',
    level = 0.62,
    binauralMode = 'off',
    binauralLevel = 0.15,
    onNote = null,
  } = {}) {
    this.seed = seed >>> 0;
    this.mood = COMPOSER_MOOD_MAP[mood] ? mood : 'zen';
    this.level = clamp(level, 0, 1);
    this.binauralMode = BINAURAL_MODE_MAP[binauralMode] ? binauralMode : 'off';
    this.binauralLevel = clamp(binauralLevel, 0, 1);
    this.onNote = onNote;

    this._cacheMood = null;
    this._eventCache = [];
    this._rng = null;
    this._markovState = 0;

    this._liveChordIndex = 0;
    this._liveChordName = 'Dsus2';
    this._syncLiveChordForMood(this.mood);

    // Live WebAudio state
    this._ctx = null;
    this._dryDest = null;
    this._wetDest = null;
    this._composerBus = null;
    this._wetSend = null;
    this._binauralRig = null;
    this._hammerNoiseBuffer = null;
    this._running = false;
    this._stepCursor = 0;
    this._nextStepTime = 0;
    this._timerId = null;
  }

  _syncLiveChordForMood(mood) {
    const effectiveMood = MOOD_HARMONY_MODELS[mood] ? mood : 'zen';
    const firstChord = MOOD_HARMONY_MODELS[effectiveMood].chords[0];
    this._liveChordIndex = 0;
    this._liveChordName = firstChord.name;
  }

  _resetDeterministicChain(mood) {
    this._cacheMood = mood;
    this._eventCache = [];
    this._rng = createSeededRng(hashSeed(this.seed, mood));
    this._markovState = 0;
  }

  /**
   * Deterministically generates musical event #stepIndex for the active mood & seed.
   * Pure and testable in Node without WebAudio.
   */
  nextMusicalEvent(stepIndex = 0) {
    const idx = Math.max(0, Math.floor(stepIndex));
    const mood = this.mood;

    if (mood === 'off' || !MOOD_HARMONY_MODELS[mood]) {
      return {
        stepIndex: idx,
        mood: 'off',
        isRest: true,
        chordName: null,
        stateIndex: -1,
        scalePitchClasses: [],
        notes: [],
        stepDurationSec: 3.0,
        swingMs: 0,
      };
    }

    if (this._cacheMood !== mood) {
      this._resetDeterministicChain(mood);
    }

    const model = MOOD_HARMONY_MODELS[mood];
    const moodMeta = COMPOSER_MOOD_MAP[mood];

    while (this._eventCache.length <= idx) {
      const k = this._eventCache.length;
      const rng = this._rng;

      if (k > 0) {
        const row = model.transitions[this._markovState];
        this._markovState = sampleMarkovNext(row, rng());
      }

      const stateIndex = this._markovState;
      const chord = model.chords[stateIndex];
      const [minStep, maxStep] = model.stepRangeSec;
      const stepDurationSec = minStep + rng() * (maxStep - minStep);
      const [minSwing, maxSwing] = model.swingRangeMs;
      const swingMs = (k % 2 === 1 ? 1 : 0.45) * (minSwing + rng() * (maxSwing - minSwing));

      // First step (k === 0) always plays an inviting chord so pressing Play blooms immediately
      const isRest = k > 0 && rng() < model.restProbability;
      const notes = [];

      if (!isRest) {
        const voice = moodMeta.voice;
        const baseVel = mood === 'cosmos' ? 0.36 : mood === 'lofi' ? 0.46 : 0.42;
        const rollStepSec = mood === 'lofi' ? 0.026 : mood === 'zen' ? 0.045 : 0.085;

        // Harmonic voicing notes
        for (let n = 0; n < chord.notes.length; n += 1) {
          // Gently thin inner voices occasionally in Zen mode for airy Sakamoto spacing
          if (mood === 'zen' && n > 1 && rng() < 0.25) continue;
          const midi = chord.notes[n];
          const pan = clamp(((midi - 56) / 28) * 0.36, -0.42, 0.42);
          const velocity = clamp(baseVel + (rng() - 0.5) * 0.12 - n * 0.015, 0.16, 0.78);
          const offsetSec = n * rollStepSec + (swingMs / 1000) * (n > 0 ? 0.5 : 0);
          const durationSec =
            mood === 'cosmos'
              ? stepDurationSec * 1.35
              : mood === 'lofi'
                ? stepDurationSec * 0.92
                : stepDurationSec * 1.08;

          notes.push({
            midi,
            freqHz: midiToFreq(midi),
            velocity,
            offsetSec,
            durationSec,
            voice,
            pan,
            role: 'harmony',
          });
        }

        // Delicate upper melodic ornament(s) strictly drawn from scale melodyPool
        const ornamentCount =
          mood === 'zen' ? (rng() < 0.78 ? 2 : 1) : mood === 'lofi' ? (rng() < 0.65 ? 2 : 1) : 1;

        for (let m = 0; m < ornamentCount; m += 1) {
          const melMidi = model.melodyPool[Math.floor(rng() * model.melodyPool.length)];
          const subdivOffset =
            (stepDurationSec * (m + 1)) / (ornamentCount + 1) + swingMs / 1000;
          const pan = clamp(((melMidi - 60) / 26) * 0.38, -0.45, 0.45);
          notes.push({
            midi: melMidi,
            freqHz: midiToFreq(melMidi),
            velocity: clamp(baseVel + 0.06 + (rng() - 0.5) * 0.1, 0.18, 0.76),
            offsetSec: subdivOffset,
            durationSec: mood === 'cosmos' ? stepDurationSec * 0.95 : stepDurationSec * 0.72,
            voice,
            pan,
            role: 'melody',
          });
        }
      }

      this._eventCache.push({
        stepIndex: k,
        mood,
        isRest,
        chordName: chord.name,
        stateIndex,
        scalePitchClasses: [...model.scalePitchClasses],
        notes,
        stepDurationSec,
        swingMs,
      });
    }

    return this._eventCache[idx];
  }

  /**
   * Returns live harmonic context & 8-string zero-wrong-note Harmonia voicing
   * snapped to the active mood and real-time Markov chord state.
   */
  getHarmonyContext(octaveShift = 0) {
    const voicing = resolveHarmoniaScaleVoicing({
      mood: this.mood,
      chordIndex: this._liveChordIndex,
      octaveShift,
    });
    return {
      mood: this.mood,
      effectiveMood: voicing.effectiveMood,
      chordIndex: voicing.chordIndex,
      chordName: voicing.chordName,
      scalePitchClasses: voicing.scalePitchClasses,
      strings: voicing.strings,
    };
  }

  attachAudio(ctx, { dryNode, wetNode }) {
    this._ctx = ctx;
    this._dryDest = dryNode;
    this._wetDest = wetNode;

    this._composerBus = ctx.createGain();
    this._composerBus.gain.value = this.level;

    this._wetSend = ctx.createGain();
    this._wetSend.gain.value = this.level * 0.68;

    this._composerBus.connect(dryNode);
    this._wetSend.connect(wetNode);

    // Prepare soft wool-hammer transient noise buffer (30 ms)
    const len = Math.floor(ctx.sampleRate * 0.03);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    const rng = createSeededRng(90210);
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      data[i] = (rng() * 2 - 1) * Math.sin(Math.PI * t) * Math.exp(-t * 5.5) * 0.35;
    }
    this._hammerNoiseBuffer = buf;

    this._initBinauralRig();
    this._syncBinauralParams(0.05);
  }

  _initBinauralRig() {
    if (!this._ctx || !this._dryDest) return;
    const ctx = this._ctx;

    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = 200;
    oscR.frequency.value = 210;

    const gainL = ctx.createGain();
    const gainR = ctx.createGain();
    gainL.gain.value = 0;
    gainR.gain.value = 0;

    if (typeof ctx.createChannelMerger === 'function') {
      const merger = ctx.createChannelMerger(2);
      oscL.connect(gainL);
      oscR.connect(gainR);
      gainL.connect(merger, 0, 0);
      gainR.connect(merger, 0, 1);
      merger.connect(this._dryDest);
      this._binauralRig = { oscL, oscR, gainL, gainR, merger };
    } else {
      oscL.connect(gainL);
      oscR.connect(gainR);
      gainL.connect(this._dryDest);
      gainR.connect(this._dryDest);
      this._binauralRig = { oscL, oscR, gainL, gainR, merger: null };
    }

    oscL.start();
    oscR.start();
  }

  _syncBinauralParams(rampSec = 0.35) {
    if (!this._ctx || !this._binauralRig) return;
    const modeInfo = BINAURAL_MODE_MAP[this.binauralMode] || BINAURAL_MODE_MAP.off;
    const now = this._ctx.currentTime;
    const tau = Math.max(0.03, rampSec * 0.35);
    const active = this._running && modeInfo.id !== 'off' && this.binauralLevel > 0.001;

    if (modeInfo.carrierLeftHz > 0 && modeInfo.carrierRightHz > 0) {
      this._binauralRig.oscL.frequency.setTargetAtTime(modeInfo.carrierLeftHz, now, tau);
      this._binauralRig.oscR.frequency.setTargetAtTime(modeInfo.carrierRightHz, now, tau);
    }

    // Subtle ear-safe pure carrier amplitude (0..0.14 max headroom)
    const targetGain = active ? this.binauralLevel * 0.14 : 0;
    this._binauralRig.gainL.gain.setTargetAtTime(targetGain, now, tau);
    this._binauralRig.gainR.gain.setTargetAtTime(targetGain, now, tau);
  }

  start() {
    if (this._running) return;
    this._running = true;
    if (this._ctx) {
      this._nextStepTime = this._ctx.currentTime + 0.08;
      this._syncBinauralParams(0.4);
      this._scheduleTick();
      this._timerId = setInterval(() => this._scheduleTick(), 180);
    }
  }

  stop() {
    this._running = false;
    if (this._timerId !== null) {
      clearInterval(this._timerId);
      this._timerId = null;
    }
    this._syncBinauralParams(0.25);
  }

  setMood(mood) {
    const next = COMPOSER_MOOD_MAP[mood] ? mood : 'zen';
    if (next !== this.mood) {
      this.mood = next;
      this._stepCursor = 0;
      this._resetDeterministicChain(next);
      this._syncLiveChordForMood(next);
      if (this._ctx && this._running) {
        this._nextStepTime = Math.max(this._ctx.currentTime + 0.12, this._nextStepTime);
      }
    }
    return this.mood;
  }

  setLevel(level, rampSec = 0.15) {
    this.level = clamp(level, 0, 1);
    if (this._ctx && this._composerBus && this._wetSend) {
      const now = this._ctx.currentTime;
      const tau = Math.max(0.02, rampSec * 0.35);
      this._composerBus.gain.setTargetAtTime(this.level, now, tau);
      this._wetSend.gain.setTargetAtTime(this.level * 0.68, now, tau);
    }
    return this.level;
  }

  setBinauralMode(mode) {
    this.binauralMode = BINAURAL_MODE_MAP[mode] ? mode : 'off';
    this._syncBinauralParams(0.35);
    return this.binauralMode;
  }

  setBinauralLevel(level) {
    this.binauralLevel = clamp(level, 0, 1);
    this._syncBinauralParams(0.2);
    return this.binauralLevel;
  }

  getBinauralInfo() {
    const meta = BINAURAL_MODE_MAP[this.binauralMode] || BINAURAL_MODE_MAP.off;
    return {
      ...meta,
      level: this.binauralLevel,
      actualBeatHz: Math.abs(meta.carrierRightHz - meta.carrierLeftHz),
    };
  }

  _scheduleTick() {
    if (!this._running || !this._ctx) return;
    const lookaheadSec = 0.45;
    const now = this._ctx.currentTime;
    if (this._nextStepTime < now - 0.1) {
      this._nextStepTime = now + 0.05;
    }

    while (this._nextStepTime < now + lookaheadSec) {
      const event = this.nextMusicalEvent(this._stepCursor);
      if (event.stateIndex >= 0 && event.chordName) {
        this._liveChordIndex = event.stateIndex;
        this._liveChordName = event.chordName;
      }
      this._stepCursor += 1;
      if (!event.isRest && this.level > 0.005) {
        this._synthesizeEventVoices(event, this._nextStepTime);
      }
      this._nextStepTime += event.stepDurationSec;
    }
  }

  _synthesizeEventVoices(event, stepStartTime) {
    const ctx = this._ctx;
    if (!ctx || !this._composerBus) return;

    for (const note of event.notes) {
      const t0 = stepStartTime + note.offsetSec;
      if (note.voice === 'felt-piano') {
        this._triggerFeltPianoVoice(note, t0);
      } else if (note.voice === 'warm-rhodes') {
        this._triggerWarmRhodesVoice(note, t0);
      } else if (note.voice === 'shimmer-pad') {
        this._triggerShimmerPadVoice(note, t0);
      }

      if (typeof this.onNote === 'function') {
        this.onNote({
          ...note,
          stepIndex: event.stepIndex,
          isRest: event.isRest,
          scheduledTime: t0,
          mood: event.mood,
          chordName: event.chordName,
        });
      }
    }
  }

  _connectNoteOutput(voiceOut, panVal, wetRatio = 0.65) {
    const ctx = this._ctx;
    let routed = voiceOut;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(panVal, -1, 1);
      voiceOut.connect(panner);
      routed = panner;
    }
    routed.connect(this._composerBus);
    if (this._wetSend && wetRatio > 0) {
      const send = ctx.createGain();
      send.gain.value = wetRatio;
      routed.connect(send);
      send.connect(this._wetSend);
    }
  }

  /**
   * Velocity-layered Felt Piano:
   * Fundamental + soft wool-hammer thud + 2nd/3rd overtone dynamic lowpass bloom.
   */
  _triggerFeltPianoVoice(note, t0) {
    const ctx = this._ctx;
    const dur = clamp(note.durationSec, 0.8, 7.5);
    const vel = clamp(note.velocity, 0.1, 0.9);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const peakCutoff = 520 + vel * 2150;
    filter.frequency.setValueAtTime(peakCutoff, t0);
    filter.frequency.exponentialRampToValueAtTime(360, t0 + dur * 0.78);
    filter.Q.value = 0.65;

    const amp = ctx.createGain();
    const peakAmp = vel * 0.20;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peakAmp, t0 + 0.018);
    amp.gain.exponentialRampToValueAtTime(peakAmp * 0.34, t0 + dur * 0.42);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    // Fundamental + 2nd & 3rd felt overtones
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(note.freqHz, t0);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(note.freqHz * 2.0008, t0);
    const g2 = ctx.createGain();
    g2.gain.value = 0.16 * vel;

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(note.freqHz * 3.002, t0);
    const g3 = ctx.createGain();
    g3.gain.value = 0.05 * vel;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);

    // Soft wool-hammer thud transient
    if (this._hammerNoiseBuffer) {
      const hammer = ctx.createBufferSource();
      hammer.buffer = this._hammerNoiseBuffer;
      const hBp = ctx.createBiquadFilter();
      hBp.type = 'bandpass';
      hBp.frequency.value = 185;
      hBp.Q.value = 1.6;
      const hGain = ctx.createGain();
      hGain.gain.value = vel * 0.14;
      hammer.connect(hBp);
      hBp.connect(hGain);
      hGain.connect(filter);
      hammer.start(t0);
    }

    filter.connect(amp);
    this._connectNoteOutput(amp, note.pan, 0.72);

    const stopAt = t0 + dur + 0.06;
    osc1.start(t0);
    osc2.start(t0);
    osc3.start(t0);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  /**
   * Warm Maj9 Lo-Fi Rhodes:
   * Warm fundamental reed + delicate decaying bell tine + gentle lowpass warmth.
   */
  _triggerWarmRhodesVoice(note, t0) {
    const ctx = this._ctx;
    const dur = clamp(note.durationSec, 0.8, 6.0);
    const vel = clamp(note.velocity, 0.1, 0.9);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(760 + vel * 1850, t0);
    lp.frequency.exponentialRampToValueAtTime(480, t0 + dur * 0.8);

    const amp = ctx.createGain();
    const peak = vel * 0.18;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peak, t0 + 0.014);
    amp.gain.exponentialRampToValueAtTime(peak * 0.42, t0 + dur * 0.45);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(note.freqHz, t0);

    const warmOsc = ctx.createOscillator();
    warmOsc.type = 'triangle';
    warmOsc.frequency.setValueAtTime(note.freqHz, t0);
    warmOsc.detune.value = 4.5;
    const warmGain = ctx.createGain();
    warmGain.gain.value = 0.25;

    // Characteristic Rhodes bell tine harmonic (6x / 7x soft chime transient)
    const tineOsc = ctx.createOscillator();
    tineOsc.type = 'sine';
    tineOsc.frequency.setValueAtTime(note.freqHz * 6.0, t0);
    const tineEnv = ctx.createGain();
    tineEnv.gain.setValueAtTime(vel * 0.055, t0);
    tineEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);

    bodyOsc.connect(lp);
    warmOsc.connect(warmGain);
    warmGain.connect(lp);
    tineOsc.connect(tineEnv);
    tineEnv.connect(lp);

    lp.connect(amp);
    this._connectNoteOutput(amp, note.pan, 0.54);

    const stopAt = t0 + dur + 0.06;
    bodyOsc.start(t0);
    warmOsc.start(t0);
    tineOsc.start(t0);
    bodyOsc.stop(stopAt);
    warmOsc.stop(stopAt);
    tineOsc.stop(t0 + 0.22);
  }

  /**
   * Lydian Stereo Detuned Chorus Shimmer Pad:
   * Slow blooming envelope, 3 detuned chorus voices + soft octave shimmer.
   */
  _triggerShimmerPadVoice(note, t0) {
    const ctx = this._ctx;
    const dur = clamp(note.durationSec, 2.2, 9.5);
    const vel = clamp(note.velocity, 0.1, 0.85);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t0);
    lp.frequency.linearRampToValueAtTime(1180 + vel * 650, t0 + dur * 0.42);
    lp.frequency.exponentialRampToValueAtTime(440, t0 + dur);
    lp.Q.value = 0.8;

    const amp = ctx.createGain();
    const peak = vel * 0.125;
    const attackEnd = t0 + Math.min(1.65, dur * 0.35);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peak, attackEnd);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const oscCenter = ctx.createOscillator();
    oscCenter.type = 'triangle';
    oscCenter.frequency.setValueAtTime(note.freqHz, t0);

    const oscLeft = ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.setValueAtTime(note.freqHz, t0);
    oscLeft.detune.value = -7.5;

    const oscRight = ctx.createOscillator();
    oscRight.type = 'sine';
    oscRight.frequency.setValueAtTime(note.freqHz, t0);
    oscRight.detune.value = 7.5;

    const oscShimmer = ctx.createOscillator();
    oscShimmer.type = 'sine';
    oscShimmer.frequency.setValueAtTime(note.freqHz * 2.0, t0);
    const shimGain = ctx.createGain();
    shimGain.gain.value = 0.18;

    oscCenter.connect(lp);
    oscLeft.connect(lp);
    oscRight.connect(lp);
    oscShimmer.connect(shimGain);
    shimGain.connect(lp);

    lp.connect(amp);
    this._connectNoteOutput(amp, note.pan, 0.92);

    const stopAt = t0 + dur + 0.08;
    oscCenter.start(t0);
    oscLeft.start(t0);
    oscRight.start(t0);
    oscShimmer.start(t0);
    oscCenter.stop(stopAt);
    oscLeft.stop(stopAt);
    oscRight.stop(stopAt);
    oscShimmer.stop(stopAt);
  }

  dispose() {
    this.stop();
    if (this._binauralRig) {
      try {
        this._binauralRig.oscL.stop();
        this._binauralRig.oscR.stop();
        this._binauralRig.oscL.disconnect();
        this._binauralRig.oscR.disconnect();
      } catch {}
      this._binauralRig = null;
    }
    try {
      if (this._composerBus) this._composerBus.disconnect();
      if (this._wetSend) this._wetSend.disconnect();
    } catch {}
  }
}
