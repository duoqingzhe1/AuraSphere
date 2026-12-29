import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SpatialAudioEngine, SCENE_RECIPE_IDS, COMPOSER_MOOD_IDS, HARMONIA_VOICE_IDS,
  BINAURAL_MODE_IDS, SOUND_CHANNEL_IDS } from '../src/audio/spatial-mixer.mjs';
import { encodeRecipe, decodeRecipe } from '../src/ui/mix-recipe.mjs';
import { dayKey, focusStats, addSession } from '../src/ui/focus-history.mjs';
import { placeRadarLabels } from '../src/ui/spatial-radar-dial.mjs';

test('compact recipes round-trip eight worlds, voices, moods, modes and the full spatial mix', () => {
  const engine = new SpatialAudioEngine();
  for (const [i, scene] of SCENE_RECIPE_IDS.entries()) {
    engine.applySceneRecipe(scene, { immediate: true });
    engine.setComposerMood(COMPOSER_MOOD_IDS[i % 4]);
    engine.setHarmoniaVoice(HARMONIA_VOICE_IDS[i % 3]);
    engine.setBinauralMode(BINAURAL_MODE_IDS[i % 5]);
    engine.setChannelState('vinyl', { level: 0.9852, x: -0.7216, y: 0.2583, muted: true });
    const state = engine.getState();
    const minutes = i ? 1439 : 0;
    const hash = encodeRecipe(state, minutes);
    const actual = decodeRecipe(hash);
    assert.equal(actual.minutes, minutes);
    assert.equal(actual.voice, state.harmoniaVoice);
    assert.equal(actual.mix.sceneId, scene);
    for (const key of ['composerMood', 'composerLevel', 'binauralMode', 'binauralLevel', 'reverbMix']) {
      assert.equal(actual.mix[key], state[key]);
    }
    for (const id of SOUND_CHANNEL_IDS) {
      const { x, y, level, muted } = state.channels[id];
      assert.deepEqual(actual.mix.channels[id], { x, y, level, muted });
    }
    assert.deepEqual(decodeRecipe('https://example.org/' + hash), actual);
  }
});

test('private state and output volume cannot affect a recipe', () => {
  const state = new SpatialAudioEngine().getState();
  const before = encodeRecipe(state, 350);
  assert.equal(encodeRecipe({ ...state, name: '私人收藏', journal: 'private', masterVolume: 0, timer: 24 }, 350), before);
  assert.equal(before.length, 79);
  assert.equal('masterVolume' in decodeRecipe(before).mix, false);
});

test('malformed and unsupported fragments are rejected before application', () => {
  const state = new SpatialAudioEngine().getState();
  const code = encodeRecipe(state, 123);
  for (const bad of [null, '', 'x'.repeat(1337), code.slice(0, -1), code + 'X', code.replace('1.', '2.'),
    code.replace('1.', '1.+'), '#mix=1.' + '_'.repeat(72), 'invalid' + code]) {
    assert.throws(() => decodeRecipe(bad));
  }
  for (const index of [0, 1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 53]) {
    const bytes = Buffer.from(code.slice(7), 'base64url');
    bytes[index] = 255;
    assert.throws(() => decodeRecipe('#mix=1.' + bytes.toString('base64url')));
  }
  assert.throws(() => encodeRecipe({ ...state, composerLevel: NaN }, 30));
  assert.throws(() => encodeRecipe(state, 1440));
});

test('editing a fader during a fade preserves the edit and finishes the other tracks', () => {
  const engine = new SpatialAudioEngine();
  engine.applySceneRecipe('alpine-hearth', { durationSec: 2 });
  engine.setChannelState('rain', { level: 0.375, x: -0.54, muted: true });
  engine.setComposerLevel(0.41);
  engine.setComposerMood('off');
  engine.setBinauralMode('delta');
  engine.stepCrossfade(performance.now() + 3000);
  const state = engine.getState();
  assert.equal(state.crossfading, false);
  assert.equal(state.channels.rain.level, 0.375);
  assert.equal(state.channels.rain.x, -0.54);
  assert.equal(state.channels.rain.muted, true);
  assert.ok(state.channels.hearth.level > 0.5);
  assert.equal(state.composerMood, 'off');
  assert.equal(state.composerLevel, 0.41);
  assert.equal(state.binauralMode, 'delta');
});

test('loading and editing a collection cannot mutate its stored mix', () => {
  const engine = new SpatialAudioEngine();
  const saved = engine.saveCustomMix('test');
  const initial = structuredClone(saved);
  engine.loadCustomMix(saved.id);
  engine.setChannelLevel('vinyl', 1);
  engine.stepCrossfade(performance.now() + 3000);
  assert.deepEqual(engine.listCustomMixes()[0], initial);
});

test('new listeners start at zero and legacy entries are separated from demo rows', () => {
  const now = new Date(2026, 11, 28, 10, 30);
  const fresh = focusStats(null, now);
  assert.deepEqual([fresh.todayMinutes, fresh.streakDays, fresh.completedSessions, fresh.history.length], [0, 0, 0, 0]);
  const prior = { todayMinutes: 70, streakDays: 3, history: [
    { id: 'sess-seed-1', minutes: 25 }, { id: 'sess-seed-2', minutes: 20 },
    { id: 'sess-' + now.getTime().toString(36), minutes: 25 }, { id: 'legacy', minutes: 50 }] };
  const migrated = focusStats(prior, now);
  assert.deepEqual([migrated.todayMinutes, migrated.streakDays, migrated.history.length], [25, 1, 2]);
  assert.equal(prior.history.length, 4);
});

test('calendar rollover, missed days and history trimming keep real daily totals', () => {
  const d = new Date(2026, 11, 31, 23, 55);
  const next = new Date(2027, 0, 1, 0, 5);
  assert.equal(dayKey(next), '2027-01-01');
  let stats = focusStats(null, d);
  for (let i = 0; i < 16; i++) stats = addSession(stats, { minutes: 5 }, d);
  assert.equal(stats.history.length, 12);
  assert.equal(focusStats(stats, d).todayMinutes, 80);
  assert.equal(stats.streakDays, 1);
  stats = focusStats(stats, next);
  assert.equal(stats.todayMinutes, 0);
  assert.equal(stats.completedSessions, 0);
  stats = addSession(stats, { minutes: 15 }, next);
  assert.equal(stats.streakDays, 2);
  stats = focusStats(stats, new Date(2027, 0, 2));
  stats = focusStats(stats, new Date(2027, 0, 3));
  assert.equal(stats.streakDays, 0);
  assert.equal(addSession(stats, { minutes: 45 }, new Date(2027, 0, 3)).streakDays, 1);
});

test('clustered radar labels keep their edges and sound sources clear', () => {
  for (const width of [244, 306, 324, 370]) {
    for (const edge of [18, 80, 140]) {
      const orbs = Array.from({ length: 6 }, (_, i) => ({
        px: width / 2 + i, py: edge, lx: width / 2 + i - 18, ly: edge - 28, lw: 36, lh: 19,
      }));
      placeRadarLabels(orbs, width, 158);
      for (const a of orbs) {
        assert.ok(a.lx >= 10 && a.ly >= 10 && a.lx + a.lw <= width - 10 && a.ly + a.lh <= 148);
        for (const b of orbs) {
          assert.ok(b.px < a.lx - 4 || b.px > a.lx + a.lw + 4 || b.py < a.ly - 4 || b.py > a.ly + a.lh + 4);
          if (a !== b) assert.ok(b.lx >= a.lx + a.lw || a.lx >= b.lx + b.lw ||
            b.ly >= a.ly + a.lh || a.ly >= b.ly + b.lh);
        }
      }
    }
  }
});
