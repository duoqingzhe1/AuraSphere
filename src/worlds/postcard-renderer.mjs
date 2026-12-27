/**
 * AuraSphere · 灵境 2.0 — Gallery-Grade 1600×1000 (2× Retina) Sonic Postcard Renderer
 * Leica / Apple Music Classical Editorial Matte Poster Composition · Spatial Instrument Edition
 */

import { computeCircadianProfile, getLocalMinutesOfDay } from './circadian-sky.mjs';
import { getWorldScene, renderProceduralWorld2D } from './webgl-scenes.mjs';

export const POSTCARD_WIDTH = 1600;
export const POSTCARD_HEIGHT = 1000;
export const POSTCARD_EDITION_IMPRINT = 'AURASPHERE · 灵境 2.0   /   SPATIAL INSTRUMENT EDITION';

const DEFAULT_CHANNEL_SLOTS = Object.freeze([
  Object.freeze({ id: 'rain', label: '细雨', defaultLevel: 0.72 }),
  Object.freeze({ id: 'tide', label: '潮汐', defaultLevel: 0.24 }),
  Object.freeze({ id: 'wind', label: '晚风', defaultLevel: 0.42 }),
  Object.freeze({ id: 'hearth', label: '壁炉', defaultLevel: 0.18 }),
  Object.freeze({ id: 'vinyl', label: '黑胶', defaultLevel: 0.30 }),
  Object.freeze({ id: 'chime', label: '风铃', defaultLevel: 0.36 })
]);

const SCENE_CONSTELLATION_DEFAULTS = Object.freeze({
  'kyoto-rain': { rain: 0.82, tide: 0.08, wind: 0.36, hearth: 0.0, vinyl: 0.24, chime: 0.48 },
  'aurora-fjord': { rain: 0.0, tide: 0.56, wind: 0.64, hearth: 0.0, vinyl: 0.14, chime: 0.38 },
  'abyssal-glow': { rain: 0.12, tide: 0.84, wind: 0.18, hearth: 0.0, vinyl: 0.16, chime: 0.52 },
  'golden-coast': { rain: 0.0, tide: 0.68, wind: 0.44, hearth: 0.0, vinyl: 0.54, chime: 0.28 },
  'alpine-hearth': { rain: 0.0, tide: 0.0, wind: 0.52, hearth: 0.88, vinyl: 0.38, chime: 0.16 },
  'neotokyo-glass': { rain: 0.76, tide: 0.14, wind: 0.28, hearth: 0.18, vinyl: 0.62, chime: 0.22 }
});

const NO_LINE_START_PUNCT = new Set(['，', '。', '！', '？', '、', '；', '：', '”', '’', '）', '》', ',', '.', '!', '?', ';', ':']);

function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function isLightTheme(theme) {
  const norm = String(theme || '').toLowerCase();
  return norm === 'light' || norm === 'daylight' || norm === 'mist' || norm === 'morning';
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}

/**
 * Wraps CJK + Latin quote text cleanly into bounded editorial lines with zero clipping.
 */
export function wrapPostcardQuote(rawText, options = {}) {
  const maxLines = Math.max(1, options.maxLines ?? 6);
  const maxUnitsPerLine = Math.max(8, options.maxUnitsPerLine ?? 18.5);
  const measureWidth = typeof options.measureWidth === 'function' ? options.measureWidth : null;
  const maxPixelWidth = options.maxPixelWidth ?? 464;

  const fallback = '在雨声与微光交汇的间隙，让思绪回到此刻的呼吸。';
  const cleaned = String(rawText ?? '').trim() || fallback;
  const paragraphs = cleaned.replace(/\r\n?/g, '\n').split('\n');

  const lines = [];
  let truncated = false;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const para = paragraphs[pIdx].trim();
    if (!para) continue;

    // Tokenize into Latin words or single CJK glyphs
    const tokens = para.match(/[A-Za-z0-9_'-]+|\s+|./gu) || [];
    let current = '';
    let currentUnits = 0;

    for (let tIdx = 0; tIdx < tokens.length; tIdx += 1) {
      const tok = tokens[tIdx];
      if (!current && /^\s+$/.test(tok)) continue;

      const tokUnits = /^[\x00-\x7F]+$/.test(tok) ? tok.length * 0.54 : tok.length;
      const candidate = current + tok;
      const exceedsWidth = measureWidth
        ? measureWidth(candidate) > maxPixelWidth
        : currentUnits + tokUnits > maxUnitsPerLine;

      if (current && exceedsWidth && !NO_LINE_START_PUNCT.has(tok)) {
        lines.push(current.trimEnd());
        if (lines.length >= maxLines) {
          truncated = true;
          break;
        }
        current = /^\s+$/.test(tok) ? '' : tok;
        currentUnits = /^\s+$/.test(tok) ? 0 : tokUnits;
      } else {
        current = candidate;
        currentUnits += tokUnits;
      }
    }

    if (truncated) break;
    if (current.trim()) {
      lines.push(current.trimEnd());
      if (lines.length >= maxLines && pIdx < paragraphs.length - 1) {
        truncated = true;
        break;
      }
    }
  }

  if (lines.length > maxLines) {
    lines.length = maxLines;
    truncated = true;
  }

  if (truncated && lines.length > 0) {
    const last = lines[lines.length - 1].replace(/[，。、；：,.!?;:\s]+$/u, '');
    lines[lines.length - 1] = `${last.slice(0, Math.max(1, last.length - 1))}…`;
  }

  return lines.length > 0 ? lines : [fallback];
}

export function normalizeConstellationChannels(channelsInput, worldId = 'kyoto-rain') {
  const sceneDefaults = SCENE_CONSTELLATION_DEFAULTS[worldId] || SCENE_CONSTELLATION_DEFAULTS['kyoto-rain'];
  const byId = new Map();
  let explicitArrayProvided = false;

  if (Array.isArray(channelsInput)) {
    explicitArrayProvided = channelsInput.length > 0;
    for (const item of channelsInput) {
      if (item && typeof item === 'object' && item.id) {
        const muted = Boolean(item.muted);
        const rawLevel = item.effectiveLevel !== undefined
          ? clamp01(Number(item.effectiveLevel))
          : (muted ? 0 : clamp01(Number(item.level ?? item.gain ?? item.volume ?? 0)));
        byId.set(item.id, {
          level: rawLevel,
          azimuth: Number.isFinite(item.x ?? item.azimuth) ? Number(item.x ?? item.azimuth) : 0
        });
      }
    }
  } else if (channelsInput && typeof channelsInput === 'object') {
    for (const [id, val] of Object.entries(channelsInput)) {
      if (typeof val === 'number') {
        byId.set(id, { level: clamp01(val), azimuth: 0 });
      } else if (val && typeof val === 'object') {
        const muted = Boolean(val.muted);
        const rawLevel = val.effectiveLevel !== undefined
          ? clamp01(Number(val.effectiveLevel))
          : (muted ? 0 : clamp01(Number(val.level ?? val.gain ?? val.volume ?? 0)));
        byId.set(id, {
          level: rawLevel,
          azimuth: Number.isFinite(val.x ?? val.azimuth) ? Number(val.x ?? val.azimuth) : 0
        });
      }
    }
  }

  return DEFAULT_CHANNEL_SLOTS.map((slot) => {
    const found = byId.get(slot.id);
    const level = found
      ? found.level
      : (explicitArrayProvided ? 0 : clamp01(sceneDefaults[slot.id] ?? slot.defaultLevel));
    return {
      id: slot.id,
      label: slot.label,
      level,
      azimuth: found ? Math.max(-1, Math.min(1, found.azimuth)) : 0
    };
  });
}

export function formatPostcardTimestamp(input) {
  if (typeof input === 'string' && input.trim()) {
    return input.trim().slice(0, 28);
  }
  const d = input instanceof Date && !Number.isNaN(input.getTime()) ? input : new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd} · ${hh}:${min}`;
}

export function resolvePostcardCircadianLabel(options = {}) {
  if (typeof options.circadianLabel === 'string' && options.circadianLabel.trim()) {
    return options.circadianLabel.trim().slice(0, 24);
  }
  const cand = options.circadianProfile || options.circadian || null;
  if (cand && typeof cand === 'object') {
    if (typeof cand.phaseLabel === 'string' && typeof cand.timeText === 'string') {
      return `${cand.phaseLabel.trim()} · ${cand.timeText.trim()}`;
    }
    if (Number.isFinite(Number(cand.minutesOfDay))) {
      const p = computeCircadianProfile(Number(cand.minutesOfDay));
      return `${p.phaseLabel} · ${p.timeText}`;
    }
  }
  const rawMinutes = options.circadianMinutes ?? options.minutesOfDay;
  if (rawMinutes !== undefined && Number.isFinite(Number(rawMinutes))) {
    const p = computeCircadianProfile(Number(rawMinutes));
    return `${p.phaseLabel} · ${p.timeText}`;
  }
  if (options.timestamp instanceof Date && !Number.isNaN(options.timestamp.getTime())) {
    const p = computeCircadianProfile(getLocalMinutesOfDay(options.timestamp));
    return `${p.phaseLabel} · ${p.timeText}`;
  }
  const fallbackProfile = computeCircadianProfile(1290);
  return `${fallbackProfile.phaseLabel} · ${fallbackProfile.timeText}`;
}

function createOffscreenPostcardCanvas(options = {}) {
  if (options.targetCanvas) {
    options.targetCanvas.width = POSTCARD_WIDTH;
    options.targetCanvas.height = POSTCARD_HEIGHT;
    return options.targetCanvas;
  }
  if (typeof options.createCanvas === 'function') {
    return options.createCanvas(POSTCARD_WIDTH, POSTCARD_HEIGHT);
  }
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = POSTCARD_WIDTH;
    c.height = POSTCARD_HEIGHT;
    return c;
  }
  if (typeof OffscreenCanvas === 'function') {
    return new OffscreenCanvas(POSTCARD_WIDTH, POSTCARD_HEIGHT);
  }
  return null;
}

function fitSingleLineText(ctx, text, maxWidth) {
  const str = String(text || '').trim();
  if (!str || typeof ctx.measureText !== 'function') return str;
  if (ctx.measureText(str).width <= maxWidth) return str;
  let cut = str.length;
  while (cut > 1 && ctx.measureText(`${str.slice(0, cut)}…`).width > maxWidth) {
    cut -= 1;
  }
  return `${str.slice(0, cut)}…`;
}

function drawAspectFillCanvasLayer(ctx, sourceCanvas, dstX, dstY, dstW, dstH, centerY = 0.5) {
  if (
    !sourceCanvas ||
    !(Number(sourceCanvas.width) > 0) ||
    !(Number(sourceCanvas.height) > 0) ||
    typeof ctx.drawImage !== 'function'
  ) {
    return false;
  }
  try {
    const sw = Number(sourceCanvas.width);
    const sh = Number(sourceCanvas.height);
    const srcRatio = sw / sh;
    const dstRatio = dstW / dstH;
    let cropW = sw;
    let cropH = sh;
    let cropX = 0;
    let cropY = 0;

    if (srcRatio > dstRatio) {
      cropW = sh * dstRatio;
      cropX = (sw - cropW) * 0.5;
    } else {
      cropH = sw / dstRatio;
      cropY = Math.max(0, Math.min(sh - cropH, sh * centerY - cropH / 2));
    }
    ctx.drawImage(sourceCanvas, cropX, cropY, cropW, cropH, dstX, dstY, dstW, dstH);
    return true;
  } catch {
    return false;
  }
}

/**
 * Composes a gallery-grade 1600×1000 (2× Retina) Shareable "Sonic Postcard" Poster (AuraSphere 2.0).
 */
export function composeSonicPostcard(options = {}) {
  const canvas = createOffscreenPostcardCanvas(options);
  const scene = getWorldScene(options.worldId || options.sceneId || 'kyoto-rain');
  const lightMode = isLightTheme(options.theme);
  const focusMinutes = Math.max(0, Math.round(Number(options.focusMinutes ?? options.todayMinutes ?? 25) || 0));
  const musicMoodLabel = String(options.musicMoodLabel || options.musicLabel || '京都五声 · Zen').trim().slice(0, 20);
  const moodBadge = String(options.moodTag || scene.moodTag || '心流时刻').trim().slice(0, 14);
  const timestamp = formatPostcardTimestamp(options.timestamp);
  const circadianLabel = resolvePostcardCircadianLabel(options);
  const channels = normalizeConstellationChannels(options.channels || options.soundMix, scene.id);
  const filename = `AuraSphere_Postcard_${scene.id}_${timestamp.replace(/[^0-9]/g, '').slice(0, 12) || '200'}.png`;

  if (!canvas || typeof canvas.getContext !== 'function') {
    return {
      canvas: null,
      dataUrl: '',
      width: POSTCARD_WIDTH,
      height: POSTCARD_HEIGHT,
      filename,
      meta: {
        edition: '2.0',
        worldId: scene.id,
        theme: lightMode ? 'light' : 'dark',
        focusMinutes,
        timestamp,
        circadianLabel,
        capturedLiveCanvas: false,
        capturedStardustCanvas: false,
        channels
      }
    };
  }

  canvas.width = POSTCARD_WIDTH;
  canvas.height = POSTCARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      canvas,
      dataUrl: '',
      width: POSTCARD_WIDTH,
      height: POSTCARD_HEIGHT,
      filename,
      meta: {
        edition: '2.0',
        worldId: scene.id,
        theme: lightMode ? 'light' : 'dark',
        focusMinutes,
        timestamp,
        circadianLabel,
        capturedLiveCanvas: false,
        capturedStardustCanvas: false,
        channels
      }
    };
  }

  const fontSans = '"SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';
  const fontMono = '"SF Mono", "JetBrains Mono", "Cascadia Mono", ui-monospace, monospace';

  // Palette Tokens: Dark Obsidian Gallery vs Mist Ivory Cotton Matte
  const matteBgTop = lightMode ? '#f7f5f0' : '#0b0e15';
  const matteBgBottom = lightMode ? '#ece9e1' : '#111622';
  const cardSurface = lightMode ? 'rgba(24, 30, 42, 0.045)' : 'rgba(255, 255, 255, 0.045)';
  const cardBorder = lightMode ? 'rgba(20, 26, 38, 0.12)' : 'rgba(255, 255, 255, 0.11)';
  const textPrimary = lightMode ? '#141923' : '#f4f6fb';
  const textSecondary = lightMode ? '#4a5568' : '#a3b1c6';
  const textMuted = lightMode ? '#526075' : '#93a4bd';
  const accentColor = scene.palette.accent;

  ctx.save();

  // 1. Editorial Matte Paper / Obsidian Frame Background
  const bgGrad = ctx.createLinearGradient(0, 0, POSTCARD_WIDTH, POSTCARD_HEIGHT);
  bgGrad.addColorStop(0, matteBgTop);
  bgGrad.addColorStop(1, matteBgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, POSTCARD_WIDTH, POSTCARD_HEIGHT);

  // Subtle ambient corner tint matched to world accent
  if (typeof ctx.createRadialGradient === 'function') {
    const glow = ctx.createRadialGradient(380, 420, 40, 520, 460, 880);
    glow.addColorStop(0, `${accentColor}${lightMode ? '14' : '1c'}`);
    glow.addColorStop(1, `${accentColor}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, POSTCARD_WIDTH, POSTCARD_HEIGHT);
  }

  // Outer 1px Leica gallery hairline border
  drawRoundedRect(ctx, 28, 28, POSTCARD_WIDTH - 56, POSTCARD_HEIGHT - 56, 22);
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 2. Left Hero Artwork Window: Live Generative World Frame + Fluid Stardust Overlay (68, 68, 916, 804)
  const artX = 68;
  const artY = 68;
  const artW = 916;
  const artH = 804;

  ctx.save();
  drawRoundedRect(ctx, artX, artY, artW, artH, 16);
  if (typeof ctx.clip === 'function') ctx.clip();

  const srcCanvas = options.worldCanvas || options.sourceCanvas || null;
  const capturedLiveCanvas = drawAspectFillCanvasLayer(ctx, srcCanvas, artX, artY, artW, artH, options.centerY);

  if (!capturedLiveCanvas) {
    ctx.save();
    ctx.translate(artX, artY);
    renderProceduralWorld2D(ctx, artW, artH, scene, {
      timeSec: 12.4,
      daylight: lightMode ? 1 : 0,
      bass: 0.32,
      mid: 0.28,
      high: 0.24
    });
    ctx.restore();
  }

  // Composite optional 2.0 Fluid Stardust & Harmonia trail layer over the viewfinder
  const capturedStardustCanvas = drawAspectFillCanvasLayer(
    ctx,
    options.stardustCanvas || null,
    artX,
    artY,
    artW,
    artH,
    options.centerY
  );

  ctx.restore();

  // Artwork inner optical rim
  drawRoundedRect(ctx, artX, artY, artW, artH, 16);
  ctx.strokeStyle = lightMode ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Technical Leica-style metadata strip underneath artwork (y = 908)
  ctx.font = `600 14px ${fontMono}`;
  ctx.fillStyle = textMuted;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(POSTCARD_EDITION_IMPRINT, artX + 4, 908);

  ctx.textAlign = 'right';
  ctx.fillText(fitSingleLineText(ctx, `${scene.locationLabel}  ·  ${scene.enTitle.toUpperCase()}`, 416), artX + artW - 4, 908);

  // 3. Right Editorial Typography & Constellation Column (x = 1032..1524, width = 492)
  const colX = 1032;
  const colW = 492;

  // Left Eyebrow badge pill
  drawRoundedRect(ctx, colX, 72, 232, 32, 16);
  ctx.fillStyle = cardSurface;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(colX + 18, 88, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = accentColor;
  ctx.fill();

  ctx.font = `600 12px ${fontMono}`;
  ctx.fillStyle = textSecondary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SONIC POSTCARD · 声音明信片', colX + 31, 88.5);

  // Top-right Circadian Sky Moment badge pill (x = 1324..1524, zero truncation within safe area)
  const skyPillW = 200;
  const skyPillX = colX + colW - skyPillW;
  drawRoundedRect(ctx, skyPillX, 72, skyPillW, 32, 16);
  ctx.fillStyle = cardSurface;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(skyPillX + 16, 88, 4.0, 0, Math.PI * 2);
  ctx.fillStyle = scene.palette.glow;
  ctx.fill();

  ctx.font = `500 12px ${fontSans}`;
  ctx.fillStyle = textSecondary;
  ctx.textAlign = 'left';
  ctx.fillText(fitSingleLineText(ctx, `天光 · ${circadianLabel}`, skyPillW - 36), skyPillX + 27, 88.5);

  // Active World Title & Subtitle
  ctx.font = `700 32px ${fontSans}`;
  ctx.fillStyle = textPrimary;
  ctx.fillText(fitSingleLineText(ctx, scene.title, colW), colX, 142);

  ctx.font = `400 15px ${fontSans}`;
  ctx.fillStyle = textSecondary;
  ctx.fillText(fitSingleLineText(ctx, scene.subtitle, colW), colX, 178);

  // Hairline divider
  ctx.beginPath();
  ctx.moveTo(colX, 208);
  ctx.lineTo(colX + colW, 208);
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  // 4. User Thought / Inspiration Capsule Quote Block (y = 228..516)
  ctx.font = `700 44px Georgia, serif`;
  ctx.fillStyle = accentColor;
  ctx.fillText('“', colX - 2, 252);

  ctx.font = `500 22px ${fontSans}`;
  const wrappedQuote = wrapPostcardQuote(options.quote ?? options.thought ?? options.text, {
    maxLines: 6,
    maxUnitsPerLine: 19.5,
    maxPixelWidth: colW - 8,
    measureWidth: typeof ctx.measureText === 'function' ? (s) => ctx.measureText(s).width : null
  });

  ctx.fillStyle = textPrimary;
  for (let i = 0; i < wrappedQuote.length; i += 1) {
    ctx.fillText(wrappedQuote[i], colX + 2, 286 + i * 36);
  }

  // Mood capsule tag pill below quote
  const tagY = 500;
  ctx.font = `500 13px ${fontSans}`;
  const tagLabel = `灵感胶囊 · ${moodBadge}`;
  const measuredTagW = typeof ctx.measureText === 'function' ? ctx.measureText(tagLabel).width : tagLabel.length * 13;
  const tagBoxW = Math.min(colW, Math.max(128, measuredTagW + 28));
  drawRoundedRect(ctx, colX, tagY - 15, tagBoxW, 30, 15);
  ctx.fillStyle = cardSurface;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();
  ctx.fillStyle = textSecondary;
  ctx.fillText(tagLabel, colX + 14, tagY + 0.5);

  // 5. Sound Mix Constellation Bar (y = 548..734)
  ctx.font = `600 12px ${fontMono}`;
  ctx.fillStyle = textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('SOUND MIX CONSTELLATION · 混音星图', colX, 554);

  ctx.textAlign = 'right';
  ctx.fillStyle = textSecondary;
  ctx.fillText(fitSingleLineText(ctx, musicMoodLabel, 190), colX + colW, 554);

  const boxY = 574;
  const boxH = 156;
  drawRoundedRect(ctx, colX, boxY, colW, boxH, 14);
  ctx.fillStyle = cardSurface;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Compute constellation node coordinates across the 6 sound channels
  const slotStep = (colW - 76) / (channels.length - 1);
  const nodes = channels.map((ch, idx) => {
    const nx = colX + 38 + idx * slotStep;
    const ny = boxY + 74 - ch.level * 46;
    return { ...ch, nx, ny };
  });

  // Constellation connecting thread
  ctx.beginPath();
  for (let i = 0; i < nodes.length; i += 1) {
    if (i === 0) ctx.moveTo(nodes[i].nx, nodes[i].ny);
    else ctx.lineTo(nodes[i].nx, nodes[i].ny);
  }
  ctx.strokeStyle = lightMode ? 'rgba(20, 26, 38, 0.22)' : 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Vertical level pillars, glowing star nodes, channel labels & percentages
  ctx.textAlign = 'center';
  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    const active = n.level > 0.02;
    const barBaseY = boxY + 88;

    ctx.beginPath();
    ctx.moveTo(n.nx, barBaseY);
    ctx.lineTo(n.nx, n.ny);
    ctx.strokeStyle = active ? accentColor : cardBorder;
    ctx.lineWidth = active ? 2.2 : 1;
    ctx.stroke();

    if (active) {
      ctx.beginPath();
      ctx.arc(n.nx, n.ny, 9 + n.level * 5, 0, Math.PI * 2);
      ctx.fillStyle = `${accentColor}30`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(n.nx, n.ny, active ? 4.2 + n.level * 1.8 : 2.8, 0, Math.PI * 2);
    ctx.fillStyle = active ? accentColor : textMuted;
    ctx.fill();

    ctx.font = `500 13px ${fontSans}`;
    ctx.fillStyle = active ? textPrimary : textMuted;
    ctx.fillText(n.label, n.nx, boxY + 112);

    ctx.font = `500 11px ${fontMono}`;
    ctx.fillStyle = active ? textSecondary : textMuted;
    ctx.fillText(`${Math.round(n.level * 100)}%`, n.nx, boxY + 134);
  }

  // 6. Focus Minutes & Sonic Mode Summary Cards (y = 754..850)
  const metricY = 754;
  const metricH = 92;
  const halfW = (colW - 16) * 0.5;

  drawRoundedRect(ctx, colX, metricY, halfW, metricH, 14);
  ctx.fillStyle = cardSurface;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  drawRoundedRect(ctx, colX + halfW + 16, metricY, halfW, metricH, 14);
  ctx.fillStyle = cardSurface;
  ctx.fill();
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `500 12px ${fontSans}`;
  ctx.fillStyle = textMuted;
  ctx.fillText('今日心流专注', colX + 18, metricY + 28);
  ctx.fillText('空间声学心境', colX + halfW + 34, metricY + 28);

  ctx.font = `700 28px ${fontMono}`;
  ctx.fillStyle = textPrimary;
  ctx.fillText(`${focusMinutes} MIN`, colX + 18, metricY + 62);

  ctx.font = `600 18px ${fontSans}`;
  ctx.fillStyle = textPrimary;
  ctx.fillText(fitSingleLineText(ctx, musicMoodLabel, halfW - 32), colX + halfW + 34, metricY + 62);

  // 7. Bottom Timestamp & Acoustic Signature Seal (y = 908)
  ctx.font = `600 14px ${fontMono}`;
  ctx.fillStyle = textMuted;
  ctx.textAlign = 'left';
  ctx.fillText(fitSingleLineText(ctx, `${timestamp}  ·  ${circadianLabel}`, colW - 58), colX, 908);

  // Minimalist 5-bar waveform seal on bottom right
  const sealHeights = [8, 16, 22, 13, 9];
  for (let b = 0; b < sealHeights.length; b += 1) {
    const bx = colX + colW - 36 + b * 7;
    const bh = sealHeights[b];
    drawRoundedRect(ctx, bx, 908 - bh * 0.5, 3.2, bh, 1.6);
    ctx.fillStyle = b === 2 ? accentColor : textSecondary;
    ctx.fill();
  }

  ctx.restore();

  let dataUrl = '';
  if (typeof canvas.toDataURL === 'function') {
    try {
      dataUrl = canvas.toDataURL('image/png');
    } catch {
      dataUrl = '';
    }
  }

  return {
    canvas,
    dataUrl,
    width: POSTCARD_WIDTH,
    height: POSTCARD_HEIGHT,
    filename,
    meta: {
      edition: '2.0',
      worldId: scene.id,
      worldTitle: scene.title,
      theme: lightMode ? 'light' : 'dark',
      focusMinutes,
      musicMoodLabel,
      timestamp,
      circadianLabel,
      quoteLines: wrappedQuote,
      capturedLiveCanvas,
      capturedStardustCanvas,
      channels
    }
  };
}

/**
 * Triggers a 1-click local PNG download in browser environments.
 */
export function downloadSonicPostcard(postcardOrOptions) {
  const result = postcardOrOptions && typeof postcardOrOptions.dataUrl === 'string'
    ? postcardOrOptions
    : composeSonicPostcard(postcardOrOptions);

  if (!result.dataUrl || typeof document === 'undefined') {
    return result;
  }

  const link = document.createElement('a');
  link.href = result.dataUrl;
  link.download = result.filename || 'AuraSphere_Postcard.png';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  return result;
}
