// AuraSphere 2.0 · Harmonia Spatial Touch & Keyboard Instrument Engine
// Zero-wrong-note Markov chord-snapped 8-string voicing & pure WebAudio synthesis.

import { clamp, createSeededRng } from './dsp-channels.mjs';
import { MOOD_HARMONY_MODELS, midiToFreq } from './generative-composer.mjs';

export const HARMONIA_KEYS = Object.freeze(['a', 's', 'd', 'f', 'g', 'h', 'j', 'k']);
export const HARMONIA_KEYCAPS = Object.freeze(HARMONIA_KEYS.map((k) => k.toUpperCase()));

export const HARMONIA_VOICES = Object.freeze([
  Object.freeze({
    id: 'crystal-harp',
    label: '空灵琉璃琴 · Crystal Harp',
    shortLabel: '琉璃竖琴',
    nameZh: '空灵琉璃竖琴',
    nameEn: 'Crystal Harp',
    wetRatio: 0.78,
    description: '纯正弦基频与清透高次泛音拨弦瞬态，宛如晨露滴落琉璃',
  }),
  Object.freeze({
    id: 'felt-piano',
    label: '静谧毛毡钢 · Felt Piano',
    shortLabel: '毛毡钢琴',
    nameZh: '静谧毛毡钢琴',
    nameEn: 'Felt Piano',
    wetRatio: 0.72,
    description: '柔和羊毛弦槌木质共鸣与温暖泛音呼吸',
  }),
  Object.freeze({
    id: 'warm-rhodes',
    label: '落日暖电钢 · Warm Rhodes',
    shortLabel: '落日暖电钢',
    nameZh: '落日暖电钢',
    nameEn: 'Warm Rhodes',
    wetRatio: 0.58,
    description: '温润簧片基音与钟鸣泛音交织的暮色质感',
  }),
]);

export const HARMONIA_VOICE_IDS = Object.freeze(HARMONIA_VOICES.map((v) => v.id));
export const HARMONIA_VOICE_MAP = Object.freeze(
  Object.fromEntries(HARMONIA_VOICES.map((v) => [v.id, v]))
);

const NOTE_NAMES_SHARP = Object.freeze([
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
]);

const NOTE_NAMES_FLAT = Object.freeze([
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
]);

const feltHammerBufferCache = new WeakMap();

function getFeltHammerBuffer(ctx) {
  if (!ctx || typeof ctx.createBuffer !== 'function') return null;
  let cached = feltHammerBufferCache.get(ctx);
  if (cached) return cached;

  const sr = Math.max(8000, Math.floor(ctx.sampleRate || 44100));
  const len = Math.floor(sr * 0.028);
  const buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  const rng = createSeededRng(90210);
  for (let i = 0; i < len; i += 1) {
    const t = i / len;
    data[i] = (rng() * 2 - 1) * Math.sin(Math.PI * t) * Math.exp(-t * 5.8) * 0.34;
  }
  feltHammerBufferCache.set(ctx, buf);
  return buf;
}

export function midiToNoteName(midi, { preferFlats = false } = {}) {
  const m = Math.round(Number.isFinite(midi) ? midi : 60);
  const pc = ((m % 12) + 12) % 12;
  const octave = Math.floor(m / 12) - 1;
  const table = preferFlats ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
  return `${table[pc]}${octave}`;
}

/**
 * Resolves a string index (0..7) from a numeric index, numeric string ('0'..'7'),
 * character key ('a'..'k' / 'A'..'K'), or KeyboardEvent.code ('KeyA'..'KeyK').
 * Returns -1 when input does not map to one of the 8 Harmonia strings.
 */
export function resolveHarmoniaStringIndex(indexOrKey) {
  if (typeof indexOrKey === 'number') {
    return Number.isInteger(indexOrKey) && indexOrKey >= 0 && indexOrKey < HARMONIA_KEYS.length
      ? indexOrKey
      : -1;
  }
  if (typeof indexOrKey === 'string') {
    const trimmed = indexOrKey.trim();
    if (!trimmed) return -1;
    if (/^[0-7]$/.test(trimmed)) {
      return Number(trimmed);
    }
    const codeMatch = /^Key([a-zA-Z])$/.exec(trimmed);
    const letter = codeMatch ? codeMatch[1].toLowerCase() : trimmed.toLowerCase();
    return HARMONIA_KEYS.indexOf(letter);
  }
  return -1;
}

function selectOptimalEightStringMidis(candidates, chordPCSet, bassPC) {
  const count = candidates.length;
  const targetLen = HARMONIA_KEYS.length;
  if (count <= targetLen) {
    return candidates.slice(0, targetLen);
  }

  // Dynamic programming over (step k in 0..7, candidate index i, start index s)
  // Selects 8 strictly ascending scale tones with smooth whole-step/minor-third harp spacing
  // (2..5 semitones between neighbors) and ~1.5-1.85 octave span anchored to active chord tones.
  let bestPath = null;
  let bestScore = -Infinity;

  for (let s = 0; s <= count - targetLen; s += 1) {
    const startMidi = candidates[s];
    const startPC = ((startMidi % 12) + 12) % 12;
    const startBonus =
      (startPC === bassPC ? 2.4 : 0) +
      (chordPCSet.has(startPC) ? 2.8 : 0) -
      Math.abs(startMidi - (startPC === bassPC ? startMidi : candidates[0] + 2)) * 0.04;

    const dp = Array.from({ length: targetLen }, () => new Float64Array(count).fill(-Infinity));
    const parent = Array.from({ length: targetLen }, () => new Int16Array(count).fill(-1));
    dp[0][s] = startBonus;

    for (let k = 1; k < targetLen; k += 1) {
      const maxPrev = count - (targetLen - k);
      for (let prev = s + k - 1; prev <= maxPrev; prev += 1) {
        const prevScore = dp[k - 1][prev];
        if (prevScore === -Infinity) continue;
        const prevMidi = candidates[prev];

        for (let curr = prev + 1; curr <= count - (targetLen - k); curr += 1) {
          const currMidi = candidates[curr];
          const step = currMidi - prevMidi;
          if (step < 2 || step > 5) continue;

          const pc = ((currMidi % 12) + 12) % 12;
          const chordToneBonus = chordPCSet.has(pc) ? 2.6 : 0.4;
          const stepBonus = step === 2 || step === 3 ? 1.55 : step === 4 ? 0.9 : 0.25;
          const topBonus = k === targetLen - 1 && chordPCSet.has(pc) ? 1.35 : 0;
          const spanPenalty =
            k === targetLen - 1 ? Math.abs(currMidi - startMidi - 19) * 0.32 : 0;

          const candidateScore = prevScore + chordToneBonus + stepBonus + topBonus - spanPenalty;
          if (candidateScore > dp[k][curr]) {
            dp[k][curr] = candidateScore;
            parent[k][curr] = prev;
          }
        }
      }
    }

    for (let endIdx = s + targetLen - 1; endIdx < count; endIdx += 1) {
      const totalScore = dp[targetLen - 1][endIdx];
      if (totalScore > bestScore) {
        bestScore = totalScore;
        const path = new Array(targetLen);
        let cursor = endIdx;
        for (let k = targetLen - 1; k >= 0; k -= 1) {
          path[k] = candidates[cursor];
          cursor = parent[k][cursor];
        }
        bestPath = path;
      }
    }
  }

  return bestPath || candidates.slice(0, targetLen);
}

/**
 * Pure scale & Markov chord voicing resolver for the 8-string Harmonia pad.
 * Falls back smoothly to 'zen' (D Pentatonic [2, 4, 7, 9, 11]) when mood is 'off' or unknown,
 * guaranteeing 100% scale-legal consonant pitches across all moods and chords.
 */
export function resolveHarmoniaScaleVoicing({
  mood = 'zen',
  chordIndex = 0,
  octaveShift = 0,
} = {}) {
  const effectiveMood = MOOD_HARMONY_MODELS[mood] ? mood : 'zen';
  const model = MOOD_HARMONY_MODELS[effectiveMood];
  const chordCount = model.chords.length;
  const rawChordIdx = Number.isFinite(chordIndex) ? Math.trunc(chordIndex) : 0;
  const safeChordIndex = rawChordIdx < 0 ? 0 : rawChordIdx % chordCount;
  const chord = model.chords[safeChordIndex];

  const clampedOctaveShift = clamp(
    Math.round(Number.isFinite(octaveShift) ? octaveShift : 0),
    -2,
    2
  );
  const semitoneShift = clampedOctaveShift * 12;
  const lowMidi = 60 + semitoneShift;
  const highMidi = 84 + semitoneShift;

  const scaleSet = new Set(model.scalePitchClasses);
  const chordPCSet = new Set(
    chord.notes
      .map((n) => ((n % 12) + 12) % 12)
      .filter((pc) => scaleSet.has(pc))
  );
  const bassPC = ((chord.notes[0] % 12) + 12) % 12;

  const candidates = [];
  for (let m = lowMidi; m <= highMidi; m += 1) {
    const pc = ((m % 12) + 12) % 12;
    if (scaleSet.has(pc)) {
      candidates.push(m);
    }
  }

  const selectedMidis = selectOptimalEightStringMidis(candidates, chordPCSet, bassPC);
  const preferFlats = effectiveMood === 'lofi';

  const strings = HARMONIA_KEYS.map((key, index) => {
    const midi = selectedMidis[index];
    const pitchClass = ((midi % 12) + 12) % 12;
    const pan = index === 0 ? -0.52 : index === 7 ? 0.52 : -0.52 + (index / 7) * 1.04;
    const normX = 0.16 + (index / 7) * 0.68;
    const pitchNorm = clamp((midi - lowMidi) / 24, 0, 1);

    return Object.freeze({
      index,
      key,
      keycap: HARMONIA_KEYCAPS[index],
      midi,
      pitchClass,
      noteName: midiToNoteName(midi, { preferFlats }),
      freqHz: midiToFreq(midi),
      isChordTone: chordPCSet.has(pitchClass),
      pan,
      normX,
      pitchNorm,
    });
  });

  return {
    mood,
    effectiveMood,
    chordIndex: safeChordIndex,
    chordName: chord.name,
    octaveShift: clampedOctaveShift,
    scalePitchClasses: [...model.scalePitchClasses],
    chordPitchClasses: [...chordPCSet],
    strings,
  };
}

function routePluckToSanctuary(ctx, voiceOutput, panVal, wetRatio, dryDest, wetDest) {
  let routed = voiceOutput;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(panVal, -1, 1);
    voiceOutput.connect(panner);
    routed = panner;
  }
  routed.connect(dryDest);
  if (wetDest && wetRatio > 0) {
    const wetSend = ctx.createGain();
    wetSend.gain.value = wetRatio;
    routed.connect(wetSend);
    wetSend.connect(wetDest);
  }
}

/**
 * Pure WebAudio physical-modeling string pluck synthesizer for Harmonia.
 * Supports 'crystal-harp', 'felt-piano', and 'warm-rhodes' with Sanctuary Convolution Reverb send.
 */
export function synthesizeHarmoniaPluck(
  ctx,
  { dryNode = null, wetNode = null } = {},
  noteSpec = {}
) {
  const voice = HARMONIA_VOICE_MAP[noteSpec.voice] ? noteSpec.voice : 'crystal-harp';
  const voiceMeta = HARMONIA_VOICE_MAP[voice];
  const midi = Number.isFinite(noteSpec.midi) ? Math.round(noteSpec.midi) : 62;
  const freqHz =
    Number.isFinite(noteSpec.freqHz) && noteSpec.freqHz > 20 ? noteSpec.freqHz : midiToFreq(midi);
  const vel = clamp(noteSpec.velocity ?? 0.72, 0.08, 1.0);
  const pan = clamp(noteSpec.pan ?? 0, -1, 1);
  const defaultDur = voice === 'crystal-harp' ? 2.9 : voice === 'felt-piano' ? 2.65 : 2.45;
  const dur = clamp(noteSpec.durationSec ?? defaultDur, 0.5, 7.5);
  const wetRatio = clamp(noteSpec.wetRatio ?? voiceMeta.wetRatio, 0, 1);

  const dryDest = dryNode || (ctx && ctx.destination) || null;
  if (!ctx || !dryDest) {
    return {
      played: false,
      voice,
      midi,
      freqHz,
      velocity: vel,
      pan,
      durationSec: dur,
      wetRatio,
    };
  }

  const t0 = Math.max(ctx.currentTime, noteSpec.when ?? ctx.currentTime);

  if (voice === 'crystal-harp') {
    // Pure sine fundamental + 2.0 / 3.0 / 4.003x harmonic pluck transient + silky exponential decay
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1850 + vel * 3650, t0);
    lp.frequency.exponentialRampToValueAtTime(760, t0 + dur * 0.86);
    lp.Q.value = 0.72;

    const masterAmp = ctx.createGain();
    const peakAmp = vel * 0.23;
    masterAmp.gain.setValueAtTime(0.0001, t0);
    masterAmp.gain.linearRampToValueAtTime(peakAmp, t0 + 0.006);
    masterAmp.gain.exponentialRampToValueAtTime(peakAmp * 0.36, t0 + dur * 0.34);
    masterAmp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freqHz, t0);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freqHz * 2.0, t0);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.18 * vel, t0);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.64);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freqHz * 3.0, t0);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.095 * vel, t0);
    g3.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.38);

    const osc4 = ctx.createOscillator();
    osc4.type = 'sine';
    osc4.frequency.setValueAtTime(freqHz * 4.003, t0);
    const g4 = ctx.createGain();
    const sparkleDur = Math.min(0.45, dur * 0.24);
    g4.gain.setValueAtTime(0.068 * vel, t0);
    g4.gain.exponentialRampToValueAtTime(0.0001, t0 + sparkleDur);

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    osc3.connect(g3);
    g3.connect(lp);
    osc4.connect(g4);
    g4.connect(lp);

    lp.connect(masterAmp);
    routePluckToSanctuary(ctx, masterAmp, pan, wetRatio, dryDest, wetNode);

    const stopAt = t0 + dur + 0.06;
    osc1.start(t0);
    osc2.start(t0);
    osc3.start(t0);
    osc4.start(t0);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
    osc4.stop(t0 + sparkleDur + 0.04);
  } else if (voice === 'felt-piano') {
    // Collaborative Felt-Piano voice matching GenerativeComposer warmth
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(580 + vel * 2280, t0);
    filter.frequency.exponentialRampToValueAtTime(360, t0 + dur * 0.8);
    filter.Q.value = 0.65;

    const amp = ctx.createGain();
    const peakAmp = vel * 0.22;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peakAmp, t0 + 0.014);
    amp.gain.exponentialRampToValueAtTime(peakAmp * 0.35, t0 + dur * 0.42);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freqHz, t0);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freqHz * 2.0008, t0);
    const g2 = ctx.createGain();
    g2.gain.value = 0.17 * vel;

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freqHz * 3.002, t0);
    const g3 = ctx.createGain();
    g3.gain.value = 0.055 * vel;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);

    const hammerBuf = getFeltHammerBuffer(ctx);
    if (hammerBuf) {
      const hammer = ctx.createBufferSource();
      hammer.buffer = hammerBuf;
      const hBp = ctx.createBiquadFilter();
      hBp.type = 'bandpass';
      hBp.frequency.value = 190;
      hBp.Q.value = 1.6;
      const hGain = ctx.createGain();
      hGain.gain.value = vel * 0.14;
      hammer.connect(hBp);
      hBp.connect(hGain);
      hGain.connect(filter);
      hammer.start(t0);
    }

    filter.connect(amp);
    routePluckToSanctuary(ctx, amp, pan, wetRatio, dryDest, wetNode);

    const stopAt = t0 + dur + 0.06;
    osc1.start(t0);
    osc2.start(t0);
    osc3.start(t0);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  } else {
    // Warm Maj9 Rhodes reed + decaying bell tine chime
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(820 + vel * 2050, t0);
    lp.frequency.exponentialRampToValueAtTime(490, t0 + dur * 0.82);

    const amp = ctx.createGain();
    const peakAmp = vel * 0.20;
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peakAmp, t0 + 0.011);
    amp.gain.exponentialRampToValueAtTime(peakAmp * 0.42, t0 + dur * 0.45);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(freqHz, t0);

    const warmOsc = ctx.createOscillator();
    warmOsc.type = 'triangle';
    warmOsc.frequency.setValueAtTime(freqHz, t0);
    warmOsc.detune.value = 4.5;
    const warmGain = ctx.createGain();
    warmGain.gain.value = 0.26;

    const tineOsc = ctx.createOscillator();
    tineOsc.type = 'sine';
    tineOsc.frequency.setValueAtTime(freqHz * 6.0, t0);
    const tineEnv = ctx.createGain();
    tineEnv.gain.setValueAtTime(vel * 0.062, t0);
    tineEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);

    bodyOsc.connect(lp);
    warmOsc.connect(warmGain);
    warmGain.connect(lp);
    tineOsc.connect(tineEnv);
    tineEnv.connect(lp);

    lp.connect(amp);
    routePluckToSanctuary(ctx, amp, pan, wetRatio, dryDest, wetNode);

    const stopAt = t0 + dur + 0.06;
    bodyOsc.start(t0);
    warmOsc.start(t0);
    tineOsc.start(t0);
    bodyOsc.stop(stopAt);
    warmOsc.stop(stopAt);
    tineOsc.stop(t0 + 0.23);
  }

  return {
    played: true,
    voice,
    midi,
    freqHz,
    velocity: vel,
    pan,
    durationSec: dur,
    scheduledTime: t0,
    wetRatio,
  };
}
