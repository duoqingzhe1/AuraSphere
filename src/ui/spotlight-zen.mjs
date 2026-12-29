/**
 * AuraSphere · 灵境 2.0 — ⌘K / Ctrl+K Spotlight Command Palette & Z-Key Zen Cinema Mode
 * Integrates 6 living worlds, Harmonia 8-string spatial instrument & 3 voices,
 * 24h circadian sky presets, 15/30/60m exponential sleep fade-out ritual, and 1-press Escape dismissal.
 */

import { syncSurfaces } from './surfaces.mjs';
import { BINAURAL_MODES, COMPOSER_MOODS } from '../audio/generative-composer.mjs';
import { HARMONIA_VOICES } from '../audio/harmonia-instrument.mjs';
import { BREATH_PATTERNS } from '../worlds/breathing-geometry.mjs';
import { CIRCADIAN_PRESETS } from '../worlds/circadian-sky.mjs';
import { WORLD_SCENES } from '../worlds/webgl-scenes.mjs';

const CMD_ICONS = Object.freeze({
  world: '<circle cx="12" cy="12" r="8.5"/><path d="M4.2 12H19.8M12 3.5C15.2 7 15.2 17 12 20.5C8.8 17 8.8 7 12 3.5Z"/>',
  harmonia: '<path d="M5 4v16M9.5 6v12M14 5v14M18.5 7v10"/><circle cx="9.5" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  circadian: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5"/>',
  sleep: '<path d="M19 14.5A7 7 0 0 1 9.5 5a7 7 0 1 0 9.5 9.5z"/><path d="M16.5 4.5v3M15 6h3"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  wave: '<path d="M3 12c2.5-5 5 5 7.5 0s5 5 7.5 0 2.5-2.5 3-2.5"/>',
  timer: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.8M9.5 3.5h5"/>',
  breath: '<circle cx="12" cy="9" r="3.8"/><circle cx="15" cy="12" r="3.8"/><circle cx="12" cy="15" r="3.8"/><circle cx="9" cy="12" r="3.8"/>',
  zen: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>',
  theme: '<path d="M20 14.5A7.5 7.5 0 0 1 9.5 4a7.5 7.5 0 1 0 10.5 10.5z"/>',
  mix: '<circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/>',
  postcard: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M4.5 17l4.8-4.2 3.5 3 3.2-2.6 4 3.8"/>',
});

export class SpotlightZenController {
  constructor({
    onSelectWorld,
    onToggleHarmonia,
    onCloseHarmonia,
    onSelectHarmoniaVoice,
    onSelectCircadianPreset,
    onSetCircadianAuto,
    onSelectSleepPreset,
    onSelectComposerMood,
    onSelectBinaural,
    onSetTimerPreset,
    onToggleTimer,
    onSelectBreathPattern,
    onOpenDrawer,
    onOpenPostcard,
    onToggleTheme,
    onToggleAudio,
    listCustomMixes,
    loadCustomMix,
    showToast,
  } = {}) {
    this.onSelectWorld = onSelectWorld;
    this.onToggleHarmonia = onToggleHarmonia;
    this.onCloseHarmonia = onCloseHarmonia;
    this.onSelectHarmoniaVoice = onSelectHarmoniaVoice;
    this.onSelectCircadianPreset = onSelectCircadianPreset;
    this.onSetCircadianAuto = onSetCircadianAuto;
    this.onSelectSleepPreset = onSelectSleepPreset;
    this.onSelectComposerMood = onSelectComposerMood;
    this.onSelectBinaural = onSelectBinaural;
    this.onSetTimerPreset = onSetTimerPreset;
    this.onToggleTimer = onToggleTimer;
    this.onSelectBreathPattern = onSelectBreathPattern;
    this.onOpenDrawer = onOpenDrawer;
    this.onOpenPostcard = onOpenPostcard;
    this.onToggleTheme = onToggleTheme;
    this.onToggleAudio = onToggleAudio;
    this.listCustomMixes = listCustomMixes;
    this.loadCustomMix = loadCustomMix;
    this.showToast = typeof showToast === 'function' ? showToast : () => {};

    this.isZen = false;
    this.selectedIndex = 0;
    this.filteredCommands = [];
    this._lastFocusBeforeCmd = null;
    this._lastFocusBeforeZen = null;

    this.modal = document.getElementById('cmdModal');
    this.input = document.getElementById('cmdInput');
    this.listEl = document.getElementById('cmdList');

    this._bindEvents();
  }

  _buildCatalog() {
    const items = [];

    items.push({
      id: 'harmonia-toggle',
      icon: 'harmonia',
      title: '展开 / 收起 8 弦灵境琴垫 (快捷键 P / 键盘 A–K 弹奏)',
      category: '灵境琴垫',
      keywords: 'harmonia pad instrument harp 灵境 琴垫 八弦 抚弦 p',
      run: () => this.onToggleHarmonia && this.onToggleHarmonia(),
    });

    for (const v of HARMONIA_VOICES) {
      const uiShort = v.id === 'crystal-harp' ? '琉璃琴' : v.id === 'felt-piano' ? '毛毡琴' : '暖电钢';
      items.push({
        id: `harmonia-voice-${v.id}`,
        icon: 'harmonia',
        title: `灵境琴垫音色 · ${v.label}`,
        category: '琴垫音色',
        keywords: `${uiShort} ${v.shortLabel} ${v.nameZh} ${v.nameEn} harmonia voice 音色 琴垫`,
        run: () => this.onSelectHarmoniaVoice && this.onSelectHarmoniaVoice(v.id),
      });
    }

    for (const cp of CIRCADIAN_PRESETS) {
      items.push({
        id: `circadian-${cp.id}`,
        icon: 'circadian',
        title: `切换昼夜天光 · ${cp.label} (${cp.timeText})`,
        category: '昼夜天光',
        keywords: `${cp.label} ${cp.timeText} ${cp.id} ${cp.greetingPrefix} circadian sky 天光 昼夜 色温`,
        run: () => this.onSelectCircadianPreset && this.onSelectCircadianPreset(cp.id),
      });
    }

    items.push({
      id: 'circadian-auto',
      icon: 'circadian',
      title: '昼夜天光 · 同步本机实时时间',
      category: '昼夜天光',
      keywords: 'circadian auto live clock 实时 本机 时间 天光 同步',
      run: () => this.onSetCircadianAuto && this.onSetCircadianAuto(true),
    });

    for (const mins of [15, 30, 60]) {
      items.push({
        id: `sleep-${mins}`,
        icon: 'sleep',
        title: `开启渐隐助眠仪式 · ${mins} 分钟音画柔和渐隐`,
        category: '渐隐助眠',
        keywords: `sleep fade ritual ${mins}m ${mins}分钟 渐隐 助眠 安眠`,
        run: () => this.onSelectSleepPreset && this.onSelectSleepPreset(mins),
      });
    }

    items.push({
      id: 'sleep-off',
      icon: 'sleep',
      title: '关闭渐隐助眠仪式 · 恢复完整明度与音量',
      category: '渐隐助眠',
      keywords: 'sleep off wake cancel 关闭 助眠 唤醒',
      run: () => this.onSelectSleepPreset && this.onSelectSleepPreset('off'),
    });

    for (const w of WORLD_SCENES) {
      items.push({
        id: `world-${w.id}`,
        icon: 'world',
        title: `切换光影世界 · ${w.title}`,
        category: '光影世界',
        keywords: `${w.shortTitle} ${w.title} ${w.enTitle} ${w.moodTag} world scene`,
        run: () => this.onSelectWorld && this.onSelectWorld(w.id),
      });
    }

    for (const m of COMPOSER_MOODS) {
      items.push({
        id: `mood-${m.id}`,
        icon: 'music',
        title: `生成式音乐心境 · ${m.label}`,
        category: '钢琴心境',
        keywords: `${m.shortLabel} ${m.label} ${m.description} piano music mood`,
        run: () => this.onSelectComposerMood && this.onSelectComposerMood(m.id),
      });
    }

    for (const b of BINAURAL_MODES) {
      items.push({
        id: `binaural-${b.id}`,
        icon: 'wave',
        title: `双耳心流波 · ${b.label}`,
        category: '心流脑波',
        keywords: `${b.shortLabel} ${b.label} ${b.beatHz}hz binaural wave`,
        run: () => this.onSelectBinaural && this.onSelectBinaural(b.id),
      });
    }

    for (const mins of [25, 45, 15, 60, 90]) {
      const tag = mins === 25 ? '25m 心流专注' : mins === 45 ? '45m 深度潜航' : mins === 15 ? '15m 静心小憩' : `${mins}m 长程沉浸`;
      items.push({
        id: `timer-${mins}`,
        icon: 'timer',
        title: `设定心流计时 · ${tag}`,
        category: '专注计时',
        keywords: `${mins}m ${mins}分钟 timer focus pomodoro 心流`,
        run: () => this.onSetTimerPreset && this.onSetTimerPreset(mins),
      });
    }

    items.push({
      id: 'timer-toggle',
      icon: 'timer',
      title: '开始 / 暂停当前心流倒计时',
      category: '专注计时',
      keywords: 'start pause timer 开始 暂停 计时',
      run: () => this.onToggleTimer && this.onToggleTimer(),
    });

    for (const bp of BREATH_PATTERNS) {
      items.push({
        id: `breath-${bp.id}`,
        icon: 'breath',
        title: `开启呼吸共振 · ${bp.title} (${bp.subtitle})`,
        category: '呼吸共振',
        keywords: `${bp.shortLabel} ${bp.title} breath 呼吸 冥想 助眠 减压`,
        run: () => {
          if (this.onSelectBreathPattern) this.onSelectBreathPattern(bp.id);
          if (this.onOpenDrawer) this.onOpenDrawer('breathDrawer');
        },
      });
    }

    if (typeof this.listCustomMixes === 'function') {
      const mixes = this.listCustomMixes() || [];
      for (const mx of mixes) {
        items.push({
          id: `mix-${mx.id}`,
          icon: 'mix',
          title: `载入私藏混音星图 · ${mx.name}`,
          category: '私藏混音',
          keywords: `${mx.name} custom mix 混音 星图`,
          run: () => this.loadCustomMix && this.loadCustomMix(mx.id),
        });
      }
    }

    items.push(
      {
        id: 'act-audio-toggle',
        icon: 'music',
        title: '播放 / 暂停空间声景主引擎',
        category: '快捷控制',
        keywords: 'play pause sound audio 播放 暂停 声景',
        run: () => this.onToggleAudio && this.onToggleAudio(),
      },
      {
        id: 'act-drawer-mixer',
        icon: 'mix',
        title: '展开 360° 空间混音星图',
        category: '空间抽屉',
        keywords: 'mixer radar 混音 星图 声场',
        run: () => this.onOpenDrawer && this.onOpenDrawer('mixerDrawer'),
      },
      {
        id: 'act-share',
        icon: 'mix',
        title: '分享或载入混音配方',
        category: '混音星图',
        keywords: 'recipe share link 配方 离线码 分享 导入 链接',
        run: () => {
          this.onOpenDrawer('mixerDrawer');
          document.getElementById('shareMixBtn').click();
        },
      },
      {
        id: 'act-stats',
        icon: 'world',
        title: '查看今日心流与收藏',
        category: '空间抽屉',
        keywords: 'stats history 今日 心流 收藏',
        run: () => this.onOpenDrawer('statsDrawer'),
      },
      {
        id: 'act-drawer-journal',
        icon: 'postcard',
        title: '展开本地灵感胶囊手札',
        category: '空间抽屉',
        keywords: 'journal capsule note 灵感 胶囊 笔记',
        run: () => this.onOpenDrawer && this.onOpenDrawer('journalDrawer'),
      },
      {
        id: 'act-postcard',
        icon: 'postcard',
        title: '生成 1600×1000 典藏声音明信片 2.0 (.png)',
        category: '分享典藏',
        keywords: 'postcard poster png 声音 明信片 海报',
        run: () => this.onOpenPostcard && this.onOpenPostcard(),
      },
      {
        id: 'act-zen',
        icon: 'zen',
        title: '切换沉浸无界影院模式 (快捷键 Z)',
        category: '空间视图',
        keywords: 'zen cinema fullscreen 沉浸 无界 全屏 z',
        run: () => this.setZen(!this.isZen),
      },
      {
        id: 'act-theme',
        icon: 'theme',
        title: '切换曜石暗夜 / 晨雾凝脂光学主题',
        category: '光学主题',
        keywords: 'theme dark light obsidian mist 曜石 暗夜 晨雾 凝脂 主题',
        run: () => this.onToggleTheme && this.onToggleTheme(),
      }
    );

    return items;
  }

  _bindEvents() {
    const cmdBtn = document.getElementById('cmdBtn');
    document.getElementById('closeCmdBtn').addEventListener('click', () => this.closeSpotlight());
    const zenBtn = document.getElementById('zenBtn');
    const zenExitBtn = document.getElementById('zenExitBtn');

    if (cmdBtn) {
      cmdBtn.addEventListener('click', () => this.openSpotlight(cmdBtn));
    }
    if (zenBtn) {
      zenBtn.addEventListener('click', () => {
        this._lastFocusBeforeZen = zenBtn;
        this.setZen(!this.isZen);
      });
    }
    if (zenExitBtn) {
      zenExitBtn.addEventListener('click', () => this.setZen(false));
    }

    if (this.input) {
      this.input.addEventListener('input', () => {
        this.selectedIndex = 0;
        this._filterAndRender(this.input.value);
      });

      this.input.addEventListener('keydown', (e) => {
        if (e.isComposing) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          this.closeSpotlight();
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (this.filteredCommands.length > 0) {
            this.selectedIndex = (this.selectedIndex + 1) % this.filteredCommands.length;
            this._updateActiveHighlight();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (this.filteredCommands.length > 0) {
            this.selectedIndex = (this.selectedIndex - 1 + this.filteredCommands.length) % this.filteredCommands.length;
            this._updateActiveHighlight();
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = this.filteredCommands[this.selectedIndex];
          if (chosen) {
            this.closeSpotlight({ restoreFocus: false });
            chosen.run();
          }
        }
      });
    }

    if (this.modal) {
      this.modal.addEventListener('cancel', (e) => {
        e.preventDefault();
        this.closeSpotlight();
      });
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) {
          this.closeSpotlight();
        }
      });
    }

    // Global keyboard shortcuts: Cmd/Ctrl+K, Z for Zen Cinema, Escape to exit Zen or close drawers/pad
    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]:not(#cmdModal)')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.isSpotlightOpen()) {
          this.closeSpotlight();
        } else {
          this.openSpotlight(document.activeElement);
        }
        return;
      }

      if (this.isSpotlightOpen()) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeSpotlight();
        }
        return;
      }

      const postcardModal = document.getElementById('postcardModal');
      if (postcardModal && postcardModal.open) return;

      const tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase();
      const inEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(e.target && e.target.isContentEditable);

      if (e.key === 'Escape') {
        if (this.isZen) {
          e.preventDefault();
          this.setZen(false);
          return;
        }
        if (this.onOpenDrawer && document.body.dataset.hasDrawer === 'true') {
          this.onOpenDrawer(null);
          return;
        }
        if (this.onCloseHarmonia) {
          this.onCloseHarmonia();
        }
        return;
      }

      if (!inEditable && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (!this.isZen) {
          this._lastFocusBeforeZen = document.activeElement;
        }
        this.setZen(!this.isZen);
      }
    });
  }

  isSpotlightOpen() {
    return Boolean(this.modal && (this.modal.open || this.modal.hasAttribute('open')));
  }

  openSpotlight(triggerEl = null) {
    if (!this.modal) return;
    this._lastFocusBeforeCmd = triggerEl || document.activeElement;
    if (this.input) this.input.value = '';
    this.selectedIndex = 0;
    this._filterAndRender('');

    if (!this.modal.open && typeof this.modal.showModal === 'function') {
      this.modal.showModal();
    } else {
      this.modal.setAttribute('open', '');
    }
    if (this.input) {
      this.input.focus();
    }
  }

  closeSpotlight({ restoreFocus = true } = {}) {
    if (!this.modal) return;
    if (this.modal.open && typeof this.modal.close === 'function') {
      this.modal.close();
    } else {
      this.modal.removeAttribute('open');
    }
    if (restoreFocus && this._lastFocusBeforeCmd && typeof this._lastFocusBeforeCmd.focus === 'function') {
      this._lastFocusBeforeCmd.focus();
    }
  }

  _filterAndRender(query) {
    if (!this.listEl) return;
    const catalog = this._buildCatalog();
    const tokens = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);

    this.filteredCommands = tokens.length === 0
      ? catalog
      : catalog.filter((item) => {
          const hay = `${item.title} ${item.category} ${item.keywords}`.toLowerCase();
          return tokens.every((t) => hay.includes(t));
        });

    this.listEl.innerHTML = '';
    if (this.filteredCommands.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'saved-row-sub';
      empty.style.padding = '14px';
      empty.textContent = '未找到匹配指令，试试输入「琴垫」「琉璃琴」「暮金」「助眠」或「极光」';
      this.listEl.appendChild(empty);
      return;
    }

    this.selectedIndex = Math.min(this.selectedIndex, this.filteredCommands.length - 1);

    this.filteredCommands.forEach((cmd, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-item';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(idx === this.selectedIndex));
      btn.dataset.cmdIndex = String(idx);
      btn.tabIndex = -1;
      btn.id = 'cmdOption-' + idx;
      if (idx === this.selectedIndex) this.input.setAttribute('aria-activedescendant', btn.id);

      const svgPath = CMD_ICONS[cmd.icon] || CMD_ICONS.world;
      btn.innerHTML = `
        <span class="cmd-item-left">
          <svg class="svg-icon svg-icon-sm" viewBox="0 0 24 24" aria-hidden="true">${svgPath}</svg>
          <span class="cmd-item-title"></span>
        </span>
        <span class="cmd-item-cat"></span>
      `;
      btn.querySelector('.cmd-item-title').textContent = cmd.title;
      btn.querySelector('.cmd-item-cat').textContent = cmd.category;

      btn.addEventListener('click', () => {
        this.closeSpotlight({ restoreFocus: false });
        cmd.run();
      });

      this.listEl.appendChild(btn);
    });
  }

  _updateActiveHighlight() {
    if (!this.listEl) return;
    const buttons = this.listEl.querySelectorAll('.cmd-item');
    buttons.forEach((btn, idx) => {
      const active = idx === this.selectedIndex;
      btn.setAttribute('aria-selected', String(active));
      if (active) this.input.setAttribute('aria-activedescendant', btn.id);
      if (active && typeof btn.scrollIntoView === 'function') {
        btn.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  setZen(flag) {
    this.isZen = Boolean(flag);
    document.body.dataset.zen = String(this.isZen);
    document.body.dataset.still = 'false';
    document.dispatchEvent(new Event('zenchange'));
    syncSurfaces();
    if (this.isZen) {
      if (this.onOpenDrawer) this.onOpenDrawer(null);
      this.onCloseHarmonia?.();
      syncSurfaces();
      document.getElementById('zenPlayBtn')?.focus({ preventScroll: true });
    } else if (this._lastFocusBeforeZen && typeof this._lastFocusBeforeZen.focus === 'function') {
      this._lastFocusBeforeZen.focus({ preventScroll: true });
    }
    return this.isZen;
  }
}
