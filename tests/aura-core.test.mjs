import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SOUND_CHANNELS,
  SOUND_CHANNEL_IDS,
  computeSpatialAcousticParams,
  playCompletionBowl,
  synthesizeChimeBell,
  synthesizeColoredNoise,
  synthesizeDropletPing,
  synthesizeSingingBowlHit,
} from '../src/audio/dsp-channels.mjs';

import {
  BINAURAL_MODES,
  BINAURAL_MODE_MAP,
  COMPOSER_MOODS,
  GenerativeComposer,
  MOOD_HARMONY_MODELS,
  midiToFreq,
} from '../src/audio/generative-composer.mjs';

import {
  HARMONIA_KEYCAPS,
  HARMONIA_KEYS,
  HARMONIA_VOICES,
  HARMONIA_VOICE_IDS,
  midiToNoteName,
  resolveHarmoniaScaleVoicing,
  resolveHarmoniaStringIndex,
  synthesizeHarmoniaPluck,
} from '../src/audio/harmonia-instrument.mjs';

import {
  SLEEP_PRESETS,
  SLEEP_PRESET_MAP,
  SleepRitualController,
  computeSleepFadeEnvelope,
} from '../src/audio/sleep-ritual.mjs';

import {
  SCENE_CROSSFADE_SEC,
  SCENE_RECIPES,
  SpatialAudioEngine,
  deserializeCustomMix,
  exponentialCrossfadeCurve,
  interpolateMixRecipes,
  serializeCustomMix,
  synthesizeSanctuaryImpulseResponse,
} from '../src/audio/spatial-mixer.mjs';

function createMockAudioParam(initial = 0) {
  return {
    value: initial,
    setValueAtTime(v) {
      this.value = v;
    },
    linearRampToValueAtTime(v) {
      this.value = v;
    },
    exponentialRampToValueAtTime(v) {
      this.value = v;
    },
    setTargetAtTime(v) {
      this.value = v;
    },
  };
}

function createMockAudioContext(sampleRate = 44100) {
  const makeNode = (extra = {}) => ({
    connect() {},
    disconnect() {},
    ...extra,
  });

  return {
    sampleRate,
    currentTime: 0,
    state: 'running',
    destination: makeNode(),
    resume() {
      this.state = 'running';
      return Promise.resolve();
    },
    close() {
      this.state = 'closed';
      return Promise.resolve();
    },
    createGain() {
      return makeNode({ gain: createMockAudioParam(1) });
    },
    createStereoPanner() {
      return makeNode({ pan: createMockAudioParam(0) });
    },
    createBiquadFilter() {
      return makeNode({
        type: 'lowpass',
        frequency: createMockAudioParam(1000),
        Q: createMockAudioParam(1),
      });
    },
    createOscillator() {
      return makeNode({
        type: 'sine',
        frequency: createMockAudioParam(440),
        detune: createMockAudioParam(0),
        start() {},
        stop() {},
      });
    },
    createBuffer(channels, length, sr) {
      const chData = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate: sr,
        getChannelData(idx) {
          return chData[idx];
        },
      };
    },
    createBufferSource() {
      return makeNode({
        buffer: null,
        loop: false,
        playbackRate: createMockAudioParam(1),
        start() {},
        stop() {},
      });
    },
    createConvolver() {
      return makeNode({ buffer: null });
    },
    createWaveShaper() {
      return makeNode({ curve: null, oversample: 'none' });
    },
    createDynamicsCompressor() {
      return makeNode({
        threshold: createMockAudioParam(-8),
        knee: createMockAudioParam(12),
        ratio: createMockAudioParam(3),
        attack: createMockAudioParam(0.01),
        release: createMockAudioParam(0.2),
      });
    },
    createChannelMerger() {
      return makeNode();
    },
    createAnalyser() {
      return makeNode({
        fftSize: 64,
        smoothingTimeConstant: 0.8,
        get frequencyBinCount() {
          return this.fftSize >> 1;
        },
        getByteFrequencyData(arr) {
          for (let i = 0; i < arr.length; i += 1) {
            arr[i] = Math.max(12, Math.floor(165 * Math.exp(-i * 0.08)));
          }
        },
        getByteTimeDomainData(arr) {
          for (let i = 0; i < arr.length; i += 1) {
            arr[i] = Math.round(128 + 26 * Math.sin((i / arr.length) * Math.PI * 2));
          }
        },
      });
    },
  };
}

test('SOUND_CHANNELS defines 6 organic spatial foley channels and pure buffer synthesizers', () => {
  assert.equal(SOUND_CHANNELS.length, 6);
  assert.deepEqual(SOUND_CHANNEL_IDS, ['rain', 'tide', 'wind', 'hearth', 'vinyl', 'chime']);

  for (const ch of SOUND_CHANNELS) {
    assert.ok(ch.label.includes('·'));
    assert.ok(ch.shortLabel.length >= 2);
    assert.match(ch.color, /^#[0-9a-f]{6}$/i);
    assert.ok(ch.defaultLevel >= 0 && ch.defaultLevel <= 1);
    assert.ok(ch.defaultX >= -1 && ch.defaultX <= 1);
    assert.ok(ch.defaultY >= 0 && ch.defaultY <= 1);
  }

  for (const color of ['pink', 'brown', 'velvet']) {
    const noise = synthesizeColoredNoise(22050, 1.2, color, 4242);
    assert.equal(noise.length, Math.floor(22050 * 1.2));
    let mean = 0;
    let maxVal = 0;
    for (let i = 0; i < noise.length; i += 1) {
      assert.ok(Number.isFinite(noise[i]));
      mean += noise[i];
      maxVal = Math.max(maxVal, Math.abs(noise[i]));
    }
    assert.ok(Math.abs(mean / noise.length) < 1e-4);
    assert.ok(maxVal > 0.05 && maxVal <= 0.85);
  }

  const drop = synthesizeDropletPing(44100, 1420);
  assert.ok(drop.length > 2000);
  assert.equal(drop[0], 0);

  const chime = synthesizeChimeBell(44100, 880, 1.5);
  assert.equal(chime.length, Math.floor(44100 * 1.5));
  assert.equal(chime[0], 0);

  const bowl = synthesizeSingingBowlHit(44100, 256, 2.4);
  assert.equal(bowl.length, Math.floor(44100 * 2.4));
  assert.equal(bowl[0], 0);
  let bowlPeak = 0;
  for (let i = 0; i < bowl.length; i += 1) {
    assert.ok(Number.isFinite(bowl[i]));
    bowlPeak = Math.max(bowlPeak, Math.abs(bowl[i]));
  }
  assert.ok(bowlPeak > 0.25 && bowlPeak < 0.86);

  const headlessBowl = playCompletionBowl(null, null, { baseFreq: 288, gain: 0.5 });
  assert.equal(headlessBowl.played, false);
  assert.equal(headlessBowl.baseFreq, 288);
  assert.ok(headlessBowl.peak > 0.25);
});

test('computeSpatialAcousticParams enforces equal-power azimuth panning, air absorption, and solo/mute', () => {
  const leftEdge = computeSpatialAcousticParams({ level: 0.8, x: -1, y: 0 });
  assert.ok(Math.abs(leftEdge.gainL - 1) < 1e-12);
  assert.ok(Math.abs(leftEdge.gainR) < 1e-12);
  assert.ok(Math.abs(leftEdge.airCutoffHz - 16500) < 1e-6);

  const rightEdge = computeSpatialAcousticParams({ level: 0.8, x: 1, y: 1 });
  assert.ok(Math.abs(rightEdge.gainL) < 1e-12);
  assert.ok(Math.abs(rightEdge.gainR - 1) < 1e-12);
  assert.ok(Math.abs(rightEdge.airCutoffHz - 1350) < 1e-6);

  for (const x of [-0.85, -0.4, 0, 0.35, 0.92]) {
    const p = computeSpatialAcousticParams({ level: 0.7, x, y: 0.45 });
    const power = p.gainL * p.gainL + p.gainR * p.gainR;
    assert.ok(Math.abs(power - 1) < 1e-12);
  }

  const near = computeSpatialAcousticParams({ level: 0.75, x: 0, y: 0.1 });
  const far = computeSpatialAcousticParams({ level: 0.75, x: 0, y: 0.9 });
  assert.ok(far.airCutoffHz < near.airCutoffHz);
  assert.ok(far.directGain < near.directGain);
  assert.ok(far.reverbSend > near.reverbSend);

  const muted = computeSpatialAcousticParams({ level: 0.9, muted: true });
  assert.equal(muted.effectiveLevel, 0);
  assert.equal(muted.directGain, 0);
  assert.equal(muted.reverbSend, 0);

  const nonSoloed = computeSpatialAcousticParams({ level: 0.9, solo: false, anySolo: true });
  assert.equal(nonSoloed.effectiveLevel, 0);

  const soloed = computeSpatialAcousticParams({ level: 0.9, solo: true, anySolo: true });
  assert.equal(soloed.effectiveLevel, 0.9);
});

test('synthesizeSanctuaryImpulseResponse creates decorrelated decaying stereo hall impulse', () => {
  const ir = synthesizeSanctuaryImpulseResponse(44100, 2.4, 1.7, 20261227);
  assert.equal(ir.left.length, Math.floor(44100 * 2.4));
  assert.equal(ir.right.length, ir.left.length);

  let diffEnergy = 0;
  let earlySq = 0;
  let lateSq = 0;
  let earlyCount = 0;
  let lateCount = 0;
  let peak = 0;

  for (let i = 0; i < ir.left.length; i += 1) {
    const l = ir.left[i];
    const r = ir.right[i];
    assert.ok(Number.isFinite(l) && Number.isFinite(r));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    diffEnergy += Math.abs(l - r);

    const sec = i / ir.sampleRate;
    if (sec >= 0.02 && sec <= 0.35) {
      earlySq += l * l + r * r;
      earlyCount += 2;
    } else if (sec >= 1.7 && sec <= 2.3) {
      lateSq += l * l + r * r;
      lateCount += 2;
    }
  }

  const earlyRms = Math.sqrt(earlySq / earlyCount);
  const lateRms = Math.sqrt(lateSq / lateCount);
  assert.ok(diffEnergy > 50, 'Stereo channels must be acoustically decorrelated');
  assert.ok(peak > 0.5 && peak <= 0.75);
  assert.ok(lateRms < earlyRms * 0.22, 'Late sanctuary tail must decay exponentially');
});

test('GenerativeComposer enforces Markov probability rows, deterministic seeding, and strict scale legality', () => {
  assert.deepEqual(
    COMPOSER_MOODS.map((m) => m.id),
    ['zen', 'lofi', 'cosmos', 'off']
  );

  for (const moodId of ['zen', 'lofi', 'cosmos']) {
    const model = MOOD_HARMONY_MODELS[moodId];
    assert.equal(model.transitions.length, model.chords.length);
    for (const row of model.transitions) {
      assert.equal(row.length, model.chords.length);
      const rowSum = row.reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(rowSum - 1) < 1e-9);
    }

    const compA = new GenerativeComposer({ seed: 777111, mood: moodId });
    const compB = new GenerativeComposer({ seed: 777111, mood: moodId });
    const legalPCs = new Set(model.scalePitchClasses);
    let activeNotesTotal = 0;

    for (let step = 0; step < 42; step += 1) {
      const evA = compA.nextMusicalEvent(step);
      const evB = compB.nextMusicalEvent(step);
      assert.deepEqual(evA, evB, `Step ${step} in ${moodId} must be 100% deterministic`);
      assert.equal(evA.mood, moodId);
      assert.ok(evA.stepDurationSec >= model.stepRangeSec[0]);
      assert.ok(evA.stepDurationSec <= model.stepRangeSec[1]);

      for (const note of evA.notes) {
        activeNotesTotal += 1;
        const pc = ((note.midi % 12) + 12) % 12;
        assert.ok(
          legalPCs.has(pc),
          `Note MIDI ${note.midi} (pc ${pc}) must belong to ${moodId} scale [${[...legalPCs]}]`
        );
        assert.ok(note.freqHz > 50 && note.freqHz < 2000);
        assert.ok(note.velocity >= 0.15 && note.velocity <= 0.8);
        assert.ok(note.offsetSec >= 0);
      }
    }
    assert.ok(activeNotesTotal > 60);
  }

  const pureNature = new GenerativeComposer({ seed: 42, mood: 'off' });
  for (let step = 0; step < 6; step += 1) {
    const ev = pureNature.nextMusicalEvent(step);
    assert.equal(ev.mood, 'off');
    assert.equal(ev.isRest, true);
    assert.equal(ev.notes.length, 0);
  }
});

test('BINAURAL_MODES matches exact carrier pairs and beat frequency offsets', () => {
  assert.equal(BINAURAL_MODES.length, 5);
  assert.equal(BINAURAL_MODE_MAP.off.beatHz, 0);

  assert.equal(BINAURAL_MODE_MAP.alpha.carrierLeftHz, 200);
  assert.equal(BINAURAL_MODE_MAP.alpha.carrierRightHz, 210);
  assert.equal(BINAURAL_MODE_MAP.alpha.beatHz, 10);

  assert.equal(BINAURAL_MODE_MAP.beta.beatHz, 16);
  assert.equal(BINAURAL_MODE_MAP.theta.beatHz, 6);
  assert.equal(BINAURAL_MODE_MAP.delta.beatHz, 2.5);

  for (const mode of BINAURAL_MODES) {
    const diff = Number((mode.carrierRightHz - mode.carrierLeftHz).toFixed(4));
    assert.equal(diff, mode.beatHz);
  }
});

test('SCENE_RECIPES and 1.6s exponential crossfade interpolate cleanly across all 8 worlds', () => {
  assert.equal(SCENE_CROSSFADE_SEC, 1.6);
  const expectedWorlds = [
    'kyoto-rain',
    'aurora-fjord',
    'abyssal-glow',
    'golden-coast',
    'alpine-hearth',
    'neotokyo-glass',
    'garden-eaves',
    'mountain-cat',
  ];
  assert.deepEqual(Object.keys(SCENE_RECIPES), expectedWorlds);

  const fromRecipe = SCENE_RECIPES['kyoto-rain'];
  const toRecipe = SCENE_RECIPES['alpine-hearth'];

  assert.equal(exponentialCrossfadeCurve(0), 0);
  assert.equal(exponentialCrossfadeCurve(1), 1);
  assert.ok(exponentialCrossfadeCurve(0.5) > 0.7, 'Exponential ease rises smoothly above linear midpoint');

  const startSnap = interpolateMixRecipes(fromRecipe, toRecipe, 0);
  const midSnap = interpolateMixRecipes(fromRecipe, toRecipe, 0.5);
  const endSnap = interpolateMixRecipes(fromRecipe, toRecipe, 1);

  assert.ok(Math.abs(startSnap.channels.rain.level - 0.72) < 1e-9);
  assert.ok(Math.abs(startSnap.channels.hearth.level - 0.0) < 1e-9);
  assert.ok(midSnap.channels.rain.level < 0.3 && midSnap.channels.rain.level > 0);
  assert.ok(midSnap.channels.hearth.level > 0.5 && midSnap.channels.hearth.level < 0.78);
  assert.ok(Math.abs(endSnap.channels.rain.level - 0.0) < 1e-9);
  assert.ok(Math.abs(endSnap.channels.hearth.level - 0.78) < 1e-9);
});

test('SpatialAudioEngine manages live WebAudio graph, 64-bin reactivity, crossfades, and custom mix JSON', () => {
  const engine = new SpatialAudioEngine({
    initialSceneId: 'kyoto-rain',
    seed: 20261227,
    audioContextFactory: () => createMockAudioContext(44100),
  });

  // Pre-play breathing reactive fallback
  const idleReactive = engine.getAudioReactiveState(1200);
  assert.equal(idleReactive.isLiveAudio, false);
  assert.equal(idleReactive.spectrum32.length, 32);
  assert.ok(idleReactive.rms > 0.04 && idleReactive.rms < 0.7);
  assert.ok(idleReactive.low > 0.04 && idleReactive.mid > 0.04 && idleReactive.high > 0.03);

  // Start live procedural audio graph
  assert.equal(engine.play(), true);
  assert.equal(engine.isPlaying, true);

  const liveReactive = engine.getAudioReactiveState(2400);
  assert.equal(liveReactive.isLiveAudio, true);
  assert.equal(liveReactive.spectrum32.length, 32);
  assert.ok(liveReactive.rms > 0.08);

  // Test 1.6s scene recipe crossfade
  engine.applySceneRecipe('golden-coast', { durationSec: 1.6 });
  assert.equal(engine.getState().crossfading, true);
  const fadeStart = engine._crossfade.startMs;
  engine.stepCrossfade(fadeStart + 800);
  assert.equal(engine.getState().crossfading, true);
  engine.stepCrossfade(fadeStart + 1650);
  assert.equal(engine.getState().crossfading, false);
  assert.equal(engine.activeSceneId, 'golden-coast');
  assert.equal(engine.getState().composerMood, 'lofi');
  assert.ok(Math.abs(engine.getState().channels.tide.level - 0.58) < 1e-6);

  // Modify channels, save custom mix, export & re-import JSON
  engine.setChannelState('hearth', { level: 0.64, x: -0.32, y: 0.24 });
  engine.setBinauralMode('beta');
  const saved = engine.saveCustomMix('海岸篝火私享');
  assert.equal(saved.name, '海岸篝火私享');
  assert.equal(saved.binauralMode, 'beta');
  assert.equal(saved.channels.hearth.level, 0.64);

  const exportedJson = engine.exportMixJSON('深夜冥想预设');
  const clamped = deserializeCustomMix({
    name: '越界测试',
    sceneId: 'unknown-scene',
    composerMood: 'invalid-mood',
    binauralMode: 'alpha',
    masterVolume: 4.5,
    channels: {
      rain: { level: 2.4, x: -3.2, y: 9.1 },
    },
  });
  assert.equal(clamped.sceneId, 'kyoto-rain');
  assert.equal(clamped.composerMood, 'zen');
  assert.equal(clamped.masterVolume, 1);
  assert.equal(clamped.channels.rain.level, 1);
  assert.equal(clamped.channels.rain.x, -1);
  assert.equal(clamped.channels.rain.y, 1);

  engine.applySceneRecipe('aurora-fjord', { immediate: true });
  assert.equal(engine.getState().channels.hearth.level, 0);

  const reimported = engine.importMixJSON(exportedJson, { immediate: true });
  assert.equal(reimported.name, '深夜冥想预设');
  assert.ok(Math.abs(engine.getState().channels.hearth.level - 0.64) < 1e-4);

  const bowlHit = engine.playCompletionBowl({ baseFreq: 256 });
  assert.equal(bowlHit.played, true);

  const ripple = engine.triggerInteractionRipple(0.75, 0.25, 0.65);
  assert.equal(ripple.triggered, true);

  engine.dispose();
  assert.equal(engine.isPlaying, false);
});

test('Harmonia 8-string spatial instrument enforces 100% scale legality across 4 moods x 5 chords x 8 strings', () => {
  assert.deepEqual(HARMONIA_KEYS, ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k']);
  assert.deepEqual(HARMONIA_KEYCAPS, ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K']);
  assert.equal(HARMONIA_VOICES.length, 3);
  assert.deepEqual([...HARMONIA_VOICE_IDS].sort(), ['crystal-harp', 'felt-piano', 'warm-rhodes']);

  assert.equal(resolveHarmoniaStringIndex(0), 0);
  assert.equal(resolveHarmoniaStringIndex(7), 7);
  assert.equal(resolveHarmoniaStringIndex('a'), 0);
  assert.equal(resolveHarmoniaStringIndex('K'), 7);
  assert.equal(resolveHarmoniaStringIndex('KeyF'), 3);
  assert.equal(resolveHarmoniaStringIndex('5'), 5);
  assert.equal(resolveHarmoniaStringIndex('z'), -1);
  assert.equal(resolveHarmoniaStringIndex(9), -1);

  assert.equal(midiToNoteName(62), 'D4');
  assert.equal(midiToNoteName(66), 'F#4');
  assert.equal(midiToNoteName(70, { preferFlats: true }), 'Bb4');

  const allMoods = ['zen', 'lofi', 'cosmos', 'off'];
  for (const mood of allMoods) {
    const expectedEffective = mood === 'off' ? 'zen' : mood;
    const model = MOOD_HARMONY_MODELS[expectedEffective];
    const legalScaleSet = new Set(model.scalePitchClasses);

    for (let chordIndex = 0; chordIndex < 5; chordIndex += 1) {
      const chord = model.chords[chordIndex];
      const chordPCSet = new Set(chord.notes.map((n) => ((n % 12) + 12) % 12));
      const voicing = resolveHarmoniaScaleVoicing({ mood, chordIndex, octaveShift: 0 });

      assert.equal(voicing.mood, mood);
      assert.equal(voicing.effectiveMood, expectedEffective);
      assert.equal(voicing.chordIndex, chordIndex);
      assert.equal(voicing.chordName, chord.name);
      assert.equal(voicing.strings.length, 8);

      let chordToneHits = 0;
      for (let i = 0; i < 8; i += 1) {
        const s = voicing.strings[i];
        assert.equal(s.index, i);
        assert.equal(s.key, HARMONIA_KEYS[i]);
        assert.equal(s.keycap, HARMONIA_KEYCAPS[i]);

        const pc = ((s.midi % 12) + 12) % 12;
        assert.ok(
          legalScaleSet.has(pc),
          `Mood ${mood} chord #${chordIndex} string ${i} MIDI ${s.midi} (pc ${pc}) must belong to scale`
        );
        assert.ok(s.midi >= 60 && s.midi <= 84, `MIDI ${s.midi} must sit within middle-bright register 60..84`);
        if (i > 0) {
          const prev = voicing.strings[i - 1];
          assert.ok(s.midi > prev.midi, 'Harmonia strings must ascend strictly from A to K');
          assert.ok(s.midi - prev.midi >= 2, 'Adjacent strings maintain consonant whole-step+ spacing');
        }

        assert.equal(s.isChordTone, chordPCSet.has(pc));
        if (s.isChordTone) chordToneHits += 1;
        assert.ok(Math.abs(s.freqHz - midiToFreq(s.midi)) < 1e-9);
        assert.match(s.noteName, /^[A-G][#b]?\d$/);

        const expectedPan = -0.52 + (i / 7) * 1.04;
        const expectedNormX = 0.16 + (i / 7) * 0.68;
        assert.ok(Math.abs(s.pan - expectedPan) < 1e-12);
        assert.ok(Math.abs(s.normX - expectedNormX) < 1e-12);
      }

      const spanSemitones = voicing.strings[7].midi - voicing.strings[0].midi;
      assert.ok(spanSemitones >= 16 && spanSemitones <= 24, `Voicing span ${spanSemitones} covers ~1.5-2 octaves`);
      assert.ok(chordToneHits >= 4, 'Voicing emphasizes active Markov chord tones');
    }
  }

  // Octave shift preserves exact pitch classes shifted by +-12 semitones
  const baseVoicing = resolveHarmoniaScaleVoicing({ mood: 'cosmos', chordIndex: 2, octaveShift: 0 });
  const highVoicing = resolveHarmoniaScaleVoicing({ mood: 'cosmos', chordIndex: 2, octaveShift: 1 });
  for (let i = 0; i < 8; i += 1) {
    assert.equal(highVoicing.strings[i].midi, baseVoicing.strings[i].midi + 12);
  }

  // Headless & WebAudio pluck synthesis across all 3 voices
  const headlessPluck = synthesizeHarmoniaPluck(null, {}, { voice: 'crystal-harp', midi: 69 });
  assert.equal(headlessPluck.played, false);

  const mockCtx = createMockAudioContext(44100);
  const dryBus = mockCtx.createGain();
  const wetBus = mockCtx.createGain();
  for (const voiceId of HARMONIA_VOICE_IDS) {
    const res = synthesizeHarmoniaPluck(
      mockCtx,
      { dryNode: dryBus, wetNode: wetBus },
      { voice: voiceId, midi: 67, velocity: 0.76, pan: 0.25 }
    );
    assert.equal(res.played, true);
    assert.equal(res.voice, voiceId);
  }
});

test('SleepRitualController and computeSleepFadeEnvelope guarantee monotonic exponential fade and exact zeroing', () => {
  assert.deepEqual(
    SLEEP_PRESETS.map((p) => p.id),
    ['off', '15', '30', '60']
  );
  assert.equal(SLEEP_PRESET_MAP['15'].minutes, 15);
  assert.equal(SLEEP_PRESET_MAP['30'].minutes, 30);
  assert.equal(SLEEP_PRESET_MAP['60'].minutes, 60);

  const offEnv = computeSleepFadeEnvelope(120, 0);
  assert.deepEqual(offEnv, {
    active: false,
    progress01: 0,
    audioMultiplier: 1,
    brightnessMultiplier: 1,
    completed: false,
  });

  const startEnv = computeSleepFadeEnvelope(0, 1800);
  assert.equal(startEnv.active, true);
  assert.equal(startEnv.audioMultiplier, 1);
  assert.equal(startEnv.brightnessMultiplier, 1);
  assert.equal(startEnv.completed, false);

  let prevAudio = 1;
  let prevBright = 1;
  const totalSec = 1800;
  for (let step = 1; step < 200; step += 1) {
    const elapsed = (totalSec * step) / 200;
    const env = computeSleepFadeEnvelope(elapsed, totalSec);
    assert.equal(env.active, true);
    assert.equal(env.completed, false);
    assert.ok(env.audioMultiplier < prevAudio, `Audio multiplier must decay strictly at step ${step}`);
    assert.ok(
      env.brightnessMultiplier < prevBright,
      `Brightness multiplier must decay strictly at step ${step}`
    );
    assert.ok(env.audioMultiplier > 0 && env.brightnessMultiplier > 0);
    prevAudio = env.audioMultiplier;
    prevBright = env.brightnessMultiplier;
  }

  const endEnv = computeSleepFadeEnvelope(1800, 1800);
  assert.equal(endEnv.progress01, 1);
  assert.equal(endEnv.audioMultiplier, 0);
  assert.equal(endEnv.brightnessMultiplier, 0);
  assert.equal(endEnv.completed, true);

  let completedHits = 0;
  let wakeHits = 0;
  const ritual = new SleepRitualController({
    onComplete: () => {
      completedHits += 1;
    },
    onWake: () => {
      wakeHits += 1;
    },
  });

  assert.equal(ritual.getState().active, false);
  const started = ritual.start(15);
  assert.equal(started.active, true);
  assert.equal(started.minutes, 15);
  assert.equal(started.remainingSec, 900);
  assert.equal(started.display, '15:00');
  assert.equal(started.audioMultiplier, 1);

  const mid = ritual.advanceForTest(450);
  assert.equal(mid.display, '07:30');
  assert.ok(mid.audioMultiplier > 0.05 && mid.audioMultiplier < 0.35);
  assert.ok(mid.brightnessMultiplier > mid.audioMultiplier);

  const done = ritual.advanceForTest(450);
  assert.equal(done.completed, true);
  assert.equal(done.active, false);
  assert.equal(done.remainingSec, 0);
  assert.equal(done.display, '00:00');
  assert.equal(done.audioMultiplier, 0);
  assert.equal(done.brightnessMultiplier, 0);
  assert.equal(completedHits, 1);

  const woken = ritual.wake();
  assert.equal(woken.active, false);
  assert.equal(woken.completed, false);
  assert.equal(woken.audioMultiplier, 1);
  assert.equal(woken.brightnessMultiplier, 1);
  assert.equal(wakeHits, 1);
});

test('SpatialAudioEngine integrates Harmonia live plucking while paused/playing and non-destructive Sleep multiplier', () => {
  const capturedEvents = [];
  const engine = new SpatialAudioEngine({
    initialSceneId: 'kyoto-rain',
    seed: 20261227,
    audioContextFactory: () => createMockAudioContext(44100),
    onHarmoniaNote: (evt) => capturedEvents.push(evt),
  });

  engine.setMasterVolume(0.8);

  // Plucking Harmonia before Play wakes WebAudio for the instrument while keeping ambient nature paused
  const idlePluck = engine.triggerHarmoniaString('a', { velocity: 0.75 });
  assert.ok(idlePluck);
  assert.equal(idlePluck.played, true);
  assert.equal(idlePluck.index, 0);
  assert.equal(idlePluck.key, 'a');
  assert.equal(idlePluck.voice, 'crystal-harp');
  assert.equal(engine.isPlaying, false, 'Ambient soundscape remains peacefully paused');
  assert.equal(engine._ambientDryGate.gain.value, 0, 'Ambient dry foley gate stays muted');
  assert.equal(engine._ambientWetGate.gain.value, 0, 'Ambient wet foley gate stays muted');
  assert.ok(Math.abs(engine._masterGain.gain.value - 0.8) < 1e-6);
  assert.equal(capturedEvents.length, 1);

  // Invalid keys return null without side effects
  assert.equal(engine.triggerHarmoniaString('x'), null);
  assert.equal(capturedEvents.length, 1);

  // Switch voice & start ambient soundscape + generative harmony
  assert.equal(engine.setHarmoniaVoice('warm-rhodes'), 'warm-rhodes');
  engine.play();
  assert.equal(engine.isPlaying, true);
  assert.equal(engine._ambientDryGate.gain.value, 1);

  engine.setComposerMood('off');
  const harmonyOff = engine.composer.getHarmonyContext();
  assert.equal(harmonyOff.mood, 'off');
  assert.equal(harmonyOff.effectiveMood, 'zen');
  assert.equal(harmonyOff.strings.length, 8);

  const upperPluck = engine.triggerHarmoniaString(7, { velocity: 0.68 });
  assert.equal(upperPluck.index, 7);
  assert.equal(upperPluck.keycap, 'K');
  assert.equal(upperPluck.voice, 'warm-rhodes');
  assert.equal(upperPluck.pan, 0.52);

  // Sleep volume multiplier scales masterGain smoothly without mutating user masterVolume
  engine.setSleepVolumeMultiplier(0.25);
  assert.equal(engine.getMasterVolume(), 0.8);
  assert.equal(engine.getState().masterVolume, 0.8);
  assert.ok(Math.abs(engine._masterGain.gain.value - 0.2) < 1e-6);

  engine.setSleepVolumeMultiplier(0);
  assert.equal(engine.getMasterVolume(), 0.8);
  assert.equal(engine._masterGain.gain.value, 0);

  engine.pause();
  assert.equal(engine.isPlaying, false);
  engine.dispose();
});

test('timer chime uses the live master once while the soundscape is paused, including mute and sleep', () => {
  const engine = new SpatialAudioEngine({ audioContextFactory: () => createMockAudioContext(44100) });
  engine.init();
  engine.setMasterVolume(0.8);
  engine.setSleepVolumeMultiplier(0.25);
  const chime = engine.playCompletionBowl({ gain: 0.42 });
  assert.equal(chime.played, true);
  assert.equal(engine.isPlaying, false);
  assert.equal(engine._ambientDryGate.gain.value, 0);
  assert.equal(engine._ambientWetGate.gain.value, 0);
  assert.equal(chime.gain, 0.42);
  assert.equal(engine._masterGain.gain.value, 0.2);
  engine.setMasterVolume(0);
  assert.equal(engine._masterGain.gain.value, 0);
  engine.playCompletionBowl();
  assert.equal(engine._masterGain.gain.value, 0);
  engine.setSleepVolumeMultiplier(0);
  engine.setMasterVolume(1);
  assert.equal(engine._masterGain.gain.value, 0);
  engine.dispose();
});
