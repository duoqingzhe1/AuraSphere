/**
 * AuraSphere · 灵境 2.0 — 8-String Zero-Wrong-Note Harmonia Spatial Touch & Keyboard Controller
 * Features:
 * - Full-time computer keyboard A..K zero-latency improvisation (including Zen Cinema mode)
 * - Apple pointerdown instant response + continuous horizontal Glissando Strum across 8 strings
 * - Live Markov scale & chord-tone crystal synchronization + 3 physical-modeling voice pills
 */

import { COMPOSER_MOOD_MAP } from '../audio/generative-composer.mjs';
import {
  HARMONIA_KEYCAPS,
  HARMONIA_KEYS,
  HARMONIA_VOICE_MAP,
  resolveHarmoniaStringIndex,
} from '../audio/harmonia-instrument.mjs';

export class HarmoniaPadController {
  constructor({
    audioEngine,
    onOpenChange = null,
    isSleepCompleted = null,
    onWakeFromSleep = null,
    showToast = null,
  } = {}) {
    this.audioEngine = audioEngine;
    this.onOpenChange = onOpenChange;
    this.isSleepCompleted = typeof isSleepCompleted === 'function' ? isSleepCompleted : () => false;
    this.onWakeFromSleep = typeof onWakeFromSleep === 'function' ? onWakeFromSleep : null;
    this.showToast = typeof showToast === 'function' ? showToast : () => {};

    this.isOpen = false;
    this.strumCount = 0;
    this._activePointers = new Map();
    this._stringTimers = new Map();
    this._badgeResetTimer = null;
    this._transientNoteName = '';

    this.podEl = document.getElementById('harmoniaPod');
    this.gridEl = document.getElementById('harmoniaStringsGrid');
    this.badgeEl = document.getElementById('harmoniaChordBadge');
    this.openBtn = document.getElementById('openHarmoniaBtn');
    this.closeBtn = document.getElementById('closeHarmoniaBtn');

    this._stringButtons = [];
    this._buildStringsDom();
    this._bindEvents();
    this.syncHarmony();
    this.syncVoiceButtons();
  }

  _buildStringsDom() {
    if (!this.gridEl) return;
    this.gridEl.innerHTML = '';
    this._stringButtons = [];

    for (let i = 0; i < HARMONIA_KEYS.length; i += 1) {
      const key = HARMONIA_KEYS[i];
      const cap = HARMONIA_KEYCAPS[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'harmonia-string';
      btn.dataset.harmoniaIndex = String(i);
      btn.dataset.harmoniaKey = key;
      btn.dataset.chordTone = 'false';
      btn.dataset.active = 'false';
      btn.setAttribute('aria-label', `灵境琴弦 ${cap}`);

      btn.innerHTML = `
        <kbd class="harmonia-keycap">${cap}</kbd>
        <span class="harmonia-filament-stage" aria-hidden="true">
          <span class="harmonia-filament"></span>
          <span class="harmonia-chord-gem"></span>
          <span class="harmonia-pluck-halo"></span>
        </span>
        <span class="harmonia-note tabular-nums">D4</span>
      `;

      this.gridEl.appendChild(btn);
      this._stringButtons.push(btn);
    }
  }

  _resolveStringIndexAtPoint(clientX, clientY) {
    if (!this.gridEl || this._stringButtons.length === 0) return -1;
    const gridRect = this.gridEl.getBoundingClientRect();
    if (gridRect.width <= 0 || gridRect.height <= 0) return -1;

    // Allow forgiving vertical margin while sweeping horizontally across strings
    if (clientY < gridRect.top - 24 || clientY > gridRect.bottom + 24) {
      return -1;
    }
    if (clientX < gridRect.left - 8 || clientX > gridRect.right + 8) {
      return -1;
    }

    // Exact button hit-test with half-gap padding so glissando never drops between columns
    for (let i = 0; i < this._stringButtons.length; i += 1) {
      const r = this._stringButtons[i].getBoundingClientRect();
      if (clientX >= r.left - 4 && clientX <= r.right + 4) {
        return i;
      }
    }

    const ratio = (clientX - gridRect.left) / Math.max(1, gridRect.width);
    const idx = Math.floor(ratio * HARMONIA_KEYS.length);
    return Math.max(0, Math.min(HARMONIA_KEYS.length - 1, idx));
  }

  _pluckByPointer(stringIndex, clientY, isGlissando = false) {
    if (!this.audioEngine || stringIndex < 0 || stringIndex >= HARMONIA_KEYS.length) return;
    const btn = this._stringButtons[stringIndex];
    let velocity = isGlissando ? 0.68 : 0.78;
    if (btn) {
      const r = btn.getBoundingClientRect();
      if (r.height > 8) {
        const relY = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
        velocity = isGlissando ? 0.62 + relY * 0.22 : 0.68 + relY * 0.26;
      }
    }
    if (isGlissando) {
      this.strumCount += 1;
    }
    this.audioEngine.triggerHarmoniaString(stringIndex, { velocity });
  }

  _bindEvents() {
    if (this.openBtn) {
      this.openBtn.addEventListener('click', () => {
        this.toggleOpen();
      });
    }

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => {
        this.setOpen(false);
      });
    }

    // 3 Voice Capsule Pills
    document.querySelectorAll('[data-harmonia-voice]').forEach((pill) => {
      pill.addEventListener('click', () => {
        const voiceId = pill.getAttribute('data-harmonia-voice');
        if (voiceId && HARMONIA_VOICE_MAP[voiceId]) {
          this.setVoice(voiceId, { announce: true });
        }
      });
    });

    // Zero-latency Apple pointerdown + Glissando horizontal sweep
    if (this.gridEl) {
      this.gridEl.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        const idx = this._resolveStringIndexAtPoint(e.clientX, e.clientY);
        if (idx < 0) return;
        e.preventDefault();
        try {
          this.gridEl.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic pointer events may not register active pointerId
        }
        this._activePointers.set(e.pointerId, idx);
        this._pluckByPointer(idx, e.clientY, false);
      });

      this.gridEl.addEventListener('pointermove', (e) => {
        const hasCapture = this._activePointers.has(e.pointerId);
        const mousePressed = e.pointerType === 'mouse' && (e.buttons & 1) === 1;
        if (!hasCapture && !mousePressed) return;

        const idx = this._resolveStringIndexAtPoint(e.clientX, e.clientY);
        if (idx < 0) return;

        const prevIdx = this._activePointers.get(e.pointerId);
        if (prevIdx !== idx) {
          this._activePointers.set(e.pointerId, idx);
          this._pluckByPointer(idx, e.clientY, prevIdx !== undefined);
        }
      });

      const releasePointer = (e) => {
        if (this._activePointers.has(e.pointerId)) {
          this._activePointers.delete(e.pointerId);
        }
        try {
          if (this.gridEl.hasPointerCapture(e.pointerId)) {
            this.gridEl.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Safe cleanup
        }
      };

      this.gridEl.addEventListener('pointerup', releasePointer);
      this.gridEl.addEventListener('pointercancel', releasePointer);
      this.gridEl.addEventListener('lostpointercapture', releasePointer);

      // Keyboard Enter / Space accessibility on focused string buttons
      this.gridEl.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const btn = e.target && e.target.closest ? e.target.closest('.harmonia-string') : null;
        if (!btn) return;
        e.preventDefault();
        const idx = Number(btn.dataset.harmoniaIndex);
        if (Number.isInteger(idx) && idx >= 0) {
          this.audioEngine.triggerHarmoniaString(idx, { velocity: 0.76 });
        }
      });
    }

    // Full-time A..K keyboard improvisation & P shortcut toggle
    window.addEventListener('keydown', (e) => {
      if (this.isSleepCompleted()) {
        if (this.onWakeFromSleep) {
          e.preventDefault();
          this.onWakeFromSleep();
        }
        return;
      }

      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]')) return;

      const target = e.target;
      if (target && typeof target.closest === 'function') {
        if (
          target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]') ||
          target.isContentEditable
        ) {
          return;
        }
      }

      const lower = String(e.key || '').toLowerCase();
      if (lower === 'p') {
        e.preventDefault();
        if (document.body.dataset.zen === 'true') document.getElementById('zenExitBtn').click();
        this.toggleOpen();
        return;
      }

      const strIdx = resolveHarmoniaStringIndex(e.key);
      if (strIdx >= 0 && this.audioEngine) {
        e.preventDefault();
        this.audioEngine.triggerHarmoniaString(strIdx, { velocity: 0.78 });
      }
    });
  }

  setOpen(flag, { fromMobileExclusion = false } = {}) {
    const next = Boolean(flag);
    const restore = this.podEl.contains(document.activeElement);
    this.isOpen = next;

    if (this.podEl) {
      this.podEl.setAttribute('data-open', String(next));
      this.podEl.setAttribute('aria-hidden', String(!next));
    }
    if (this.openBtn) {
      this.openBtn.setAttribute('aria-expanded', String(next));
    }
    document.body.dataset.harmoniaOpen = String(next);

    if (next) {
      this.syncHarmony();
      this.syncVoiceButtons();
    }

    if (!fromMobileExclusion && typeof this.onOpenChange === 'function') {
      this.onOpenChange(next);
    }
    if (next) document.getElementById('closeHarmoniaBtn').focus({ preventScroll: true });
    else if (restore && !fromMobileExclusion) this.openBtn.focus({ preventScroll: true });
    return this.isOpen;
  }

  toggleOpen() {
    return this.setOpen(!this.isOpen);
  }

  setVoice(voiceId, { announce = false } = {}) {
    if (!this.audioEngine || !HARMONIA_VOICE_MAP[voiceId]) return null;
    const active = this.audioEngine.setHarmoniaVoice(voiceId);
    this.syncVoiceButtons();
    if (announce) {
      const meta = HARMONIA_VOICE_MAP[active];
      if (meta) {
        this.showToast(`灵境琴垫 · ${meta.shortLabel}`);
      }
    }
    return active;
  }

  syncVoiceButtons() {
    if (!this.audioEngine) return;
    const activeVoice = this.audioEngine.harmoniaVoice || 'crystal-harp';
    document.querySelectorAll('[data-harmonia-voice]').forEach((btn) => {
      const match = btn.getAttribute('data-harmonia-voice') === activeVoice;
      btn.setAttribute('aria-pressed', String(match));
    });
  }

  syncHarmony() {
    if (!this.audioEngine) return;
    const st = this.audioEngine.getHarmoniaState();
    const moodMeta = COMPOSER_MOOD_MAP[st.effectiveMood] || COMPOSER_MOOD_MAP.zen;
    const baseText = `${moodMeta.shortLabel} · ${st.chordName}`;

    if (this.badgeEl) {
      this.badgeEl.textContent = this._transientNoteName
        ? `${baseText} · ${this._transientNoteName}`
        : baseText;
    }

    for (let i = 0; i < this._stringButtons.length; i += 1) {
      const btn = this._stringButtons[i];
      const spec = st.strings[i];
      if (!btn || !spec) continue;
      btn.dataset.chordTone = String(Boolean(spec.isChordTone));
      const noteEl = btn.querySelector('.harmonia-note');
      if (noteEl && noteEl.textContent !== spec.noteName) {
        noteEl.textContent = spec.noteName;
      }
      btn.setAttribute(
        'aria-label',
        `灵境琴弦 ${spec.keycap} · ${spec.noteName}${spec.isChordTone ? ' 和弦特征音' : ''}`
      );
    }
  }

  notifyNoteTriggered(noteEvt) {
    if (!noteEvt) return;
    this._transientNoteName = noteEvt.noteName || '';
    this.syncHarmony();

    if (this._badgeResetTimer) {
      clearTimeout(this._badgeResetTimer);
    }
    this._badgeResetTimer = setTimeout(() => {
      this._transientNoteName = '';
      this.syncHarmony();
    }, 1400);

    const idx = noteEvt.index;
    const btn = this._stringButtons[idx];
    if (!btn) return;

    // Re-trigger micro-vibration & luminous filament flash cleanly on rapid plucks
    btn.dataset.active = 'false';
    void btn.offsetWidth;
    btn.dataset.active = 'true';

    const prevTimer = this._stringTimers.get(idx);
    if (prevTimer) clearTimeout(prevTimer);
    const tid = setTimeout(() => {
      btn.dataset.active = 'false';
      this._stringTimers.delete(idx);
    }, 520);
    this._stringTimers.set(idx, tid);
  }
}
