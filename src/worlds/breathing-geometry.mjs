/**
 * AuraSphere · 灵境 1.0 — Mindfulness 8-Petal Iridescent Breathing Geometry
 * Pure deterministic rhythm state calculation + High-DPI Translucent Rosette Canvas/SVG Renderer
 */

export const BREATH_PATTERNS = Object.freeze([
  Object.freeze({
    id: 'relax-478',
    shortLabel: '4-7-8 助眠',
    title: '4-7-8 晚间助眠',
    subtitle: '4s 吸气 · 7s 屏息 · 8s 绵长呼气',
    description: '延长呼气节律，平复晚间思绪，引导身心渐入安宁深眠',
    cycleDurationSec: 19,
    accentColors: Object.freeze(['#5eead4', '#38bdf8', '#818cf8']),
    lightColors: Object.freeze(['#0d9488', '#0284c7', '#4f46e5']),
    phases: Object.freeze([
      Object.freeze({ key: 'inhale', label: '轻柔吸气', durationSec: 4 }),
      Object.freeze({ key: 'hold1', label: '静谧屏息', durationSec: 7 }),
      Object.freeze({ key: 'exhale', label: '绵长呼气', durationSec: 8 }),
      Object.freeze({ key: 'hold2', label: '自然留白', durationSec: 0 })
    ])
  }),
  Object.freeze({
    id: 'box-4444',
    shortLabel: '4-4-4-4 减压',
    title: '4-4-4-4 盒式减压',
    subtitle: '4s 吸气 · 4s 保持 · 4s 呼气 · 4s 留白',
    description: '四段等长对称节律，迅速稳住专注节奏，卸下紧绷压力',
    cycleDurationSec: 16,
    accentColors: Object.freeze(['#38bdf8', '#6ee7b7', '#a78bfa']),
    lightColors: Object.freeze(['#0284c7', '#059669', '#6d28d9']),
    phases: Object.freeze([
      Object.freeze({ key: 'inhale', label: '平稳吸气', durationSec: 4 }),
      Object.freeze({ key: 'hold1', label: '充盈保持', durationSec: 4 }),
      Object.freeze({ key: 'exhale', label: '舒缓呼气', durationSec: 4 }),
      Object.freeze({ key: 'hold2', label: '澄明留白', durationSec: 4 })
    ])
  }),
  Object.freeze({
    id: 'coherent-55',
    shortLabel: '5.5s 平衡',
    title: '5.5s 心流平衡',
    subtitle: '5.5s 吸气 · 5.5s 呼气',
    description: '每分钟约五点五次谐振呼吸，维持通透松弛的创作心流',
    cycleDurationSec: 11,
    accentColors: Object.freeze(['#34d399', '#2dd4bf', '#60a5fa']),
    lightColors: Object.freeze(['#059669', '#0d9488', '#2563eb']),
    phases: Object.freeze([
      Object.freeze({ key: 'inhale', label: '深长吸气', durationSec: 5.5 }),
      Object.freeze({ key: 'hold1', label: '静谧保持', durationSec: 0 }),
      Object.freeze({ key: 'exhale', label: '均匀呼气', durationSec: 5.5 }),
      Object.freeze({ key: 'hold2', label: '自然留白', durationSec: 0 })
    ])
  })
]);

export const BREATH_PATTERN_MAP = Object.freeze(
  Object.fromEntries(BREATH_PATTERNS.map((p) => [p.id, p]))
);

export function getBreathPattern(patternId) {
  return BREATH_PATTERN_MAP[patternId] || BREATH_PATTERNS[0];
}

const MIN_BREATH_SCALE = 0.42;
const MAX_BREATH_SCALE = 1.0;

function easeInOutSine(p) {
  const clamped = p < 0 ? 0 : p > 1 ? 1 : p;
  return 0.5 - 0.5 * Math.cos(Math.PI * clamped);
}

/**
 * Pure deterministic breathing state evaluator.
 * Guarantees C1-smooth continuity across all phase boundaries & cycle wraps.
 */
export function computeBreathState(patternId, elapsedSec) {
  const pattern = getBreathPattern(patternId);
  const t = Number.isFinite(elapsedSec) && elapsedSec >= 0 ? elapsedSec : 0;
  const totalSec = pattern.cycleDurationSec;

  const cycleCount = Math.floor(t / totalSec);
  const cycleTime = Math.max(0, Math.min(totalSec, t - cycleCount * totalSec));

  let activePhase = pattern.phases[0];
  let phaseElapsed = 0;
  let cursor = 0;

  for (let i = 0; i < pattern.phases.length; i += 1) {
    const ph = pattern.phases[i];
    if (ph.durationSec <= 0) continue;
    const end = cursor + ph.durationSec;
    if (cycleTime < end || i === pattern.phases.length - 1 || end >= totalSec - 1e-9) {
      activePhase = ph;
      phaseElapsed = Math.max(0, Math.min(ph.durationSec, cycleTime - cursor));
      break;
    }
    cursor = end;
  }

  const progress = activePhase.durationSec > 0 ? phaseElapsed / activePhase.durationSec : 0;
  const secondsLeft = Math.max(0, activePhase.durationSec - phaseElapsed);

  let breathLevel = 0;
  let poiseOffset = 0;

  if (activePhase.key === 'inhale') {
    breathLevel = easeInOutSine(progress);
  } else if (activePhase.key === 'hold1') {
    breathLevel = 1.0;
    poiseOffset = 0.012 * Math.sin(Math.PI * progress);
  } else if (activePhase.key === 'exhale') {
    breathLevel = 1.0 - easeInOutSine(progress);
  } else {
    // hold2
    breathLevel = 0.0;
    poiseOffset = -0.008 * Math.sin(Math.PI * progress);
  }

  const scale = MIN_BREATH_SCALE + (MAX_BREATH_SCALE - MIN_BREATH_SCALE) * breathLevel + poiseOffset;
  const petalSpread = 0.18 + 0.82 * breathLevel + poiseOffset * 0.5;
  const glowAlpha = Math.max(0.15, Math.min(0.98, 0.24 + 0.68 * breathLevel + poiseOffset * 0.6));
  const rotationRad = t * 0.12 + breathLevel * (Math.PI / 4);

  return {
    phase: activePhase.key,
    phaseLabel: activePhase.label,
    progress,
    scale,
    rotationRad,
    petalSpread,
    glowAlpha,
    cycleCount,
    secondsLeft,
    patternId: pattern.id,
    patternTitle: pattern.title,
    cycleDurationSec: totalSec,
    cycleProgress: cycleTime / totalSec
  };
}

function isLightTheme(theme) {
  const norm = String(theme || '').toLowerCase();
  return norm === 'light' || norm === 'daylight' || norm === 'mist' || norm === 'morning';
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || '#38bdf8').replace('#', '');
  const num = parseInt(clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

/**
 * Renders the Apple Watch Mindfulness-inspired 8-Petal Iridescent Translucent Rosette
 * onto a 2D Canvas, adapting blend optics for Dark Obsidian vs Mist Daylight themes.
 */
export function renderBreathingOrb(canvas, state, theme = 'dark') {
  if (!canvas || typeof canvas.getContext !== 'function') return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const safeState = state && typeof state === 'object'
    ? state
    : computeBreathState('relax-478', 0);

  const pattern = getBreathPattern(safeState.patternId);
  const lightMode = isLightTheme(theme);
  const colors = lightMode ? pattern.lightColors : pattern.accentColors;

  const dpr = Math.min(2, Math.max(1, Number((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1)));
  const cssW = Number(canvas.clientWidth || canvas.width || 280);
  const cssH = Number(canvas.clientHeight || canvas.height || 280);

  if (canvas.clientWidth > 0 && canvas.clientHeight > 0) {
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  const w = Math.max(1, canvas.width || 280);
  const h = Math.max(1, canvas.height || 280);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const minDim = Math.min(w, h);
  const maxOuterR = minDim * 0.43;

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // 1. Subtle outer breathing guide ring & cycle progress arc
  const ringR = minDim * 0.455;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = lightMode ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = Math.max(1.2, minDim * 0.005);
  ctx.stroke();

  const cycleProg = Number.isFinite(safeState.cycleProgress) ? safeState.cycleProgress : safeState.progress;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.max(0.01, cycleProg));
  ctx.strokeStyle = hexToRgba(colors[0], lightMode ? 0.62 : 0.72);
  ctx.lineWidth = Math.max(2.0, minDim * 0.0085);
  if ('lineCap' in ctx) ctx.lineCap = 'round';
  ctx.stroke();

  // 2. Ambient luminous aura behind the 8 petals
  const auraR = maxOuterR * (0.58 + 0.52 * safeState.scale);
  if (typeof ctx.createRadialGradient === 'function') {
    const aura = ctx.createRadialGradient(cx, cy, auraR * 0.05, cx, cy, auraR);
    aura.addColorStop(0, hexToRgba(colors[0], safeState.glowAlpha * (lightMode ? 0.24 : 0.34)));
    aura.addColorStop(0.55, hexToRgba(colors[1], safeState.glowAlpha * (lightMode ? 0.12 : 0.18)));
    aura.addColorStop(1, hexToRgba(colors[2], 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. 8-Petal Iridescent Translucent Rosette
  const petalCount = 8;
  const petalRadius = maxOuterR * (0.28 + 0.24 * safeState.scale);
  const orbitDist = petalRadius * (0.16 + 0.76 * safeState.petalSpread);

  if (!lightMode && 'globalCompositeOperation' in ctx) {
    try {
      ctx.globalCompositeOperation = 'screen';
    } catch {
      // Mocked contexts safely ignore unsupported blend modes
    }
  }

  for (let i = 0; i < petalCount; i += 1) {
    const angle = safeState.rotationRad + (i * Math.PI * 2) / petalCount;
    const px = cx + Math.cos(angle) * orbitDist;
    const py = cy + Math.sin(angle) * orbitDist;

    const cPrimary = colors[i % colors.length];
    const cSecondary = colors[(i + 1) % colors.length];
    const baseAlpha = lightMode
      ? 0.22 + 0.16 * safeState.glowAlpha
      : 0.24 + 0.28 * safeState.glowAlpha;

    if (typeof ctx.createRadialGradient === 'function') {
      const pGrad = ctx.createRadialGradient(
        px + Math.cos(angle) * petalRadius * 0.22,
        py + Math.sin(angle) * petalRadius * 0.22,
        petalRadius * 0.06,
        px,
        py,
        petalRadius
      );
      pGrad.addColorStop(0, hexToRgba(cPrimary, Math.min(0.88, baseAlpha * 1.35)));
      pGrad.addColorStop(0.65, hexToRgba(cSecondary, baseAlpha * 0.92));
      pGrad.addColorStop(1, hexToRgba(cSecondary, baseAlpha * 0.18));
      ctx.fillStyle = pGrad;
    } else {
      ctx.fillStyle = hexToRgba(cPrimary, baseAlpha);
    }

    ctx.beginPath();
    ctx.arc(px, py, petalRadius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp iridescent specular rim on each translucent petal
    ctx.strokeStyle = hexToRgba(cPrimary, lightMode ? 0.36 : 0.44);
    ctx.lineWidth = Math.max(1, minDim * 0.004);
    ctx.stroke();
  }

  if ('globalCompositeOperation' in ctx) {
    ctx.globalCompositeOperation = 'source-over';
  }

  // 4. Inner crystalline pearl nucleus
  const coreR = petalRadius * 0.32;
  if (typeof ctx.createRadialGradient === 'function') {
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
    coreGrad.addColorStop(0, lightMode ? 'rgba(255, 255, 255, 0.92)' : 'rgba(240, 253, 250, 0.90)');
    coreGrad.addColorStop(0.6, hexToRgba(colors[0], lightMode ? 0.35 : 0.48));
    coreGrad.addColorStop(1, hexToRgba(colors[0], 0));
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return true;
}

/**
 * Generates an inline vector SVG representation of the 8-petal iridescent rosette.
 */
export function buildBreathingRosetteSVG(state, theme = 'dark', size = 280) {
  const safeState = state || computeBreathState('relax-478', 0);
  const pattern = getBreathPattern(safeState.patternId);
  const lightMode = isLightTheme(theme);
  const colors = lightMode ? pattern.lightColors : pattern.accentColors;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxOuterR = size * 0.43;
  const petalRadius = maxOuterR * (0.28 + 0.24 * safeState.scale);
  const orbitDist = petalRadius * (0.16 + 0.76 * safeState.petalSpread);
  const opacity = (lightMode ? 0.28 : 0.42).toFixed(2);

  const circles = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = safeState.rotationRad + (i * Math.PI * 2) / 8;
    const px = (cx + Math.cos(angle) * orbitDist).toFixed(2);
    const py = (cy + Math.sin(angle) * orbitDist).toFixed(2);
    const col = colors[i % colors.length];
    circles.push(
      `<circle cx="${px}" cy="${py}" r="${petalRadius.toFixed(2)}" fill="${col}" fill-opacity="${opacity}" stroke="${col}" stroke-opacity="0.45" stroke-width="1.2"/>`
    );
  }

  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${circles.join('')}</svg>`;
}

/**
 * Stateful RAF animation controller for the Mindfulness Breathing Drawer.
 */
export class BreathingPetalRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas || null;
    this.patternId = getBreathPattern(options.patternId || 'relax-478').id;
    this.theme = options.theme || 'dark';
    this.reducedMotion = Boolean(options.reducedMotion ?? false);
    this.onUpdate = typeof options.onUpdate === 'function' ? options.onUpdate : null;
    this.onPhaseChange = typeof options.onPhaseChange === 'function' ? options.onPhaseChange : null;

    this.elapsedSec = 0;
    this.isRunning = false;
    this._lastTimestampMs = null;
    this._rafId = null;
    this._lastPhase = null;
    this.state = computeBreathState(this.patternId, 0);

    if (this.canvas) {
      renderBreathingOrb(this.canvas, this.state, this.theme);
    }
  }

  setPattern(patternId) {
    this.patternId = getBreathPattern(patternId).id;
    this.reset();
    return this.state;
  }

  setTheme(theme) {
    this.theme = theme || 'dark';
    if (this.canvas) {
      renderBreathingOrb(this.canvas, this.state, this.theme);
    }
  }

  setReducedMotion(flag) {
    this.reducedMotion = Boolean(flag);
  }

  reset() {
    this.elapsedSec = 0;
    this._lastTimestampMs = null;
    this._lastPhase = null;
    return this.renderAt(0);
  }

  renderAt(elapsedSec) {
    this.elapsedSec = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);
    const rawState = computeBreathState(this.patternId, this.elapsedSec);
    const visualState = this.reducedMotion
      ? { ...rawState, rotationRad: rawState.rotationRad * 0.2 }
      : rawState;

    const prevPhase = this._lastPhase;
    if (prevPhase !== null && prevPhase !== visualState.phase && this.onPhaseChange) {
      this.onPhaseChange(visualState.phase, prevPhase, visualState);
    }
    this._lastPhase = visualState.phase;
    this.state = visualState;

    if (this.canvas) {
      renderBreathingOrb(this.canvas, visualState, this.theme);
    }
    if (this.onUpdate) {
      this.onUpdate(visualState);
    }
    return visualState;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this._lastTimestampMs = null;

    const tick = (nowMs) => {
      if (!this.isRunning) return;
      const dtSec = this._lastTimestampMs === null ? 0 : Math.max(0, Math.min(0.1, (nowMs - this._lastTimestampMs) / 1000));
      this._lastTimestampMs = nowMs;
      this.renderAt(this.elapsedSec + dtSec);
      if (typeof requestAnimationFrame === 'function') {
        this._rafId = requestAnimationFrame(tick);
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(tick);
    } else {
      this.renderAt(this.elapsedSec);
    }
  }

  pause() {
    this.isRunning = false;
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
    }
    this._rafId = null;
  }

  resume() {
    this.start();
  }

  stop() {
    this.pause();
    this.reset();
  }

  destroy() {
    this.pause();
    this.onUpdate = null;
    this.onPhaseChange = null;
  }

  getState() {
    return this.state;
  }
}
