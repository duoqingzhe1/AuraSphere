/**
 * AuraSphere · 灵境 2.2.0 — Main Spatial Consumer Application Orchestrator
 * Connects the 60fps WebGL2 LivingWorldRenderer, Fluid StardustTrailRenderer,
 * 24h CircadianSkyController, Harmonia 8-String Spatial Instrument, Exponential SleepRitualController,
 * Procedural SpatialAudioEngine, Rotary Flow Timer, Ritual Drawers, and window.__AURASPHERE__.
 */

import { bindGlass, bindSheets, moveLens, syncSurfaces } from './surfaces.mjs';
import { bindSceneView } from './scene-view.mjs';
import { bindRecipes } from './recipe-dialog.mjs';
import {
  COMPOSER_MOOD_IDS,
  COMPOSER_MOOD_MAP,
  HARMONIA_VOICE_MAP,
  SleepRitualController,
  SpatialAudioEngine,
} from '../audio/spatial-mixer.mjs';
import {
  CircadianSkyController,
} from '../worlds/circadian-sky.mjs';
import { loadScenePhotos } from '../worlds/scene-photos.mjs';
import { StardustTrailRenderer } from '../worlds/stardust-trail.mjs';
import {
  LivingWorldRenderer,
  WORLD_SCENE_IDS,
  getWorldScene,
} from '../worlds/webgl-scenes.mjs';
import { HarmoniaPadController } from './harmonia-pad.mjs';
import { RitualDrawersController } from './ritual-drawers.mjs';
import {
  DockMicroWaveform,
  RotaryFlowDial,
  SpatialSoundstageRadar,
} from './spatial-radar-dial.mjs';
import { SpotlightZenController } from './spotlight-zen.mjs';

const THEME_STORAGE_KEY = 'aurasphere.theme.v1';
const APP_VERSION = typeof __AURASPHERE_VERSION__ !== 'undefined' ? __AURASPHERE_VERSION__ : '2.2.0';

const WORLD_BAR_SUBTITLES = Object.freeze({
  'garden-eaves': '雨落青瓦 · 隔水一窗灯',
  'mountain-cat': '雾过山林 · 窗前有猫',
  'kyoto-rain': '金阁听雨 · 池上金影与五声泛音',
  'aurora-fjord': '午夜峡湾 · 极光绸缎与星穹镜水',
  'abyssal-glow': '蓝洞微光 · 岩隙天光与银鱼群',
  'golden-coast': '海岬晚霞 · 碎金暮色与微风胶片',
  'alpine-hearth': '雪夜木屋 · 琥珀炉火与松林落雪',
  'neotokyo-glass': '城市夜窗 · 琉璃雨滴与柔焦霓虹',
});

const PLAY_POLYGON_SVG = '<polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/>';
const PAUSE_BARS_SVG = '<rect x="6.5" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/>';
const MOON_ICON_SVG = '<path d="M20 14.5A7.5 7.5 0 0 1 9.5 4a7.5 7.5 0 1 0 10.5 10.5z"/>';
const SUN_ICON_SVG = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.3M12 19.2v2.3M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.3M19.2 12h2.3M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>';
const SPEAKER_ON_SVG = '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19" fill="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>';
const SPEAKER_MUTE_SVG = '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19" fill="none"/><path d="M16 9l5 6M21 9l-5 6"/>';

function normalizeThemeName(input) {
  const norm = String(input || '').trim().toLowerCase();
  return norm === 'mist' || norm === 'light' || norm === 'daylight' ? 'mist' : 'obsidian';
}

function readInitialTheme() {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved) return normalizeThemeName(saved);
    }
  } catch {
    // Default to obsidian
  }
  return 'obsidian';
}

function formatCountdown(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function isMobileViewport() {
  return typeof window !== 'undefined' && window.innerWidth <= 768;
}

async function initAuraSphereApp() {
  const photos = await loadScenePhotos();
  const worldCanvas = document.getElementById('worldCanvas');
  const stardustCanvas = document.getElementById('stardustCanvas');
  let activeTheme = readInitialTheme();
  let activeWorldId = 'garden-eaves';
  let isMasterMuted = false;
  let savedVolumeBeforeMute = 0.78;

  // Focus Timer State
  const timerState = {
    durationMin: 25,
    remainingSec: 25 * 60,
    isRunning: false,
    bowlEnabled: true,
    lastTickMs: null,
  };

  let toastTimer = null;
  const showToast = (message) => {
    const toast = document.getElementById('auraToast');
    if (!toast) return;
    toast.textContent = String(message || '');
    toast.style.transition = '';
    toast.style.opacity = '';
    toast.setAttribute('data-show', 'true');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.setAttribute('data-show', 'false');
    }, 2400);
  };

  // 1. Initialize 24h Circadian Sky Controller, WebGL2 Living World & Fluid Stardust Layer
  const circadianSlider = document.getElementById('circadianSlider');

  let worldRenderer = null;

  const syncCircadianDom = (circState, immediateShader = true) => {
    const scene = getWorldScene(activeWorldId);
    const greetEl = document.getElementById('heroGreeting');
    const clockEl = document.getElementById('heroClock');
    const autoBtn = document.getElementById('circadianAutoBtn');

    if (greetEl) {
      greetEl.textContent = `${scene.shortTitle} · ${scene.moodTag}`;
    }
    if (clockEl) {
      clockEl.textContent = `${circState.timeText} · ${circState.phaseLabel}`;
    }
    if (autoBtn) {
      autoBtn.textContent = circState.autoMode ? '实时' : '手动';
      autoBtn.setAttribute('aria-pressed', String(Boolean(circState.autoMode)));
    }
    if (circadianSlider) {
      circadianSlider.setAttribute('aria-valuetext', circState.timeText);
      circadianSlider.value = String(Math.min(1439, Math.max(0, Math.round(circState.minutesOfDay))));
    }
    document.querySelectorAll('[data-circadian-preset]').forEach((chip) => {
      const pid = chip.getAttribute('data-circadian-preset');
      chip.setAttribute('aria-pressed', String(!circState.autoMode && circState.presetId === pid));
    });

    if (worldRenderer) {
      worldRenderer.setCircadianProfile(circState.profile, immediateShader);
      if (immediateShader) {
        worldRenderer.renderFrame();
      }
    }
  };

  const circadianSky = new CircadianSkyController({
    mode: 'manual',
    minutesOfDay: 1290,
    onChange: (st) => syncCircadianDom(st, true),
  });

  worldRenderer = new LivingWorldRenderer(worldCanvas, {
    photos,
    initialScene: activeWorldId,
    folded: true,
    circadianProfile: circadianSky.getProfile(),
    crossfadeDurationSec: 1.8,
  });

  const stardustRenderer = new StardustTrailRenderer(stardustCanvas);

  // 2. Initialize Procedural Spatial Audio Engine + Same-Frame Harmonia Bloom Loop
  let harmoniaPad = null;

  const audioEngine = new SpatialAudioEngine({
    initialSceneId: activeWorldId,
    harmoniaVoice: 'crystal-harp',
    onNote: (noteEvt) => {
      if (noteEvt && !noteEvt.isRest && worldRenderer && !worldRenderer.immersive) {
        const rx = 0.25 + ((noteEvt.stepIndex * 0.37) % 0.5);
        const ry = 0.32 + ((noteEvt.stepIndex * 0.23) % 0.38);
        worldRenderer.addRipple(rx, ry, 0.34);
      }
      if (harmoniaPad) {
        harmoniaPad.syncHarmony();
      }
    },
    onHarmoniaNote: (evt) => {
      if (worldRenderer) {
        worldRenderer.addHarmoniaBloom(evt.normX, evt.normY, evt.pitchNorm, 1.0);
      }
      if (stardustRenderer) {
        stardustRenderer.spawnHarmoniaBurst(
          evt.normX,
          evt.normY,
          getWorldScene(activeWorldId).palette,
          activeWorldId
        );
      }
      if (harmoniaPad) {
        harmoniaPad.notifyNoteTriggered(evt);
      }
    },
  });
  audioEngine.setMasterVolume(0.78);

  // 3. Initialize Exponential Sleep Fade-Out Ritual (15 / 30 / 60m)
  const syncMasterAudioDom = () => {
    const playBtn = document.getElementById('masterPlayBtn');
    const playIcon = document.getElementById('masterPlayIcon');
    const playLabel = document.getElementById('masterPlayLabel');
    const playing = audioEngine.isPlaying;

    const zenPlay = document.getElementById('zenPlayBtn');
    zenPlay.setAttribute('aria-pressed', String(playing));
    zenPlay.title = playing ? '暂停声景' : '开启声景';
    zenPlay.setAttribute('aria-label', zenPlay.title);
    document.getElementById('zenPlayIcon').innerHTML = playing ? PAUSE_BARS_SVG : PLAY_POLYGON_SVG;
    if (playBtn) playBtn.setAttribute('aria-pressed', String(playing));
    if (playIcon) playIcon.innerHTML = playing ? PAUSE_BARS_SVG : PLAY_POLYGON_SVG;
    if (playLabel) playLabel.textContent = playing ? '声景聆听中' : '开启声景';
  };

  const syncSleepRitualDom = (st) => {
    audioEngine.setSleepVolumeMultiplier(st.audioMultiplier, 0.08);
    worldRenderer.setSleepBrightness(st.brightnessMultiplier, true);

    const quickBtn = document.getElementById('sleepQuickBtn');
    const quickLabel = document.getElementById('sleepQuickLabel');
    if (quickBtn) {
      quickBtn.setAttribute('aria-pressed', String(Boolean(st.active || st.completed)));
    }
    if (quickLabel) {
      quickLabel.textContent = st.active ? st.display : st.completed ? '00:00' : '助眠';
    }

    const statusText = document.getElementById('sleepRitualStatusText');
    if (statusText) {
      const volPct = Math.round(st.audioMultiplier * 100);
      const brightPct = Math.round(st.brightnessMultiplier * 100);
      if (st.active) {
        statusText.textContent = `剩余 ${st.display} · 音量 ${volPct}% · 亮度 ${brightPct}%`;
      } else if (st.completed) {
        statusText.textContent = '夜色安眠 00:00 · 音量 0% · 亮度 0%';
      } else {
        statusText.textContent = '未开启 · 音量 100% · 亮度 100%';
      }
    }

    document.querySelectorAll('[data-sleep-preset]').forEach((pill) => {
      const val = pill.getAttribute('data-sleep-preset');
      const pressed = st.active || st.completed ? val === st.presetId : val === 'off';
      pill.setAttribute('aria-pressed', String(pressed));
    });

    if (stardustCanvas) {
      stardustCanvas.style.opacity = st.completed
        ? '0'
        : st.active
          ? st.brightnessMultiplier.toFixed(3)
          : '1';
    }

    document.body.dataset.sleepActive = String(Boolean(st.active));
    if (st.active) {
      const podOpacity = 0.62 + 0.38 * st.brightnessMultiplier;
      document.body.style.setProperty('--sleep-pod-opacity', podOpacity.toFixed(3));
    } else {
      document.body.style.removeProperty('--sleep-pod-opacity');
    }

    const veil = document.getElementById('sleepDimmerVeil');
    const wakeBtn = document.getElementById('sleepWakeBtn');
    if (veil) {
      veil.setAttribute('data-active', String(Boolean(st.active)));
      veil.setAttribute('data-completed', String(Boolean(st.completed)));
      veil.setAttribute('aria-hidden', String(!st.completed));
      if (st.completed) {
        veil.style.opacity = '0.96';
      } else if (st.active) {
        const veilAlpha = Math.min(0.18, Math.max(0, (1 - st.brightnessMultiplier) * 0.16));
        veil.style.opacity = veilAlpha.toFixed(3);
      } else {
        veil.style.opacity = '0';
      }
    }
    if (wakeBtn) {
      wakeBtn.hidden = !st.completed;
    }
  };

  const sleepRitual = new SleepRitualController({
    onUpdate: (st) => syncSleepRitualDom(st),
    onComplete: (st) => {
      audioEngine.setSleepVolumeMultiplier(0, 0.04);
      worldRenderer.setSleepBrightness(0, true);
      audioEngine.pause();
      syncMasterAudioDom();
      syncSleepRitualDom(st);
      worldRenderer.renderFrame();
    },
    onWake: (st) => {
      audioEngine.setSleepVolumeMultiplier(1, 0.12);
      worldRenderer.setSleepBrightness(1, true);
      syncSleepRitualDom(st);
      worldRenderer.renderFrame();
      showToast('夜色渐醒 · 已恢复完整画面与声景音量');
    },
  });

  let sleepTickMs = 0;
  const setSleepRitual = (minutesOrOff, { announce = false } = {}) => {
    let st;
    if (
      minutesOrOff === 'off' ||
      minutesOrOff === false ||
      minutesOrOff === null ||
      minutesOrOff === undefined ||
      Number(minutesOrOff) <= 0
    ) {
      st = sleepRitual.cancel();
      if (announce) showToast('已关闭渐隐助眠仪式');
    } else {
      sleepTickMs = performance.now();
      st = sleepRitual.start(Number(minutesOrOff));
      if (announce) showToast(`已开启 ${st.minutes} 分钟渐隐助眠仪式`);
    }
    worldRenderer.renderFrame();
    return st;
  };

  const sleepQuickBtn = document.getElementById('sleepQuickBtn');
  if (sleepQuickBtn) {
    sleepQuickBtn.addEventListener('click', () => {
      const cur = sleepRitual.getState();
      if (!cur.active && !cur.completed) {
        setSleepRitual(15, { announce: true });
      } else if (cur.presetId === '15') {
        setSleepRitual(30, { announce: true });
      } else if (cur.presetId === '30') {
        setSleepRitual(60, { announce: true });
      } else {
        setSleepRitual('off', { announce: true });
      }
    });
  }

  const sleepVeilEl = document.getElementById('sleepDimmerVeil');
  const sleepWakeBtn = document.getElementById('sleepWakeBtn');
  if (sleepWakeBtn) {
    sleepWakeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sleepRitual.wake();
    });
  }
  if (sleepVeilEl) {
    sleepVeilEl.addEventListener('click', () => {
      if (sleepRitual.getState().completed) {
        sleepRitual.wake();
      }
    });
  }

  // 4. Initialize Direct-Manipulation Tactile Instruments
  const flowDial = new RotaryFlowDial({
    ringEl: document.getElementById('flowDialRing'),
    canvas: document.getElementById('flowDialCanvas'),
    onMinutesChange: (mins) => setTimerMinutes(mins, { fromPreset: false }),
    onTogglePlay: () => toggleTimer(),
  });

  const spatialRadar = new SpatialSoundstageRadar({
    canvas: document.getElementById('spatialRadarCanvas'),
    onOrbMove: (chId, azimuthX, distanceY) => {
      audioEngine.setChannelPosition(chId, azimuthX, distanceY);
      const hint = document.getElementById('radarActiveHint');
      if (hint) {
        const panLabel = azimuthX < -0.15 ? `左 ${(Math.abs(azimuthX) * 100).toFixed(0)}%` : azimuthX > 0.15 ? `右 ${(azimuthX * 100).toFixed(0)}%` : '居中';
        hint.textContent = `声像 ${panLabel} · 空间深度 ${Math.round(distanceY * 100)}%`;
      }
    },
    onOrbToggle: (chId) => {
      audioEngine.toggleChannelMute(chId);
      ritualDrawers.syncAudioControls();
    },
  });
  spatialRadar.setTheme(activeTheme);
  spatialRadar.syncFromAudioState(audioEngine.getState().channels, true);

  const dockWave = new DockMicroWaveform(document.getElementById('dockWaveCanvas'));

  // 5. Initialize Ritual Drawers & Harmonia 8-String Spatial Instrument Pod
  const ritualDrawers = new RitualDrawersController({
    audioEngine,
    spatialRadar,
    getWorldId: () => activeWorldId,
    getTheme: () => activeTheme,
    getWorldCanvas: () => worldCanvas,
    getPhotoCenter: () => worldRenderer.photoCenterY(),
    getStardustCanvas: () => stardustCanvas,
    getCircadianState: () => circadianSky.getState(),
    flushWorldFrame: () => worldRenderer.renderFrame(),
    flushStardustFrame: () => stardustRenderer.stepAndRender(0),
    onLoadMix: id => loadMix(id),
    onDrawerOpenChange: (drawerId) => {
      if (drawerId && isMobileViewport() && harmoniaPad && harmoniaPad.isOpen) {
        harmoniaPad.setOpen(false, { fromMobileExclusion: true });
      }
      syncSurfaces();
    },
    onSelectSleepPreset: (presetVal, opts) => setSleepRitual(presetVal, opts),
    showToast,
  });

  harmoniaPad = new HarmoniaPadController({
    audioEngine,
    isSleepCompleted: () => sleepRitual.getState().completed,
    onWakeFromSleep: () => sleepRitual.wake(),
    onOpenChange: (isOpen) => {
      if (isOpen && isMobileViewport() && ritualDrawers.activeDrawerId) {
        ritualDrawers.openDrawer(null, { fromMobileExclusion: true });
      }
      syncSurfaces();
    },
    showToast,
  });

  let wasFading = false;
  audioEngine.subscribe(state => {
    if (state.crossfading || wasFading) {
      spatialRadar.syncFromAudioState(state.channels, !state.crossfading);
      ritualDrawers.syncAudioControls();
    }
    wasFading = state.crossfading;
    if (harmoniaPad) {
      harmoniaPad.syncHarmony();
      harmoniaPad.syncVoiceButtons();
    }
  });

  // 6. Bind Circadian UI Controls (#circadianSlider, #circadianAutoBtn, [data-circadian-preset])
  if (circadianSlider) {
    const onScrubCircadian = () => {
      const mins = Math.max(0, Math.min(1439, Number(circadianSlider.value) || 0));
      circadianSky.setMinutes(mins);
    };
    circadianSlider.addEventListener('input', onScrubCircadian);
    circadianSlider.addEventListener('change', onScrubCircadian);
  }

  const circadianAutoBtn = document.getElementById('circadianAutoBtn');
  if (circadianAutoBtn) {
    circadianAutoBtn.addEventListener('click', () => {
      const nextAuto = !circadianSky.getState().autoMode;
      const st = circadianSky.setAutoMode(nextAuto);
      showToast(nextAuto ? `已同步本机天光 · ${st.timeText} ${st.phaseLabel}` : '已切换手动昼夜天光调节');
    });
  }

  document.querySelectorAll('[data-circadian-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const presetId = chip.getAttribute('data-circadian-preset');
      if (presetId) {
        circadianSky.selectPreset(presetId);
      }
    });
  });

  // 7. World Pill Glider & World Switching
  const updateWorldTabsGlider = (scrollIntoCenter = false, immediate = false) => {
    const activeTab = document.getElementById(`worldTab-${activeWorldId}`);
    const glider = document.getElementById('worldTabsGlider');
    const viewport = document.getElementById('worldTabsViewport');
    if (!activeTab || !glider) return;

    moveLens(glider, activeTab, immediate);
    if (scrollIntoCenter && viewport && viewport.scrollWidth > viewport.clientWidth + 4) {
      const targetScroll = Math.max(
        0,
        activeTab.offsetLeft - (viewport.clientWidth - activeTab.offsetWidth) * 0.5
      );
      if (immediate) {
        viewport.scrollLeft = targetScroll;
      } else {
        viewport.scrollTo({ left: targetScroll, behavior: worldRenderer.reducedMotion ? 'instant' : 'smooth' });
      }
    }
  };

  const setWorld = (worldId, options = {}) => {
    const scene = getWorldScene(worldId);
    activeWorldId = scene.id;
    document.body.dataset.world = scene.id;
    document.getElementById('zenTitle').textContent = scene.shortTitle;

    worldRenderer.setWorld(scene.id, { immediate: Boolean(options.immediate) });
    if (options.immediate) {
      worldRenderer.renderFrame();
    }
    if (!options.keepMix) {
      audioEngine.applySceneRecipe(scene.id, { durationSec: 1.6, immediate: Boolean(options.immediate) });
    }

    const titleEl = document.getElementById('activeWorldTitle');
    const subEl = document.getElementById('activeWorldSubtitle');
    if (titleEl) titleEl.textContent = scene.shortTitle;
    if (subEl) {
      subEl.textContent = WORLD_BAR_SUBTITLES[scene.id] || scene.subtitle;
      subEl.title = scene.subtitle;
    }

    document.querySelectorAll('.world-tab[data-world]').forEach((tab) => {
      tab.tabIndex = tab.dataset.world === scene.id ? 0 : -1;
      tab.setAttribute('aria-selected', String(tab.getAttribute('data-world') === scene.id));
    });

    updateWorldTabsGlider(true, Boolean(options.immediate));
    syncCircadianDom(circadianSky.getState(), false);
    if (harmoniaPad) harmoniaPad.syncHarmony();

    spatialRadar.syncFromAudioState(audioEngine.getState().channels, true);
    ritualDrawers.syncAudioControls();
    syncTimerDom();
    return scene;
  };

  document.querySelectorAll('.world-tab[data-world]').forEach((tab) => {
    tab.tabIndex = tab.dataset.world === activeWorldId ? 0 : -1;
    tab.addEventListener('click', () => {
      if (tab.dataset.world !== activeWorldId) setWorld(tab.dataset.world);
    });
    tab.addEventListener('keydown', e => {
      const tabs = [...document.querySelectorAll('.world-tab')];
      const index = tabs.indexOf(tab);
      const dest = { ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
      if (dest === undefined) return;
      e.preventDefault();
      tabs[dest].focus({ preventScroll: true });
      tabs[dest].click();
    });
  });

  // 8. Zero-Smear Optical Theme Switcher (曜石暗夜 ⇄ 晨雾凝脂)
  // Switches UI Liquid Glass theme cleanly while preserving active 24h Circadian Sky profile
  const applyThemeDom = (nextTheme, persist = true) => {
    const clean = normalizeThemeName(nextTheme);
    activeTheme = clean;
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.dataset.theme = clean;
    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, clean);
      } catch {
        // Ignore storage error
      }
    }
    void root.offsetWidth;

    const labelEl = document.getElementById('themeBtnLabel');
    const iconEl = document.getElementById('themeBtnIcon');
    if (labelEl) labelEl.textContent = clean === 'mist' ? '晨雾凝脂' : '曜石暗夜';
    const themeButton = document.getElementById('themeBtn');
    themeButton.title = clean === 'mist' ? '切换到曜石暗夜' : '切换到晨雾凝脂';
    themeButton.setAttribute('aria-label', themeButton.title);
    themeButton.setAttribute('aria-pressed', String(clean === 'mist'));
    if (iconEl) iconEl.innerHTML = clean === 'mist' ? SUN_ICON_SVG : MOON_ICON_SVG;

    worldRenderer.setCircadianProfile(circadianSky.getProfile(), true);
    worldRenderer.renderFrame();
    flowDial.setState({ theme: clean });
    spatialRadar.setTheme(clean);
    ritualDrawers.breathingRenderer.setTheme(clean);
    ritualDrawers.renderFitnessRings();

    requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
      updateWorldTabsGlider(false, true);
      ritualDrawers.refreshDockGlider();
    });
    return clean;
  };

  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = activeTheme === 'obsidian' ? 'mist' : 'obsidian';
      applyThemeDom(next, true);
    });
  }

  // 9. Focus Timer Controls
  const syncTimerDom = () => {
    const disp = document.getElementById('timerDisplay');
    const cap = document.getElementById('timerPhaseLabel');
    const btnLabel = document.getElementById('timerToggleLabel');
    const btnIcon = document.getElementById('timerToggleIcon');

    if (disp) disp.textContent = formatCountdown(timerState.remainingSec);
    const paused = !timerState.isRunning && timerState.remainingSec < timerState.durationMin * 60;
    document.getElementById('flowTimerPod').dataset.running = String(timerState.isRunning);
    if (cap) {
      cap.textContent = timerState.isRunning
        ? `${getWorldScene(activeWorldId).shortTitle} · 专注中`
        : paused ? '已暂停' : '拖动刻度环调时';
    }
    if (btnLabel) btnLabel.textContent = timerState.isRunning ? '暂停心流' : paused ? '继续心流' : '开始心流';
    if (btnIcon) btnIcon.innerHTML = timerState.isRunning ? PAUSE_BARS_SVG : PLAY_POLYGON_SVG;

    document.querySelectorAll('[data-preset-min]').forEach((chip) => {
      const val = Number(chip.getAttribute('data-preset-min'));
      chip.setAttribute('aria-pressed', String(val === timerState.durationMin));
    });

    flowDial.setState({
      durationMin: timerState.durationMin,
      remainingSec: timerState.remainingSec,
      isRunning: timerState.isRunning,
      theme: activeTheme,
    });
  };

  const setTimerMinutes = (mins) => {
    const clamped = Math.max(5, Math.min(120, Math.round(Number(mins) || 25)));
    timerState.durationMin = clamped;
    timerState.remainingSec = clamped * 60;
    timerState.isRunning = false;
    timerState.lastTickMs = null;
    syncTimerDom();
    return clamped;
  };

  const toggleTimer = () => {
    if (!timerState.isRunning && timerState.bowlEnabled) audioEngine.init();
    timerState.isRunning = !timerState.isRunning;
    timerState.lastTickMs = timerState.isRunning ? performance.now() : null;
    syncTimerDom();
    return timerState.isRunning;
  };

  const resetTimer = () => {
    timerState.isRunning = false;
    timerState.remainingSec = timerState.durationMin * 60;
    timerState.lastTickMs = null;
    syncTimerDom();
  };

  document.querySelectorAll('[data-preset-min]').forEach((chip) => {
    chip.addEventListener('click', () => {
      setTimerMinutes(Number(chip.getAttribute('data-preset-min')));
    });
  });

  const timerToggleBtn = document.getElementById('timerToggleBtn');
  const timerResetBtn = document.getElementById('timerResetBtn');
  const timerBowlBtn = document.getElementById('timerBowlBtn');

  if (timerToggleBtn) timerToggleBtn.addEventListener('click', toggleTimer);
  if (timerResetBtn) timerResetBtn.addEventListener('click', resetTimer);
  if (timerBowlBtn) {
    timerBowlBtn.addEventListener('click', () => {
      timerState.bowlEnabled = !timerState.bowlEnabled;
      timerBowlBtn.setAttribute('aria-pressed', String(timerState.bowlEnabled));
      if (timerState.bowlEnabled) {
        if (timerState.isRunning) audioEngine.init();
        if (audioEngine.isPlaying) {
          audioEngine.playCompletionBowl({ baseFreq: 256, gain: 0.34 });
        }
        showToast('已开启心流结束颂钵余韵');
      } else {
        showToast('已关闭心流颂钵提示');
      }
    });
  }

  // 10. Master Spatial Dock Audio Controls
  const toggleAudioPlayback = async (explicitFlag) => {
    if (sleepRitual.getState().completed && explicitFlag !== false) {
      sleepRitual.wake();
    }
    if (typeof explicitFlag === 'boolean') {
      if (explicitFlag) await audioEngine.play();
      else audioEngine.pause();
    } else {
      await audioEngine.togglePlay();
    }
    syncMasterAudioDom();
    return audioEngine.isPlaying;
  };

  const masterPlayBtn = document.getElementById('masterPlayBtn');
  const masterVolSlider = document.getElementById('masterVolumeSlider');
  const masterVolVal = document.getElementById('masterVolumeVal');
  const masterMuteBtn = document.getElementById('masterMuteBtn');
  const masterMuteIcon = document.getElementById('masterMuteIcon');
  const dockMoodBtn = document.getElementById('dockMoodBtn');

  if (masterPlayBtn) {
    masterPlayBtn.addEventListener('click', () => {
      toggleAudioPlayback();
    });
  }

  function syncVolume() {
    const vol = audioEngine.getMasterVolume();
    const pct = Math.round(vol * 100);
    isMasterMuted = vol === 0;
    if (!isMasterMuted) savedVolumeBeforeMute = vol;
    masterVolSlider.value = String(pct);
    masterVolSlider.style.setProperty('--fill', pct + '%');
    masterVolVal.textContent = pct + '%';
    masterMuteBtn.setAttribute('aria-pressed', String(isMasterMuted));
    masterMuteBtn.title = isMasterMuted ? '恢复音量' : '静音';
    masterMuteIcon.innerHTML = isMasterMuted ? SPEAKER_MUTE_SVG : SPEAKER_ON_SVG;
  }
  masterVolSlider.addEventListener('input', () => {
    audioEngine.setMasterVolume(Number(masterVolSlider.value) / 100);
    syncVolume();
  });
  masterMuteBtn.addEventListener('click', () => {
    audioEngine.setMasterVolume(isMasterMuted ? savedVolumeBeforeMute : 0);
    syncVolume();
  });
  syncVolume();

  function loadMix(idOrPayload) {
    const mix = audioEngine.loadCustomMix(idOrPayload, { immediate: true });
    if (!mix) return;
    setWorld(mix.sceneId, { immediate: true, keepMix: true });
    syncVolume();
  }

  if (dockMoodBtn) {
    dockMoodBtn.addEventListener('click', () => {
      const cur = audioEngine.getState().composerMood;
      const idx = COMPOSER_MOOD_IDS.indexOf(cur);
      const nextMood = COMPOSER_MOOD_IDS[(idx + 1) % COMPOSER_MOOD_IDS.length];
      audioEngine.setComposerMood(nextMood);
      ritualDrawers.syncAudioControls();
      harmoniaPad.syncHarmony();
      const meta = COMPOSER_MOOD_MAP[nextMood];
      showToast(`音乐心境 · ${meta.shortLabel}`);
    });
  }

  // 11. Spotlight Command Palette 2.0 & Zen Cinema Mode
  const spotlightZen = new SpotlightZenController({
    onSelectWorld: (id) => setWorld(id),
    onToggleHarmonia: () => {
      if (spotlightZen.isZen) spotlightZen.setZen(false);
      harmoniaPad.toggleOpen();
    },
    onCloseHarmonia: () => {
      if (harmoniaPad.isOpen) harmoniaPad.setOpen(false);
    },
    onSelectHarmoniaVoice: (voiceId) => {
      if (spotlightZen.isZen) spotlightZen.setZen(false);
      harmoniaPad.setOpen(true);
      harmoniaPad.setVoice(voiceId, { announce: true });
    },
    onSelectCircadianPreset: (presetId) => {
      const st = circadianSky.selectPreset(presetId);
      showToast(`昼夜天光 · ${st.phaseLabel} (${st.timeText})`);
    },
    onSetCircadianAuto: (flag) => {
      const st = circadianSky.setAutoMode(flag);
      showToast(flag ? `已同步本机天光 · ${st.timeText}` : '已切换手动天光');
    },
    onSelectSleepPreset: (presetVal) => setSleepRitual(presetVal, { announce: true }),
    onSelectComposerMood: (moodId) => {
      audioEngine.setComposerMood(moodId);
      ritualDrawers.syncAudioControls();
      harmoniaPad.syncHarmony();
    },
    onSelectBinaural: (modeId) => {
      audioEngine.setBinauralMode(modeId);
      ritualDrawers.syncAudioControls();
    },
    onSetTimerPreset: (mins) => setTimerMinutes(mins),
    onToggleTimer: () => toggleTimer(),
    onSelectBreathPattern: (patId) => ritualDrawers.setBreathPattern(patId),
    onOpenDrawer: drawerId => {
      if (drawerId && spotlightZen.isZen) spotlightZen.setZen(false);
      ritualDrawers.openDrawer(drawerId);
    },
    onOpenPostcard: () => ritualDrawers.openPostcardModal(document.getElementById('postcardBtn')),
    onToggleTheme: () => applyThemeDom(activeTheme === 'obsidian' ? 'mist' : 'obsidian', true),
    onToggleAudio: () => toggleAudioPlayback(),
    listCustomMixes: () => audioEngine.listCustomMixes(),
    loadCustomMix: loadMix,
    showToast,
  });

  bindSceneView({
    photos, worldCanvas, setWorld, getWorld: () => activeWorldId,
    onFold: folded => { worldRenderer.folded = folded; },
    toggleAudio: () => toggleAudioPlayback(),
  });

  // 12. Living Background Canvas Interactive Ripples, Parallax & Fluid Stardust Trail
  if (worldCanvas) {
    let lastDragRippleMs = 0;
    worldCanvas.addEventListener('pointermove', (e) => {
      if (spotlightZen.isZen) return;
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      worldRenderer.setPointer(nx, ny);
      stardustRenderer.recordPointer(nx, ny, getWorldScene(activeWorldId).palette);
      if (e.buttons === 1 && performance.now() - lastDragRippleMs > 110) {
        lastDragRippleMs = performance.now();
        worldRenderer.addRipple(nx, ny, 0.55);
      }
    });

    worldCanvas.addEventListener('pointerdown', (e) => {
      if (spotlightZen.isZen) return;
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      worldRenderer.addRipple(nx, ny, 1.0);
      stardustRenderer.recordPointer(nx, ny, getWorldScene(activeWorldId).palette);
      audioEngine.triggerInteractionRipple(nx, ny, 0.86);
      if (ritualDrawers.activeDrawerId) {
        ritualDrawers.openDrawer(null);
      }
    });
  }

  // 13. Resize & Reduced-Motion Synchronization
  const handleResize = () => {
    worldRenderer.resize();
    stardustRenderer.resize();
    updateWorldTabsGlider(true, true);
    ritualDrawers.refreshDockGlider();
    if (isMobileViewport() && harmoniaPad.isOpen && ritualDrawers.activeDrawerId) {
      ritualDrawers.openDrawer(null, { fromMobileExclusion: true });
    }
    syncSurfaces();
    if (ritualDrawers.activeDrawerId === 'mixerDrawer') {
      spatialRadar.render(performance.now(), audioEngine.getState().channels, audioEngine.getAudioReactiveState());
    }
    if (ritualDrawers.activeDrawerId === 'statsDrawer') {
      ritualDrawers.renderFitnessRings();
    }
  };
  window.addEventListener('resize', handleResize);

  if (typeof window.matchMedia === 'function') {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      mq.addEventListener('change', (ev) => {
        worldRenderer.setReducedMotion(ev.matches);
        stardustRenderer.setReducedMotion(ev.matches);
        ritualDrawers.breathingRenderer.setReducedMotion(ev.matches);
      });
    } catch {
      // Safe fallback
    }
  }

  // 14. Initial Paint & Unified 60fps Choreography Loop
  const initSubEl = document.getElementById('activeWorldSubtitle');
  if (initSubEl) {
    initSubEl.title = getWorldScene(activeWorldId).subtitle;
  }
  applyThemeDom(activeTheme, false);
  syncCircadianDom(circadianSky.getState(), true);
  syncSleepRitualDom(sleepRitual.getState());
  syncTimerDom();
  syncMasterAudioDom();
  if (/Mac|iPhone|iPad/.test(navigator.platform)) document.getElementById('cmdKeyHint').textContent = '⌘ K';
  for (const btn of document.querySelectorAll('.util-btn:not([title])')) btn.title = btn.getAttribute('aria-label');
  syncSurfaces();
  bindGlass();
  bindSheets(() => ritualDrawers.openDrawer(null));
  bindRecipes({
    snapshot: () => ({
      state: audioEngine.getState(), sky: circadianSky.getState(), title: getWorldScene(activeWorldId).shortTitle,
    }),
    apply: ({ mix, minutes, voice }) => {
      loadMix({ ...mix, masterVolume: audioEngine.getMasterVolume() });
      circadianSky.setMinutes(minutes);
      harmoniaPad.setVoice(voice);
      showToast('已载入配方 · ' + getWorldScene(activeWorldId).shortTitle + ' · ' + circadianSky.getState().timeText);
    },
    announce: showToast,
  });
  worldRenderer.start();

  // Keep circadian auto-clock synchronized every 20 seconds when in 'auto' mode
  setInterval(() => {
    ritualDrawers.refreshDay();
    if (circadianSky.getState().autoMode) {
      circadianSky.syncClock();
    }
  }, 20000);

  function tickFocus(nowMs) {
    if (timerState.isRunning) {
      const timerDt = timerState.lastTickMs === null ? 0 : Math.max(0, (nowMs - timerState.lastTickMs) / 1000);
      timerState.lastTickMs = nowMs;
      timerState.remainingSec = Math.max(0, timerState.remainingSec - timerDt);
      const disp = document.getElementById('timerDisplay');
      if (disp && disp.textContent !== formatCountdown(timerState.remainingSec)) disp.textContent = formatCountdown(timerState.remainingSec);

      if (timerState.remainingSec <= 0) {
        timerState.isRunning = false;
        timerState.lastTickMs = null;
        ritualDrawers.recordCompletedFocusSession(timerState.durationMin, activeWorldId);
        if (timerState.bowlEnabled) {
          audioEngine.playCompletionBowl({ baseFreq: 256, gain: 0.44 });
        }
        timerState.remainingSec = timerState.durationMin * 60;
        syncTimerDom();
        showToast(!ritualDrawers.statsPersisted ? '已完成 · 记录暂存在此页面' : `圆满完成 ${timerState.durationMin} 分钟心流时刻`);
      }
    }
  }

  function tickSleep(nowMs) {
    if (!sleepRitual.getState().active) return;
    const elapsed = (nowMs - sleepTickMs) / 1000;
    if (elapsed <= 0) return;
    sleepTickMs = nowMs;
    sleepRitual.step(elapsed);
  }
  // Hidden tabs suspend animation frames. Timers still account for wall time on resume.
  function catchUp() {
    const now = performance.now();
    tickSleep(now);
    tickFocus(now);
    ritualDrawers.refreshDay();
  }
  document.addEventListener('visibilitychange', catchUp);
  setInterval(() => { if (document.hidden) catchUp(); }, 1000);

  let lastFrameMs = null;

  const stepAppFrame = (nowMs) => {
    const dtSec = lastFrameMs === null
      ? 1 / 60
      : Math.max(0.001, Math.min(0.08, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    worldRenderer.immersive = spotlightZen.isZen;
    audioEngine.stepCrossfade(nowMs);
    const reactive = audioEngine.getAudioReactiveState(nowMs);
    worldRenderer.setAudioReactive(reactive);

    // Step 60fps Fluid Stardust Overlay
    stardustRenderer.stepAndRender(dtSec);

    // Step Exponential Sleep Fade-Out Ritual
    tickSleep(performance.now());
    tickFocus(performance.now());

    flowDial.setState({
      durationMin: timerState.durationMin,
      remainingSec: timerState.remainingSec,
      isRunning: timerState.isRunning,
      theme: activeTheme,
    });
    flowDial.render(nowMs, reactive);
    dockWave.render(reactive, audioEngine.isPlaying);

    if (ritualDrawers.activeDrawerId === 'mixerDrawer') {
      spatialRadar.render(nowMs, audioEngine.getState().channels, reactive);
    }

    requestAnimationFrame(stepAppFrame);
  };

  requestAnimationFrame((t) => {
    updateWorldTabsGlider(false);
    stepAppFrame(t);
  });

  // 15. Deterministic E2E Inspection & Control Contract (window.__AURASPHERE__ v2.0.0)
  const api = {
    version: APP_VERSION,
    worlds: WORLD_SCENE_IDS,
    getState() {
      const audioSnap = audioEngine.getState();
      const breathSnap = ritualDrawers.breathingRenderer.getState();
      const harmoniaSnap = audioEngine.getHarmoniaState();
      return {
        version: APP_VERSION,
        worldId: activeWorldId,
        worldTitle: getWorldScene(activeWorldId).title,
        theme: activeTheme,
        zen: spotlightZen.isZen,
        spotlightOpen: spotlightZen.isSpotlightOpen(),
        postcardOpen: Boolean(document.getElementById('postcardModal')?.open),
        activeDrawer: ritualDrawers.activeDrawerId,
        isPlaying: audioEngine.isPlaying,
        masterVolume: audioEngine.getMasterVolume(),
        sleepVolumeMultiplier: audioEngine.getSleepVolumeMultiplier(),
        effectiveMasterVolume: audioSnap.effectiveMasterVolume,
        composerMood: audioSnap.composerMood,
        composerLevel: audioSnap.composerLevel,
        binauralMode: audioSnap.binauralMode,
        channels: audioEngine.getChannelStates(),
        customMixesCount: audioEngine.listCustomMixes().length,
        harmonia: {
          open: harmoniaPad.isOpen,
          strumCount: harmoniaPad.strumCount,
          ...harmoniaSnap,
        },
        circadian: circadianSky.getState(),
        sleepRitual: sleepRitual.getState(),
        stardust: stardustRenderer.getState(),
        timer: {
          durationMin: timerState.durationMin,
          remainingSec: Number(timerState.remainingSec.toFixed(2)),
          display: formatCountdown(timerState.remainingSec),
          isRunning: timerState.isRunning,
          bowlEnabled: timerState.bowlEnabled,
        },
        breathing: {
          patternId: ritualDrawers.breathingRenderer.patternId,
          isRunning: ritualDrawers.breathingRenderer.isRunning,
          bowlCue: ritualDrawers.breathBowlCue,
          phase: breathSnap.phase,
          phaseLabel: breathSnap.phaseLabel,
          secondsLeft: Number(breathSnap.secondsLeft.toFixed(2)),
        },
        journal: {
          count: ritualDrawers.capsules.length,
          capsules: ritualDrawers.capsules.map((c) => ({ ...c })),
        },
        stats: {
          todayMinutes: ritualDrawers.stats.todayMinutes,
          goalMinutes: ritualDrawers.stats.goalMinutes,
          streakDays: ritualDrawers.stats.streakDays,
          completedSessions: ritualDrawers.stats.completedSessions,
        },
        worldEngine: worldRenderer.getState(),
        radarLayout: spatialRadar.getLayoutSnapshot(),
      };
    },
    setWorld(id, opts = { immediate: true }) {
      return setWorld(id, opts);
    },
    setTheme(theme) {
      return applyThemeDom(theme, true);
    },
    openDrawer(id) {
      return ritualDrawers.openDrawer(id);
    },
    setZen(flag) {
      return spotlightZen.setZen(flag);
    },
    openSpotlight(flag = true) {
      if (flag) spotlightZen.openSpotlight();
      else spotlightZen.closeSpotlight();
      return spotlightZen.isSpotlightOpen();
    },
    setHarmoniaOpen(flag = true) {
      return harmoniaPad.setOpen(flag);
    },
    playHarmonia(indexOrKey = 0, opts = {}) {
      const evt = audioEngine.triggerHarmoniaString(indexOrKey, opts);
      worldRenderer.renderFrame();
      stardustRenderer.stepAndRender(0);
      return evt;
    },
    setHarmoniaVoice(voiceId) {
      if (HARMONIA_VOICE_MAP[voiceId]) {
        return harmoniaPad.setVoice(voiceId);
      }
      return audioEngine.harmoniaVoice;
    },
    setCircadianMinutes(mins) {
      return circadianSky.setMinutes(mins);
    },
    setCircadianPreset(presetId) {
      return circadianSky.selectPreset(presetId);
    },
    setCircadianAuto(flag = true) {
      return circadianSky.setAutoMode(flag);
    },
    setSleepRitual(minutesOrOff) {
      return setSleepRitual(minutesOrOff, { announce: false });
    },
    advanceSleepForTest(seconds) {
      const st = sleepRitual.advanceForTest(seconds);
      worldRenderer.renderFrame();
      return st;
    },
    wakeFromSleep() {
      return sleepRitual.wake();
    },
    traceStardust(points) {
      const defaultArc = [
        [0.18, 0.62],
        [0.26, 0.56],
        [0.35, 0.48],
        [0.46, 0.42],
        [0.57, 0.39],
        [0.68, 0.44],
        [0.77, 0.51],
        [0.84, 0.46],
      ];
      const seq = Array.isArray(points) && points.length > 0 ? points : defaultArc;
      const pal = getWorldScene(activeWorldId).palette;
      for (const pt of seq) {
        const nx = Array.isArray(pt) ? pt[0] : pt.x;
        const ny = Array.isArray(pt) ? pt[1] : pt.y;
        stardustRenderer.recordPointer(nx, ny, pal);
      }
      stardustRenderer.stepAndRender(1 / 60);
      return stardustRenderer.getState();
    },
    generatePostcard(overrides = {}) {
      const res = ritualDrawers.generatePostcard(overrides);
      return {
        width: res.width,
        height: res.height,
        filename: res.filename,
        dataUrlLength: res.dataUrl ? res.dataUrl.length : 0,
        dataUrlPrefix: res.dataUrl ? res.dataUrl.slice(0, 32) : '',
        dataUrl: res.dataUrl,
        meta: res.meta,
      };
    },
    openPostcardModal(overrides = {}) {
      const res = ritualDrawers.openPostcardModal(null, overrides);
      return res ? { width: res.width, height: res.height, dataUrlLength: res.dataUrl.length, meta: res.meta } : null;
    },
    closePostcardModal() {
      ritualDrawers.closePostcardModal();
    },
    toggleAudio(flag) {
      return toggleAudioPlayback(flag);
    },
    setTimerMinutes(mins) {
      return setTimerMinutes(mins);
    },
    toggleTimer() {
      return toggleTimer();
    },
    completeTimerNowForTest() {
      timerState.isRunning = true;
      timerState.lastTickMs = performance.now() - (timerState.remainingSec + 1) * 1000;
      tickFocus(performance.now());
      return this.getState().stats;
    },
    setChannelPosition(id, x, y) {
      audioEngine.setChannelPosition(id, x, y);
      spatialRadar.syncFromAudioState(audioEngine.getState().channels, true);
      if (ritualDrawers.activeDrawerId === 'mixerDrawer') {
        spatialRadar.render(performance.now(), audioEngine.getState().channels, audioEngine.getAudioReactiveState());
      }
      return audioEngine.getState().channels[id];
    },
    setChannelLevel(id, level) {
      audioEngine.setChannelLevel(id, level);
      ritualDrawers.syncAudioControls();
      return audioEngine.getState().channels[id];
    },
    setComposerMood(moodId) {
      audioEngine.setComposerMood(moodId);
      ritualDrawers.syncAudioControls();
      harmoniaPad.syncHarmony();
      return audioEngine.getState().composerMood;
    },
    setBinauralMode(modeId) {
      audioEngine.setBinauralMode(modeId);
      ritualDrawers.syncAudioControls();
      return audioEngine.getState().binauralMode;
    },
    setBreathPattern(patternId) {
      ritualDrawers.setBreathPattern(patternId);
      return ritualDrawers.breathingRenderer.patternId;
    },
    addThoughtCapsule(text, mood = '澄明') {
      return ritualDrawers.addCapsule(text, mood);
    },
    dropRipple(nx = 0.5, ny = 0.5, strength = 1.0) {
      worldRenderer.addRipple(nx, ny, strength);
      audioEngine.triggerInteractionRipple(nx, ny, strength);
      return worldRenderer.getState().activeRipples;
    },
  };

  window.__AURASPHERE__ = api;
  return api;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuraSphereApp, { once: true });
} else {
  initAuraSphereApp();
}
