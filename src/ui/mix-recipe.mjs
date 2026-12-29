// Stable v1 field order. Never serialize free text, local URLs, history or output volume.
const scenes = ['kyoto-rain', 'aurora-fjord', 'abyssal-glow', 'golden-coast', 'alpine-hearth', 'neotokyo-glass', 'garden-eaves', 'mountain-cat'];
const moods = ['zen', 'lofi', 'cosmos', 'off'];
const beats = ['off', 'alpha', 'beta', 'theta', 'delta'];
const voices = ['crystal-harp', 'felt-piano', 'warm-rhodes'];
const tracks = ['rain', 'tide', 'wind', 'hearth', 'vinyl', 'chime'];
const prefix = '#mix=1.';
const SIZE = 12 + tracks.length * 7;

function valid(test) {
  if (!test) throw new RangeError('配方格式或版本不匹配，请复制完整的链接或配方码。');
}

export function encodeRecipe(mix, minutes) {
  const bytes = new Uint8Array(SIZE);
  const data = new DataView(bytes.buffer);
  let pos = 0;
  function pick(keys, value) {
    const index = keys.indexOf(value);
    valid(index >= 0);
    bytes[pos++] = index;
  }
  function number(value, min = 0, max = 1, scale = 10000) {
    valid(Number.isFinite(value) && value >= min && value <= max);
    data.setUint16(pos, Math.round((value - min) * scale));
    pos += 2;
  }
  pick(scenes, mix.activeSceneId);
  pick(moods, mix.composerMood);
  pick(beats, mix.binauralMode);
  pick(voices, mix.harmoniaVoice);
  number(Math.floor(minutes), 0, 1439, 1);
  number(mix.composerLevel);
  number(mix.binauralLevel);
  number(mix.reverbMix);
  for (const id of tracks) {
    const track = mix.channels[id];
    number(track.level);
    number(track.x, -1);
    number(track.y);
    bytes[pos++] = Number(Boolean(track.muted));
  }
  return prefix + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_');
}

export function decodeRecipe(input) {
  valid(typeof input === 'string' && input.length <= 1024);
  const text = input.trim();
  const hash = /^https?:\/\//i.test(text) ? new URL(text).hash : text;
  valid(hash.startsWith(prefix));
  const code = hash.slice(prefix.length);
  valid(code.length === SIZE * 4 / 3 && /^[A-Za-z0-9_-]+$/.test(code));
  const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  const data = new DataView(bytes.buffer);
  let pos = 0;
  function pick(keys) {
    const index = bytes[pos++];
    valid(index < keys.length);
    return keys[index];
  }
  function number(min = 0, max = 1, scale = 10000) {
    const raw = data.getUint16(pos);
    valid(raw <= (max - min) * scale);
    pos += 2;
    return (raw + min * scale) / scale;
  }
  const sceneId = pick(scenes);
  const composerMood = pick(moods);
  const binauralMode = pick(beats);
  const voice = pick(voices);
  const minutes = number(0, 1439, 1);
  const composerLevel = number();
  const binauralLevel = number();
  const reverbMix = number();
  const channels = {};
  for (const id of tracks) {
    channels[id] = { level: number(), x: number(-1), y: number(), muted: pick([false, true]) };
  }
  return { minutes, voice, mix: { sceneId, composerMood, binauralMode, composerLevel, binauralLevel, reverbMix, channels } };
}
