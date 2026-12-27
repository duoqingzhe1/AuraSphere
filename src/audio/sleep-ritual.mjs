// AuraSphere 2.0 · Exponential Sleep Fade-Out Ritual Controller
// Dual-channel (audio gain + visual world brightness) smooth monotonic sleep decay.

import { clamp } from './dsp-channels.mjs';

export const SLEEP_PRESETS = Object.freeze([
  Object.freeze({
    id: 'off',
    minutes: 0,
    totalSec: 0,
    label: '关闭',
    shortLabel: '关',
  }),
  Object.freeze({
    id: '15',
    minutes: 15,
    totalSec: 15 * 60,
    label: '15 分钟',
    shortLabel: '15m',
  }),
  Object.freeze({
    id: '30',
    minutes: 30,
    totalSec: 30 * 60,
    label: '30 分钟',
    shortLabel: '30m',
  }),
  Object.freeze({
    id: '60',
    minutes: 60,
    totalSec: 60 * 60,
    label: '60 分钟',
    shortLabel: '60m',
  }),
]);

export const SLEEP_PRESET_IDS = Object.freeze(SLEEP_PRESETS.map((p) => p.id));
export const SLEEP_PRESET_MAP = Object.freeze(
  Object.fromEntries(SLEEP_PRESETS.map((p) => [p.id, p]))
);

export function formatSleepCountdown(remainingSec) {
  const safeSec = Number.isFinite(remainingSec) ? Math.max(0, Math.ceil(remainingSec)) : 0;
  const mm = Math.floor(safeSec / 60);
  const ss = safeSec % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/**
 * Computes the dual-channel exponential fade-out envelope at (elapsedSec, totalSec).
 * Guarantees exact boundary endpoints (1 -> 0) and strict monotonic smoothness in between.
 */
export function computeSleepFadeEnvelope(elapsedSec, totalSec) {
  if (!Number.isFinite(totalSec) || totalSec <= 0) {
    return {
      active: false,
      progress01: 0,
      audioMultiplier: 1,
      brightnessMultiplier: 1,
      completed: false,
    };
  }

  if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) {
    return {
      active: true,
      progress01: 0,
      audioMultiplier: 1,
      brightnessMultiplier: 1,
      completed: false,
    };
  }

  if (elapsedSec >= totalSec) {
    return {
      active: false,
      progress01: 1,
      audioMultiplier: 0,
      brightnessMultiplier: 0,
      completed: true,
    };
  }

  const p = clamp(elapsedSec / totalSec, 0, 1);
  const audioMultiplier = Math.pow(1 - p, 2.2) * Math.exp(-2.0 * p * p);
  const brightnessMultiplier = Math.pow(1 - p, 1.65) * Math.exp(-1.4 * p * p);

  return {
    active: true,
    progress01: p,
    audioMultiplier,
    brightnessMultiplier,
    completed: false,
  };
}

export class SleepRitualController {
  constructor({ onUpdate = null, onComplete = null, onWake = null } = {}) {
    this.onUpdate = onUpdate;
    this.onComplete = onComplete;
    this.onWake = onWake;

    this._presetId = 'off';
    this._minutes = 0;
    this._totalSec = 0;
    this._elapsedSec = 0;
    this._active = false;
    this._completed = false;
    this._subscribers = new Set();
  }

  subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    this._subscribers.add(listener);
    return () => {
      this._subscribers.delete(listener);
    };
  }

  _emitUpdate(state) {
    if (typeof this.onUpdate === 'function') {
      this.onUpdate(state);
    }
    for (const fn of this._subscribers) {
      try {
        fn(state);
      } catch {}
    }
  }

  start(minutes) {
    if (minutes === 'off' || minutes === null || minutes === undefined) {
      return this.cancel();
    }
    const parsed = Number(minutes);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return this.cancel();
    }

    const clampedMin = clamp(parsed, 0.05, 240);
    const key = String(clampedMin);
    this._presetId = SLEEP_PRESET_MAP[key] ? key : 'custom';
    this._minutes = clampedMin;
    this._totalSec = clampedMin * 60;
    this._elapsedSec = 0;
    this._active = true;
    this._completed = false;

    const state = this.getState();
    this._emitUpdate(state);
    return state;
  }

  cancel() {
    this._presetId = 'off';
    this._minutes = 0;
    this._totalSec = 0;
    this._elapsedSec = 0;
    this._active = false;
    this._completed = false;

    const state = this.getState();
    this._emitUpdate(state);
    return state;
  }

  wake() {
    const state = this.cancel();
    if (typeof this.onWake === 'function') {
      this.onWake(state);
    }
    return state;
  }

  step(dtSec) {
    if (!this._active || this._totalSec <= 0) {
      return this.getState();
    }

    if (Number.isFinite(dtSec) && dtSec > 0) {
      this._elapsedSec = Math.min(this._totalSec, this._elapsedSec + dtSec);
    }

    const env = computeSleepFadeEnvelope(this._elapsedSec, this._totalSec);
    const justCompleted = env.completed && !this._completed;
    if (env.completed) {
      this._completed = true;
      this._active = false;
    }

    const state = this.getState();
    this._emitUpdate(state);
    if (justCompleted && typeof this.onComplete === 'function') {
      this.onComplete(state);
    }
    return state;
  }

  advanceForTest(sec) {
    const delta = Number(sec);
    if (!Number.isFinite(delta) || delta <= 0) {
      return this.getState();
    }
    return this.step(delta);
  }

  getState() {
    if (this._totalSec <= 0) {
      return {
        presetId: 'off',
        minutes: 0,
        totalSec: 0,
        elapsedSec: 0,
        remainingSec: 0,
        progress01: 0,
        display: '00:00',
        active: false,
        completed: false,
        audioMultiplier: 1,
        brightnessMultiplier: 1,
      };
    }

    const env = computeSleepFadeEnvelope(this._elapsedSec, this._totalSec);
    const remainingSec = Math.max(0, this._totalSec - this._elapsedSec);

    return {
      presetId: this._presetId,
      minutes: this._minutes,
      totalSec: this._totalSec,
      elapsedSec: this._elapsedSec,
      remainingSec,
      progress01: env.progress01,
      display: formatSleepCountdown(remainingSec),
      active: env.active,
      completed: env.completed,
      audioMultiplier: env.audioMultiplier,
      brightnessMultiplier: env.brightnessMultiplier,
    };
  }
}
