/**
 * AuraSphere · 灵境 2.0 — Exclusive Floating Ritual Drawers & Sonic Postcard 2.0 Studio
 * Manages:
 * 1. Mutually exclusive single-drawer choreography (#mixerDrawer, #breathDrawer, #journalDrawer, #statsDrawer)
 * 2. 6-channel spatial faders, Generative Piano mood & Binaural Flow Wave controls
 * 3. 8-Petal Iridescent Mindfulness Breathing + 15/30/60m Exponential Sleep Fade-Out Ritual card
 * 4. Offline Thought Capsules persistence + 1600×1000 2× Retina Sonic Postcard 2.0 (with Circadian & Stardust)
 * 5. Apple Fitness-style Daily Focus Rings, session logs & saved custom sound mixes
 */

import { SOUND_CHANNELS, clamp } from '../audio/dsp-channels.mjs';
import { BINAURAL_MODE_MAP, COMPOSER_MOOD_MAP } from '../audio/generative-composer.mjs';
import { BREATH_PATTERN_MAP, BreathingPetalRenderer } from '../worlds/breathing-geometry.mjs';
import { composeSonicPostcard, downloadSonicPostcard } from '../worlds/postcard-renderer.mjs';
import { getWorldScene } from '../worlds/webgl-scenes.mjs';

const CAPSULES_STORAGE_KEY = 'aurasphere.thoughtCapsules.v1';
const STATS_STORAGE_KEY = 'aurasphere.flowStats.v1';

const DRAWER_ID_ALIASES = Object.freeze({
  mixer: 'mixerDrawer',
  mixerDrawer: 'mixerDrawer',
  breath: 'breathDrawer',
  breathDrawer: 'breathDrawer',
  journal: 'journalDrawer',
  journalDrawer: 'journalDrawer',
  stats: 'statsDrawer',
  statsDrawer: 'statsDrawer',
});

const ALL_DRAWER_IDS = Object.freeze(['mixerDrawer', 'breathDrawer', 'journalDrawer', 'statsDrawer']);

const CHANNEL_SVG_PATHS = Object.freeze({
  rain: '<path d="M8 19l1.4-2.8M12 20l1.4-2.8M16 19l1.4-2.8"/><path d="M7 14.5a4.4 4.4 0 0 1 .9-8.7A5.6 5.6 0 0 1 18.8 7.8a3.7 3.7 0 0 1-.8 7.3H7z"/>',
  tide: '<path d="M3 10c2.5-2 4.5 2 7 0s4.5 2 7 0 3-1 4-1"/><path d="M3 15c2.5-2 4.5 2 7 0s4.5 2 7 0 3-1 4-1"/>',
  wind: '<path d="M4 9h11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 13h14.5a2.5 2.5 0 1 1-2.5 2.5"/><path d="M5 17h7"/>',
  hearth: '<path d="M12 3c2.4 3.4 4.8 5.8 4.8 9.2a4.8 4.8 0 0 1-9.6 0c0-2.5 1.4-4.6 2.8-6.2 0 1.9 1.1 2.6 2 1.8V3z"/>',
  vinyl: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.4"/><path d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5"/>',
  chime: '<path d="M6 5h12M9 5v10M12 5v13M15 5v9"/><circle cx="12" cy="19.5" r="1.4"/>',
});

function safeReadStorage(key, fallbackFactory) {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed !== null && parsed !== undefined) return parsed;
      }
    }
  } catch {
    // Fallback cleanly in strict file:// sandboxes
  }
  return fallbackFactory();
}

function safeWriteStorage(key, data) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {
    // Ignore quota/sandbox barriers
  }
}

function formatShortClock(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
}

function createInitialCapsules() {
  return [
    {
      id: 'welcome-capsule-1',
      mood: '澄明',
      worldId: 'kyoto-rain',
      worldTitle: '京都夜雨',
      text: '雨声把喧嚣隔在庭院之外，呼吸慢下来的时候，灵感自己会浮出水面。',
      pinned: true,
      timestamp: formatShortClock(new Date()),
    },
  ];
}

function createInitialStats() {
  return [
    { id: 'sess-seed-1', worldTitle: '京都夜雨', minutes: 25, label: '深度心流', time: '今日 20:15' },
    { id: 'sess-seed-2', worldTitle: '落日胶片', minutes: 20, label: '晚间阅读', time: '今日 17:40' },
  ];
}

function createInitialStatsObject() {
  return {
    todayMinutes: 45,
    goalMinutes: 90,
    streakDays: 3,
    completedSessions: 2,
    history: createInitialStats(),
  };
}

export class RitualDrawersController {
  constructor({
    audioEngine,
    spatialRadar,
    getWorldId,
    getTheme,
    getWorldCanvas,
    getStardustCanvas,
    getCircadianState,
    flushWorldFrame,
    flushStardustFrame,
    onDrawerOpenChange,
    onSelectSleepPreset,
    showToast,
  } = {}) {
    this.audioEngine = audioEngine;
    this.spatialRadar = spatialRadar;
    this.getWorldId = typeof getWorldId === 'function' ? getWorldId : () => 'kyoto-rain';
    this.getTheme = typeof getTheme === 'function' ? getTheme : () => 'obsidian';
    this.getWorldCanvas = typeof getWorldCanvas === 'function' ? getWorldCanvas : () => null;
    this.getStardustCanvas = typeof getStardustCanvas === 'function' ? getStardustCanvas : () => null;
    this.getCircadianState = typeof getCircadianState === 'function' ? getCircadianState : () => null;
    this.flushWorldFrame = typeof flushWorldFrame === 'function' ? flushWorldFrame : () => {};
    this.flushStardustFrame = typeof flushStardustFrame === 'function' ? flushStardustFrame : () => {};
    this.onDrawerOpenChange = typeof onDrawerOpenChange === 'function' ? onDrawerOpenChange : null;
    this.onSelectSleepPreset = typeof onSelectSleepPreset === 'function' ? onSelectSleepPreset : null;
    this.showToast = typeof showToast === 'function' ? showToast : () => {};

    this.activeDrawerId = null;
    this.selectedCapsuleMood = '澄明';
    this.breathBowlCue = true;
    this.latestPostcard = null;
    this._lastModalTrigger = null;

    this.capsules = safeReadStorage(CAPSULES_STORAGE_KEY, createInitialCapsules);
    if (!Array.isArray(this.capsules) || this.capsules.length === 0) {
      this.capsules = createInitialCapsules();
      safeWriteStorage(CAPSULES_STORAGE_KEY, this.capsules);
    }

    this.stats = safeReadStorage(STATS_STORAGE_KEY, createInitialStatsObject);
    if (!this.stats || typeof this.stats !== 'object' || !Array.isArray(this.stats.history)) {
      this.stats = createInitialStatsObject();
      safeWriteStorage(STATS_STORAGE_KEY, this.stats);
    }

    this._seedStarterCustomMixIfEmpty();
    this._initBreathingEngine();
    this._buildChannelFaders();
    this._bindEvents();
    this.syncAudioControls();
    this.renderCapsules();
    this.renderStatsAndSavedMixes();
  }

  _seedStarterCustomMixIfEmpty() {
    if (!this.audioEngine || typeof this.audioEngine.listCustomMixes !== 'function') return;
    if (this.audioEngine.listCustomMixes().length === 0) {
      const prevVol = typeof this.audioEngine.getMasterVolume === 'function' ? this.audioEngine.getMasterVolume() : 0.78;
      const prevWorld = this.getWorldId();
      try {
        this.audioEngine.importMixJSON(JSON.stringify({
          id: 'mix-curated-cabin',
          name: '雪夜木屋静读',
          sceneId: 'alpine-hearth',
          composerMood: 'zen',
          composerLevel: 0.58,
          binauralMode: 'alpha',
          binauralLevel: 0.14,
          reverbMix: 0.38,
          channels: {
            rain: { level: 0.0, x: -0.35, y: 0.50, muted: false, solo: false },
            tide: { level: 0.0, x: 0.30, y: 0.60, muted: false, solo: false },
            wind: { level: 0.36, x: 0.52, y: 0.62, muted: false, solo: false },
            hearth: { level: 0.76, x: -0.14, y: 0.20, muted: false, solo: false },
            vinyl: { level: 0.28, x: 0.20, y: 0.18, muted: false, solo: false },
            chime: { level: 0.16, x: -0.44, y: 0.54, muted: false, solo: false },
          },
        }), { saveToLibrary: true, immediate: true });
        this.audioEngine.applySceneRecipe(prevWorld, { immediate: true });
        this.audioEngine.setMasterVolume(prevVol);
        if (this.spatialRadar) {
          this.spatialRadar.syncFromAudioState(this.audioEngine.getChannelStates(), true);
        }
      } catch {
        // Ignore if import signature differs
      }
    }
  }

  _initBreathingEngine() {
    const breathCanvas = document.getElementById('breathCanvas');
    this.breathingRenderer = new BreathingPetalRenderer(breathCanvas, {
      patternId: 'relax-478',
      theme: this.getTheme(),
      onUpdate: (st) => {
        const phaseEl = document.getElementById('breathPhaseTitle');
        const secEl = document.getElementById('breathCountdown');
        const cycEl = document.getElementById('breathCycleBadge');
        if (phaseEl) phaseEl.textContent = st.phaseLabel;
        if (secEl) secEl.textContent = `${st.secondsLeft.toFixed(1)}s`;
        if (cycEl) cycEl.textContent = `第 ${st.cycleCount + 1} 轮`;
      },
      onPhaseChange: () => {
        if (this.breathBowlCue && this.activeDrawerId === 'breathDrawer' && this.audioEngine && this.audioEngine.isPlaying) {
          this.audioEngine.playCompletionBowl({ baseFreq: 396, gain: 0.16, durationSec: 2.8 });
        }
      },
    });
  }

  _buildChannelFaders() {
    const host = document.getElementById('channelFadersList');
    if (!host) return;
    host.innerHTML = '';

    for (const ch of SOUND_CHANNELS) {
      const tile = document.createElement('div');
      tile.className = 'fader-tile';
      tile.dataset.channelTile = ch.id;
      tile.dataset.active = ch.defaultLevel > 0.02 ? 'true' : 'false';

      const svgPath = CHANNEL_SVG_PATHS[ch.id] || CHANNEL_SVG_PATHS.rain;
      tile.innerHTML = `
        <div class="fader-top">
          <button type="button" class="fader-name-btn" data-mute-channel="${ch.id}" aria-label="静音或开启 ${ch.nameZh}">
            <svg class="svg-icon svg-icon-sm" viewBox="0 0 24 24" aria-hidden="true">${svgPath}</svg>
            <span>${ch.shortLabel}</span>
          </button>
          <output class="fader-val tabular-nums" id="faderVal-${ch.id}">${Math.round(ch.defaultLevel * 100)}%</output>
        </div>
        <input type="range" class="fader-slider" id="faderSlider-${ch.id}" data-fader-channel="${ch.id}"
               min="0" max="100" value="${Math.round(ch.defaultLevel * 100)}" aria-label="${ch.nameZh}音量">
      `;
      host.appendChild(tile);
    }
  }

  _bindEvents() {
    // Dock drawer buttons
    document.querySelectorAll('[data-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-drawer');
        if (this.activeDrawerId === targetId) {
          this.openDrawer(null);
        } else {
          this.openDrawer(targetId);
        }
      });
    });

    // Close drawer buttons & mobile scrim
    document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
      btn.addEventListener('click', () => this.openDrawer(null));
    });
    const scrim = document.getElementById('drawerScrim');
    if (scrim) {
      scrim.addEventListener('click', () => this.openDrawer(null));
    }

    // Channel fader sliders & mute buttons
    const fadersHost = document.getElementById('channelFadersList');
    if (fadersHost) {
      fadersHost.addEventListener('input', (e) => {
        const slider = e.target.closest('[data-fader-channel]');
        if (!slider) return;
        const chId = slider.getAttribute('data-fader-channel');
        const level = clamp(Number(slider.value) / 100, 0, 1);
        this.audioEngine.setChannelState(chId, { level, muted: false });
        this.syncAudioControls();
      });

      fadersHost.addEventListener('click', (e) => {
        const muteBtn = e.target.closest('[data-mute-channel]');
        if (!muteBtn) return;
        const chId = muteBtn.getAttribute('data-mute-channel');
        this.audioEngine.toggleChannelMute(chId);
        this.syncAudioControls();
      });
    }

    // Piano Mood group & level slider
    document.querySelectorAll('[data-piano-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const moodId = btn.getAttribute('data-piano-mood');
        this.audioEngine.setComposerMood(moodId);
        this.syncAudioControls();
      });
    });

    const pianoSlider = document.getElementById('pianoLevelSlider');
    if (pianoSlider) {
      pianoSlider.addEventListener('input', () => {
        this.audioEngine.setComposerLevel(clamp(Number(pianoSlider.value) / 100, 0, 1));
        this.syncAudioControls();
      });
    }

    // Binaural Flow Wave group
    document.querySelectorAll('[data-binaural]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modeId = btn.getAttribute('data-binaural');
        this.audioEngine.setBinauralMode(modeId);
        this.syncAudioControls();
      });
    });

    // Save Custom Mix
    const saveMixBtn = document.getElementById('saveMixBtn');
    const mixNameInput = document.getElementById('customMixNameInput');
    if (saveMixBtn) {
      saveMixBtn.addEventListener('click', () => {
        const rawName = mixNameInput ? mixNameInput.value.trim() : '';
        const scene = getWorldScene(this.getWorldId());
        const finalName = rawName || `${scene.shortTitle} · 私藏星图`;
        this.audioEngine.saveCustomMix(finalName);
        if (mixNameInput) mixNameInput.value = '';
        this.renderStatsAndSavedMixes();
        this.showToast(`已收藏混音星图「${finalName}」`);
      });
    }

    // Breathing rhythm controls
    document.querySelectorAll('[data-breath-pattern]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const patId = btn.getAttribute('data-breath-pattern');
        this.setBreathPattern(patId);
      });
    });

    // Sleep Fade-Out Ritual preset buttons inside #breathDrawer
    document.querySelectorAll('[data-sleep-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const presetVal = btn.getAttribute('data-sleep-preset') || 'off';
        if (this.onSelectSleepPreset) {
          this.onSelectSleepPreset(presetVal, { announce: true });
        }
      });
    });

    const breathToggleBtn = document.getElementById('breathToggleBtn');
    if (breathToggleBtn) {
      breathToggleBtn.addEventListener('click', () => {
        if (this.breathingRenderer.isRunning) {
          this.breathingRenderer.pause();
        } else {
          this.breathingRenderer.start();
        }
        this._syncBreathButtons();
      });
    }

    const breathBowlBtn = document.getElementById('breathBowlCueBtn');
    if (breathBowlBtn) {
      breathBowlBtn.addEventListener('click', () => {
        this.breathBowlCue = !this.breathBowlCue;
        breathBowlBtn.setAttribute('aria-pressed', String(this.breathBowlCue));
      });
    }

    // Thought Capsules composer
    document.querySelectorAll('[data-capsule-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedCapsuleMood = btn.getAttribute('data-capsule-mood') || '澄明';
        document.querySelectorAll('[data-capsule-mood]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
      });
    });

    const addCapBtn = document.getElementById('addCapsuleBtn');
    const capInput = document.getElementById('capsuleInput');
    if (addCapBtn) {
      addCapBtn.addEventListener('click', () => {
        const txt = capInput ? capInput.value.trim() : '';
        if (!txt) {
          if (capInput) capInput.focus();
          this.showToast('请先写下一句此刻的灵感或心绪');
          return;
        }
        this.addCapsule(txt, this.selectedCapsuleMood);
        if (capInput) capInput.value = '';
        this.showToast('灵感胶囊已封存至本机');
      });
    }

    if (capInput) {
      capInput.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          if (addCapBtn) addCapBtn.click();
        }
      });
    }

    // Sonic Postcard triggers & modal controls
    const topPostcardBtn = document.getElementById('postcardBtn');
    const journalPostcardBtn = document.getElementById('makePostcardFromJournalBtn');
    const closePostcardBtn = document.getElementById('closePostcardBtn');
    const refreshPostcardBtn = document.getElementById('refreshPostcardBtn');
    const downloadPostcardBtn = document.getElementById('downloadPostcardBtn');
    const postcardModal = document.getElementById('postcardModal');
    const postcardQuoteInput = document.getElementById('postcardQuoteInput');

    if (topPostcardBtn) {
      topPostcardBtn.addEventListener('click', () => this.openPostcardModal(topPostcardBtn));
    }
    if (journalPostcardBtn) {
      journalPostcardBtn.addEventListener('click', () => {
        const draft = capInput && capInput.value.trim() ? capInput.value.trim() : undefined;
        this.openPostcardModal(journalPostcardBtn, { quote: draft, moodTag: this.selectedCapsuleMood });
      });
    }
    if (closePostcardBtn) {
      closePostcardBtn.addEventListener('click', () => this.closePostcardModal());
    }
    if (refreshPostcardBtn) {
      refreshPostcardBtn.addEventListener('click', () => {
        const q = postcardQuoteInput ? postcardQuoteInput.value.trim() : '';
        this.generatePostcard({ quote: q });
      });
    }
    if (postcardQuoteInput) {
      postcardQuoteInput.addEventListener('input', () => {
        this.generatePostcard({ quote: postcardQuoteInput.value });
      });
    }
    if (downloadPostcardBtn) {
      downloadPostcardBtn.addEventListener('click', () => {
        const q = postcardQuoteInput ? postcardQuoteInput.value.trim() : undefined;
        const result = this.generatePostcard({ quote: q });
        downloadSonicPostcard(result);
        this.showToast('典藏声音明信片 (.png) 已生成下载');
      });
    }
    if (postcardModal) {
      postcardModal.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closePostcardModal();
        }
      });
      postcardModal.addEventListener('click', (e) => {
        if (e.target === postcardModal) {
          this.closePostcardModal();
        }
      });
    }

    // Export Mix JSON button
    const exportJsonBtn = document.getElementById('exportMixJsonBtn');
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', () => {
        const scene = getWorldScene(this.getWorldId());
        const jsonStr = this.audioEngine.exportMixJSON(`${scene.shortTitle}混音星图`);
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `AuraSphere_Mix_${scene.id}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1200);
        this.showToast('混音星图配置 (.json) 已导出');
      });
    }
  }

  _syncBreathButtons() {
    const label = document.getElementById('breathToggleLabel');
    if (label) {
      label.textContent = this.breathingRenderer.isRunning ? '暂停呼吸引导' : '开启呼吸引导';
    }
  }

  setBreathPattern(patternId) {
    const pat = BREATH_PATTERN_MAP[patternId] || BREATH_PATTERN_MAP['relax-478'];
    this.breathingRenderer.setPattern(pat.id);
    const descEl = document.getElementById('breathPatternDesc');
    if (descEl) descEl.textContent = pat.subtitle;
    document.querySelectorAll('[data-breath-pattern]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-breath-pattern') === pat.id));
    });
  }

  openDrawer(rawId, { fromMobileExclusion = false } = {}) {
    const normalized = rawId && DRAWER_ID_ALIASES[rawId] ? DRAWER_ID_ALIASES[rawId] : null;
    this.activeDrawerId = normalized;

    for (const id of ALL_DRAWER_IDS) {
      const el = document.getElementById(id);
      const isOpen = id === normalized;
      if (el) {
        el.setAttribute('data-open', String(isOpen));
        el.setAttribute('aria-hidden', String(!isOpen));
      }
    }

    document.body.dataset.hasDrawer = normalized ? 'true' : 'false';
    const scrim = document.getElementById('drawerScrim');
    if (scrim) {
      scrim.setAttribute('data-open', String(Boolean(normalized)));
    }

    // Update dock toggle buttons & sliding glider
    const dockWrap = document.getElementById('dockDrawers');
    const dockGlider = document.getElementById('dockTabsGlider');
    let activeBtn = null;
    document.querySelectorAll('.dock-tab-btn[data-drawer]').forEach((btn) => {
      const match = btn.getAttribute('data-drawer') === normalized;
      btn.setAttribute('aria-expanded', String(match));
      if (match) activeBtn = btn;
    });

    if (dockWrap) {
      dockWrap.setAttribute('data-has-active', String(Boolean(activeBtn)));
    }
    if (dockGlider && activeBtn) {
      dockGlider.style.setProperty('--glider-x', `${activeBtn.offsetLeft}px`);
      dockGlider.style.setProperty('--glider-w', `${activeBtn.offsetWidth}px`);
    }

    // Lifecycle hooks per drawer
    if (normalized === 'breathDrawer') {
      this.breathingRenderer.setTheme(this.getTheme());
      this.breathingRenderer.start();
      this._syncBreathButtons();
    } else if (this.breathingRenderer.isRunning) {
      this.breathingRenderer.pause();
      this._syncBreathButtons();
    }

    if (normalized === 'mixerDrawer' && this.spatialRadar) {
      this.spatialRadar.render(performance.now(), this.audioEngine.getChannelStates(), this.audioEngine.getAudioReactiveState());
    }
    if (normalized === 'statsDrawer') {
      this.renderStatsAndSavedMixes();
    }

    if (!fromMobileExclusion && this.onDrawerOpenChange) {
      this.onDrawerOpenChange(normalized);
    }

    return this.activeDrawerId;
  }

  refreshDockGlider() {
    if (!this.activeDrawerId) return;
    const activeBtn = document.querySelector(`.dock-tab-btn[data-drawer="${this.activeDrawerId}"]`);
    const dockGlider = document.getElementById('dockTabsGlider');
    if (activeBtn && dockGlider) {
      dockGlider.style.setProperty('--glider-x', `${activeBtn.offsetLeft}px`);
      dockGlider.style.setProperty('--glider-w', `${activeBtn.offsetWidth}px`);
    }
  }

  syncAudioControls() {
    if (!this.audioEngine) return;
    const st = this.audioEngine.getState();

    // Channel fader sliders & tiles
    for (const ch of SOUND_CHANNELS) {
      const chSt = st.channels[ch.id] || { level: 0, muted: false };
      const eff = chSt.muted ? 0 : chSt.level;
      const pct = Math.round(eff * 100);

      const slider = document.getElementById(`faderSlider-${ch.id}`);
      const valOut = document.getElementById(`faderVal-${ch.id}`);
      const tile = document.querySelector(`[data-channel-tile="${ch.id}"]`);
      if (slider && document.activeElement !== slider) {
        slider.value = String(pct);
      }
      if (valOut) {
        valOut.textContent = chSt.muted ? '静音' : `${pct}%`;
      }
      if (tile) {
        tile.dataset.active = eff > 0.02 ? 'true' : 'false';
      }
    }

    // Composer mood pills & dock label
    const moodMeta = COMPOSER_MOOD_MAP[st.composerMood] || COMPOSER_MOOD_MAP.zen;
    document.querySelectorAll('[data-piano-mood]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-piano-mood') === st.composerMood));
    });
    const dockMoodLabel = document.getElementById('dockMoodLabel');
    if (dockMoodLabel) dockMoodLabel.textContent = moodMeta.shortLabel;

    const pianoSlider = document.getElementById('pianoLevelSlider');
    const pianoVal = document.getElementById('pianoLevelVal');
    const pianoPct = Math.round((st.composerLevel ?? 0.65) * 100);
    if (pianoSlider && document.activeElement !== pianoSlider) {
      pianoSlider.value = String(pianoPct);
    }
    if (pianoVal) pianoVal.textContent = `${pianoPct}%`;

    // Binaural pills
    const binMeta = BINAURAL_MODE_MAP[st.binauralMode] || BINAURAL_MODE_MAP.off;
    document.querySelectorAll('[data-binaural]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-binaural') === st.binauralMode));
    });
    const binHint = document.getElementById('binauralFreqHint');
    if (binHint) {
      binHint.textContent = binMeta.id === 'off'
        ? '耳机聆听体验更佳'
        : `${binMeta.beatHz} Hz 频差共振`;
    }
  }

  addCapsule(text, mood = '澄明') {
    const clean = String(text || '').trim().slice(0, 200);
    if (!clean) return null;
    const scene = getWorldScene(this.getWorldId());
    const item = {
      id: `cap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      mood: String(mood || '澄明'),
      worldId: scene.id,
      worldTitle: scene.shortTitle,
      text: clean,
      pinned: false,
      timestamp: formatShortClock(new Date()),
    };
    this.capsules.unshift(item);
    safeWriteStorage(CAPSULES_STORAGE_KEY, this.capsules);
    this.renderCapsules();
    this.renderFitnessRings();
    return item;
  }

  togglePinCapsule(id) {
    const hit = this.capsules.find((c) => c.id === id);
    if (!hit) return;
    hit.pinned = !hit.pinned;
    safeWriteStorage(CAPSULES_STORAGE_KEY, this.capsules);
    this.renderCapsules();
  }

  deleteCapsule(id) {
    this.capsules = this.capsules.filter((c) => c.id !== id);
    safeWriteStorage(CAPSULES_STORAGE_KEY, this.capsules);
    this.renderCapsules();
    this.renderFitnessRings();
  }

  getFeaturedCapsule() {
    const sorted = [...this.capsules].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
    return sorted[0] || null;
  }

  renderCapsules() {
    const listEl = document.getElementById('capsuleList');
    if (!listEl) return;
    listEl.innerHTML = '';

    const ordered = [...this.capsules].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

    for (const cap of ordered) {
      const card = document.createElement('article');
      card.className = 'capsule-card';
      card.dataset.capsuleId = cap.id;
      card.dataset.pinned = String(Boolean(cap.pinned));

      const badgesWrap = document.createElement('div');
      badgesWrap.className = 'capsule-badges';

      const worldBadge = document.createElement('span');
      worldBadge.className = 'mini-badge mini-badge-jade';
      worldBadge.textContent = cap.worldTitle || '京都夜雨';

      const moodBadge = document.createElement('span');
      moodBadge.className = 'mini-badge';
      moodBadge.textContent = cap.mood || '澄明';

      badgesWrap.append(worldBadge, moodBadge);
      if (cap.pinned) {
        const pinTag = document.createElement('span');
        pinTag.className = 'mini-badge';
        pinTag.textContent = '已置顶';
        badgesWrap.appendChild(pinTag);
      }

      const metaRow = document.createElement('div');
      metaRow.className = 'capsule-meta-row';
      metaRow.appendChild(badgesWrap);

      const p = document.createElement('p');
      p.className = 'capsule-text';
      p.textContent = cap.text;

      const foot = document.createElement('div');
      foot.className = 'capsule-card-foot';

      const timeEl = document.createElement('time');
      timeEl.className = 'capsule-time tabular-nums';
      timeEl.textContent = cap.timestamp || '';

      const btns = document.createElement('div');
      btns.className = 'capsule-card-btns';

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'mini-act-btn';
      pinBtn.setAttribute('aria-pressed', String(Boolean(cap.pinned)));
      pinBtn.textContent = cap.pinned ? '取消置顶' : '置顶';
      pinBtn.addEventListener('click', () => this.togglePinCapsule(cap.id));

      const postBtn = document.createElement('button');
      postBtn.type = 'button';
      postBtn.className = 'mini-act-btn';
      postBtn.textContent = '制卡';
      postBtn.addEventListener('click', () => {
        this.openPostcardModal(postBtn, { quote: cap.text, moodTag: cap.mood });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-act-btn';
      delBtn.textContent = '移除';
      delBtn.addEventListener('click', () => this.deleteCapsule(cap.id));

      btns.append(pinBtn, postBtn, delBtn);
      foot.append(timeEl, btns);
      card.append(metaRow, p, foot);
      listEl.appendChild(card);
    }
  }

  recordCompletedFocusSession(minutes, worldId) {
    const mins = Math.max(1, Math.round(Number(minutes) || 25));
    const scene = getWorldScene(worldId || this.getWorldId());
    this.stats.todayMinutes = (Number(this.stats.todayMinutes) || 0) + mins;
    this.stats.completedSessions = (Number(this.stats.completedSessions) || 0) + 1;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    this.stats.history.unshift({
      id: `sess-${Date.now().toString(36)}`,
      worldTitle: scene.shortTitle,
      minutes: mins,
      label: mins >= 40 ? '深度潜航' : mins <= 18 ? '静心小憩' : '专注心流',
      time: `今日 ${hh}:${mm}`,
    });
    if (this.stats.history.length > 12) {
      this.stats.history.length = 12;
    }
    safeWriteStorage(STATS_STORAGE_KEY, this.stats);
    this.renderStatsAndSavedMixes();
  }

  renderFitnessRings() {
    const canvas = document.getElementById('statsRingsCanvas');
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, Math.max(1, Number((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1)));
    const cssW = Math.max(100, canvas.clientWidth || 112);
    const cssH = Math.max(100, canvas.clientHeight || 112);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const isMist = this.getTheme() === 'mist' || this.getTheme() === 'light';
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    const outerR = Math.min(cssW, cssH) * 0.41;
    const innerR = Math.min(cssW, cssH) * 0.28;

    const focusRatio = clamp((this.stats.todayMinutes || 0) / Math.max(15, this.stats.goalMinutes || 90), 0.04, 1);
    const ritualRatio = clamp(((this.stats.completedSessions || 0) + this.capsules.length * 0.5) / 5, 0.08, 1);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    // Outer track & progress (Jade)
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.strokeStyle = isMist ? 'rgba(8, 88, 80, 0.14)' : 'rgba(78, 234, 208, 0.15)';
    ctx.lineWidth = 9;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, -Math.PI * 0.5, -Math.PI * 0.5 + focusRatio * Math.PI * 2);
    ctx.strokeStyle = isMist ? '#085850' : '#4eead0';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Inner track & progress (Amber)
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.strokeStyle = isMist ? 'rgba(133, 66, 11, 0.14)' : 'rgba(252, 211, 77, 0.16)';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, innerR, -Math.PI * 0.5, -Math.PI * 0.5 + ritualRatio * Math.PI * 2);
    ctx.strokeStyle = isMist ? '#b45309' : '#fcd34d';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center percentage readout
    const pctText = `${Math.round(focusRatio * 100)}%`;
    ctx.font = '700 13px ui-monospace, "SF Mono", Consolas, monospace';
    ctx.fillStyle = isMist ? '#0f1726' : '#f6f8fc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pctText, cx, cy + 0.5);

    ctx.restore();
  }

  renderStatsAndSavedMixes() {
    const heroToday = document.getElementById('heroTodayMinutes');
    const heroStreak = document.getElementById('heroStreakDays');
    const statsToday = document.getElementById('statsTodayMin');
    const statsSess = document.getElementById('statsSessionsCount');
    const statsStreak = document.getElementById('statsStreakCount');

    if (heroToday) heroToday.textContent = String(this.stats.todayMinutes);
    if (heroStreak) heroStreak.textContent = String(this.stats.streakDays);
    if (statsToday) statsToday.textContent = `${this.stats.todayMinutes} / ${this.stats.goalMinutes}m`;
    if (statsSess) statsSess.textContent = `${this.stats.completedSessions} 轮`;
    if (statsStreak) statsStreak.textContent = `${this.stats.streakDays} 日`;

    this.renderFitnessRings();

    // Saved custom mixes
    const mixesHost = document.getElementById('savedMixesList');
    if (mixesHost && this.audioEngine) {
      mixesHost.innerHTML = '';
      const mixes = this.audioEngine.listCustomMixes();
      if (mixes.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'saved-row-sub';
        empty.textContent = '在混音星图中点击「收藏混音」，即可在此一键唤回。';
        mixesHost.appendChild(empty);
      } else {
        for (const mix of mixes) {
          const row = document.createElement('div');
          row.className = 'saved-row';

          const info = document.createElement('div');
          info.className = 'saved-row-info';

          const title = document.createElement('div');
          title.className = 'saved-row-title';
          title.textContent = mix.name;

          const sub = document.createElement('div');
          sub.className = 'saved-row-sub';
          const scene = getWorldScene(mix.sceneId);
          const mood = COMPOSER_MOOD_MAP[mix.composerMood] || COMPOSER_MOOD_MAP.zen;
          sub.textContent = `${scene.shortTitle} · ${mood.shortLabel}`;

          info.append(title, sub);

          const acts = document.createElement('div');
          acts.className = 'saved-row-actions';

          const loadBtn = document.createElement('button');
          loadBtn.type = 'button';
          loadBtn.className = 'mini-act-btn';
          loadBtn.textContent = '载入';
          loadBtn.addEventListener('click', () => {
            this.audioEngine.loadCustomMix(mix.id, { durationSec: 1.2 });
            if (this.spatialRadar) {
              this.spatialRadar.syncFromAudioState(this.audioEngine.getChannelStates(), true);
            }
            this.syncAudioControls();
            this.showToast(`已载入混音「${mix.name}」`);
          });

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'mini-act-btn';
          delBtn.textContent = '删除';
          delBtn.addEventListener('click', () => {
            this.audioEngine.deleteCustomMix(mix.id);
            this.renderStatsAndSavedMixes();
          });

          acts.append(loadBtn, delBtn);
          row.append(info, acts);
          mixesHost.appendChild(row);
        }
      }
    }

    // Completed session history
    const histHost = document.getElementById('sessionHistoryList');
    if (histHost) {
      histHost.innerHTML = '';
      for (const item of this.stats.history.slice(0, 5)) {
        const row = document.createElement('div');
        row.className = 'saved-row';

        const info = document.createElement('div');
        info.className = 'saved-row-info';

        const title = document.createElement('div');
        title.className = 'saved-row-title';
        title.textContent = `${item.worldTitle} · ${item.label}`;

        const sub = document.createElement('div');
        sub.className = 'saved-row-sub tabular-nums';
        sub.textContent = item.time;

        info.append(title, sub);

        const badge = document.createElement('span');
        badge.className = 'mini-badge mini-badge-jade tabular-nums';
        badge.textContent = `${item.minutes} 分钟`;

        row.append(info, badge);
        histHost.appendChild(row);
      }
    }
  }

  generatePostcard(overrides = {}) {
    this.flushWorldFrame();
    this.flushStardustFrame();
    const worldId = overrides.worldId || this.getWorldId();
    const theme = overrides.theme || this.getTheme();
    const featured = this.getFeaturedCapsule();
    const quoteInput = document.getElementById('postcardQuoteInput');
    const quote = overrides.quote !== undefined && overrides.quote !== ''
      ? overrides.quote
      : (quoteInput && quoteInput.value.trim()) || (featured && featured.text) || '在雨声与微光交汇的间隙，让思绪回到此刻的呼吸。';
    const moodTag = overrides.moodTag || (featured && featured.mood) || '澄明时刻';

    const audioState = this.audioEngine ? this.audioEngine.getState() : {};
    const moodMeta = COMPOSER_MOOD_MAP[audioState.composerMood] || COMPOSER_MOOD_MAP.zen;
    const circState = this.getCircadianState();
    const circadianLabel = overrides.circadianLabel || (circState
      ? `${circState.phaseLabel} · ${circState.timeText}`
      : undefined);

    const result = composeSonicPostcard({
      worldCanvas: this.getWorldCanvas(),
      stardustCanvas: this.getStardustCanvas(),
      worldId,
      theme,
      quote,
      moodTag,
      circadianLabel,
      circadianProfile: circState || undefined,
      focusMinutes: this.stats.todayMinutes || 45,
      musicMoodLabel: moodMeta.shortLabel,
      channels: this.audioEngine ? this.audioEngine.getChannelStates() : undefined,
    });

    this.latestPostcard = result;
    const img = document.getElementById('postcardPreviewImg');
    if (img && result.dataUrl) {
      img.src = result.dataUrl;
    }
    return result;
  }

  openPostcardModal(triggerEl = null, overrides = {}) {
    const modal = document.getElementById('postcardModal');
    if (!modal) return null;
    this._lastModalTrigger = triggerEl || document.activeElement;

    const quoteInput = document.getElementById('postcardQuoteInput');
    const featured = this.getFeaturedCapsule();
    const seedQuote = overrides.quote || (featured && featured.text) || '在雨声与微光交汇的间隙，让思绪回到此刻的呼吸。';
    if (quoteInput) {
      quoteInput.value = seedQuote;
    }

    const result = this.generatePostcard({ ...overrides, quote: seedQuote });
    if (!modal.open && typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
    return result;
  }

  closePostcardModal() {
    const modal = document.getElementById('postcardModal');
    if (!modal) return;
    if (modal.open && typeof modal.close === 'function') {
      modal.close();
    } else {
      modal.removeAttribute('open');
    }
    if (this._lastModalTrigger && typeof this._lastModalTrigger.focus === 'function') {
      this._lastModalTrigger.focus();
    }
  }
}
