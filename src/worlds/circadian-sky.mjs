/**
 * AuraSphere · 灵境 2.0 — 24-Hour Circadian Sky Color-Temperature Solver
 * Periodic C1 cubic Hermite atmospheric solver across Midnight, Dawn, Noon, Golden Hour & Dusk
 */

export const MINUTES_PER_DAY = 1440;

const PRESET_ENTRIES = [
  Object.freeze({
    id: 'dawn',
    minutes: 360,
    minutesOfDay: 360,
    timeText: '06:00',
    label: '晨曦',
    shortLabel: '晨曦',
    greetingPrefix: '晨曦微露'
  }),
  Object.freeze({
    id: 'noon',
    minutes: 750,
    minutesOfDay: 750,
    timeText: '12:30',
    label: '正午',
    shortLabel: '正午',
    greetingPrefix: '正午澄明'
  }),
  Object.freeze({
    id: 'golden',
    minutes: 1065,
    minutesOfDay: 1065,
    timeText: '17:45',
    label: '暮金',
    shortLabel: '暮金',
    greetingPrefix: '暮金温柔'
  }),
  Object.freeze({
    id: 'midnight',
    minutes: 0,
    minutesOfDay: 0,
    timeText: '00:00',
    label: '子夜',
    shortLabel: '子夜',
    greetingPrefix: '子夜星河'
  })
];

for (const item of PRESET_ENTRIES) {
  Object.defineProperty(PRESET_ENTRIES, item.id, {
    value: item,
    enumerable: false,
    configurable: false,
    writable: false
  });
}

export const CIRCADIAN_PRESETS = Object.freeze(PRESET_ENTRIES);
export const CIRCADIAN_PRESET_IDS = Object.freeze(PRESET_ENTRIES.map((p) => p.id));
export const CIRCADIAN_PRESET_MAP = Object.freeze(
  Object.fromEntries(PRESET_ENTRIES.map((p) => [p.id, p]))
);

export const CIRCADIAN_TRACK_GRADIENT_CSS =
  'linear-gradient(90deg, #0b1328 0%, #162342 17%, #e5987c 25%, #79bee8 40%, #9fd8f7 52%, #f09a4e 74%, #3c335c 84%, #0b1328 100%)';

const KNOT_TIMES = Object.freeze([0, 240, 360, 540, 750, 945, 1065, 1185, 1290]);

const KNOT_CHANNELS = Object.freeze({
  daylight: Object.freeze([0.00, 0.05, 0.38, 0.80, 1.00, 0.80, 0.42, 0.14, 0.04]),
  nightFactor: Object.freeze([1.00, 0.94, 0.52, 0.16, 0.00, 0.16, 0.48, 0.82, 0.95]),
  solarWarmth: Object.freeze([-0.72, -0.45, 0.58, 0.24, 0.00, 0.45, 0.96, 0.16, -0.44]),
  tintR: Object.freeze([0.80, 0.85, 1.12, 1.05, 1.00, 1.10, 1.24, 0.94, 0.84]),
  tintG: Object.freeze([0.88, 0.90, 0.95, 1.00, 1.03, 0.99, 0.92, 0.89, 0.88]),
  tintB: Object.freeze([1.15, 1.12, 1.02, 1.04, 1.06, 0.92, 0.74, 1.06, 1.13])
});

function clampRange(v, min, max) {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

function cleanZero(v) {
  return Math.abs(v) < 1e-12 ? 0 : v;
}

function buildPeriodicHermiteTable(times, values, period = MINUTES_PER_DAY) {
  const n = times.length;
  const dt = new Float64Array(n);
  const secant = new Float64Array(n);

  for (let i = 0; i < n; i += 1) {
    const next = (i + 1) % n;
    const span = next === 0 ? period - times[i] + times[0] : times[next] - times[i];
    dt[i] = span;
    secant[i] = (values[next] - values[i]) / span;
  }

  const tangents = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    const prev = (i - 1 + n) % n;
    const dPrev = secant[prev];
    const dNext = secant[i];
    if (dPrev * dNext <= 0) {
      tangents[i] = 0;
    } else {
      const w1 = 2 * dt[i] + dt[prev];
      const w2 = dt[i] + 2 * dt[prev];
      let m = (w1 + w2) / (w1 / dPrev + w2 / dNext);
      const bound = 3 * Math.min(Math.abs(dPrev), Math.abs(dNext));
      if (Math.abs(m) > bound) {
        m = Math.sign(m) * bound;
      }
      tangents[i] = m;
    }
  }

  return Object.freeze({ times, values, dt, tangents, period, count: n });
}

const HERMITE_TABLES = Object.freeze({
  daylight: buildPeriodicHermiteTable(KNOT_TIMES, KNOT_CHANNELS.daylight),
  nightFactor: buildPeriodicHermiteTable(KNOT_TIMES, KNOT_CHANNELS.nightFactor),
  solarWarmth: buildPeriodicHermiteTable(KNOT_TIMES, KNOT_CHANNELS.solarWarmth),
  tintR: buildPeriodicHermiteTable(KNOT_TIMES, KNOT_CHANNELS.tintR),
  tintG: buildPeriodicHermiteTable(KNOT_TIMES, KNOT_CHANNELS.tintG),
  tintB: buildPeriodicHermiteTable(KNOT_TIMES, KNOT_CHANNELS.tintB)
});

function evalPeriodicHermite(table, normMinutes) {
  const { times, values, dt, tangents, count } = table;
  let seg = count - 1;
  for (let i = 0; i < count - 1; i += 1) {
    if (normMinutes >= times[i] && normMinutes < times[i + 1]) {
      seg = i;
      break;
    }
  }
  const next = (seg + 1) % count;
  const h = dt[seg];
  const u = clampRange((normMinutes - times[seg]) / h, 0, 1);
  const u2 = u * u;
  const u3 = u2 * u;

  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return cleanZero(
    h00 * values[seg] +
    h10 * h * tangents[seg] +
    h01 * values[next] +
    h11 * h * tangents[next]
  );
}

export function normalizeMinutesOfDay(minutesOfDay = 1290) {
  const raw = Number.isFinite(Number(minutesOfDay)) ? Number(minutesOfDay) : 1290;
  const wrapped = ((raw % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return cleanZero(wrapped);
}

export function formatMinutesAsClock(minutesOfDay = 1290) {
  const norm = normalizeMinutesOfDay(minutesOfDay);
  const totalWhole = Math.floor(norm + 1e-9) % MINUTES_PER_DAY;
  const hh = Math.floor(totalWhole / 60);
  const mm = totalWhole % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getLocalMinutesOfDay(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  return d.getHours() * 60 + d.getMinutes();
}

export function getCircadianPreset(presetId) {
  return CIRCADIAN_PRESET_MAP[String(presetId || '').toLowerCase()] || null;
}

function resolveCircadianPhaseMeta(normMinutes) {
  if (normMinutes >= 300 && normMinutes < 570) {
    return { phaseId: 'dawn', phaseLabel: '晨曦', greetingPrefix: '晨曦微露' };
  }
  if (normMinutes >= 570 && normMinutes < 990) {
    return { phaseId: 'noon', phaseLabel: '正午', greetingPrefix: '正午澄明' };
  }
  if (normMinutes >= 990 && normMinutes < 1155) {
    return { phaseId: 'golden', phaseLabel: '暮金', greetingPrefix: '暮金温柔' };
  }
  if (normMinutes >= 1155 && normMinutes < 1350) {
    return { phaseId: 'dusk', phaseLabel: '夜色', greetingPrefix: '夜色静谧' };
  }
  return { phaseId: 'midnight', phaseLabel: '子夜', greetingPrefix: '子夜星河' };
}

/**
 * Pure 24-hour circadian sky profile solver with exact [0, 1440] periodic closure and C1 smoothness.
 */
export function computeCircadianProfile(minutesOfDay = 1290) {
  const normMinutes = normalizeMinutesOfDay(minutesOfDay);
  const timeText = formatMinutesAsClock(normMinutes);
  const { phaseId, phaseLabel, greetingPrefix } = resolveCircadianPhaseMeta(normMinutes);

  const daylight = clampRange(evalPeriodicHermite(HERMITE_TABLES.daylight, normMinutes), 0, 1);
  const nightFactor = clampRange(evalPeriodicHermite(HERMITE_TABLES.nightFactor, normMinutes), 0, 1);
  const solarWarmth = clampRange(evalPeriodicHermite(HERMITE_TABLES.solarWarmth, normMinutes), -1, 1);

  const r = clampRange(evalPeriodicHermite(HERMITE_TABLES.tintR, normMinutes), 0.5, 1.5);
  const g = clampRange(evalPeriodicHermite(HERMITE_TABLES.tintG, normMinutes), 0.5, 1.5);
  const b = clampRange(evalPeriodicHermite(HERMITE_TABLES.tintB, normMinutes), 0.5, 1.5);

  return {
    minutesOfDay: normMinutes,
    timeText,
    phaseId,
    phaseLabel,
    greetingPrefix,
    daylight,
    nightFactor,
    solarWarmth,
    skyTint: [r, g, b],
    trackGradientCss: CIRCADIAN_TRACK_GRADIENT_CSS
  };
}

function findMatchingPresetId(normMinutes) {
  for (let i = 0; i < PRESET_ENTRIES.length; i += 1) {
    const p = PRESET_ENTRIES[i];
    const diff = Math.abs(normMinutes - p.minutes);
    const wrappedDiff = Math.min(diff, MINUTES_PER_DAY - diff);
    if (wrappedDiff < 0.5) return p.id;
  }
  return null;
}

/**
 * Stateful Circadian Sky Controller supporting 'auto' (local clock sync) and 'manual' scrubbing.
 */
export class CircadianSkyController {
  constructor(options = {}) {
    this._nowProvider = typeof options.nowProvider === 'function' ? options.nowProvider : () => new Date();
    this._onChange = typeof options.onChange === 'function' ? options.onChange : null;

    const wantsAuto = options.mode === 'auto' || options.autoMode === true;
    this.mode = wantsAuto ? 'auto' : 'manual';

    const initialMinutes = wantsAuto
      ? getLocalMinutesOfDay(this._nowProvider())
      : normalizeMinutesOfDay(options.minutesOfDay ?? options.minutes ?? 1290);

    this.minutesOfDay = normalizeMinutesOfDay(initialMinutes);
    this.activePresetId = this.mode === 'manual' ? findMatchingPresetId(this.minutesOfDay) : null;
  }

  _emitChange() {
    const state = this.getState();
    if (this._onChange) {
      this._onChange(state);
    }
    return state;
  }

  setMinutes(mins) {
    this.mode = 'manual';
    this.minutesOfDay = normalizeMinutesOfDay(mins);
    this.activePresetId = findMatchingPresetId(this.minutesOfDay);
    return this._emitChange();
  }

  setAutoMode(enabled) {
    const nextAuto = Boolean(enabled);
    this.mode = nextAuto ? 'auto' : 'manual';
    if (nextAuto) {
      this.minutesOfDay = normalizeMinutesOfDay(getLocalMinutesOfDay(this._nowProvider()));
      this.activePresetId = null;
    } else {
      this.activePresetId = findMatchingPresetId(this.minutesOfDay);
    }
    return this._emitChange();
  }

  selectPreset(presetId) {
    const preset = getCircadianPreset(presetId);
    if (!preset) return this.getState();
    this.mode = 'manual';
    this.minutesOfDay = preset.minutes;
    this.activePresetId = preset.id;
    return this._emitChange();
  }

  syncClock(explicitDate) {
    if (this.mode !== 'auto') return this.getState();
    const d = explicitDate instanceof Date ? explicitDate : this._nowProvider();
    const nextMin = normalizeMinutesOfDay(getLocalMinutesOfDay(d));
    if (nextMin !== this.minutesOfDay) {
      this.minutesOfDay = nextMin;
      return this._emitChange();
    }
    return this.getState();
  }

  getProfile() {
    return computeCircadianProfile(this.minutesOfDay);
  }

  getState() {
    const profile = computeCircadianProfile(this.minutesOfDay);
    return {
      mode: this.mode,
      autoMode: this.mode === 'auto',
      presetId: this.activePresetId,
      ...profile,
      profile
    };
  }
}
