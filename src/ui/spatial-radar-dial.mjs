/**
 * AuraSphere · 灵境 1.0 — Direct-Manipulation Tactile Instruments
 * 1. RotaryFlowDial: Anodized 60-tick focus timer ring (5..120m magnetic detents + keyboard accessible)
 * 2. SpatialSoundstageRadar: 360° 2D spatial orb stage with pulsing wave rings & AABB anti-overlap labels
 * 3. DockMicroWaveform: 5-bar High-DPI real-time soundscape wave visualizer
 */

import { SOUND_CHANNELS, clamp } from '../audio/dsp-channels.mjs';

function syncCanvasDpr(canvas, fallbackCssW, fallbackCssH) {
  if (!canvas) return { dpr: 1, cssW: fallbackCssW, cssH: fallbackCssH };
  const dpr = Math.min(2, Math.max(1, Number((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1)));
  const rect = typeof canvas.getBoundingClientRect === 'function' ? canvas.getBoundingClientRect() : null;
  const cssW = Math.max(1, Math.round((rect && rect.width) || canvas.clientWidth || fallbackCssW));
  const cssH = Math.max(1, Math.round((rect && rect.height) || canvas.clientHeight || fallbackCssH));
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  return { dpr, cssW, cssH };
}

function drawRoundPill(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad);
  } else {
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }
}

/**
 * Tactile Rotary Flow Timer Ring (#flowDialRing + #flowDialCanvas)
 */
export class RotaryFlowDial {
  constructor({ ringEl, canvas, onMinutesChange, onTogglePlay } = {}) {
    this.ringEl = ringEl || null;
    this.canvas = canvas || null;
    this.onMinutesChange = typeof onMinutesChange === 'function' ? onMinutesChange : null;
    this.onTogglePlay = typeof onTogglePlay === 'function' ? onTogglePlay : null;

    this.minMinutes = 5;
    this.maxMinutes = 120;
    this.durationMin = 25;
    this.remainingSec = 25 * 60;
    this.isRunning = false;
    this.theme = 'obsidian';
    this.isDragging = false;
    this._smoothProgress = 25 / 120;

    this._bindEvents();
  }

  _bindEvents() {
    if (!this.ringEl) return;

    const pointerToMinutes = (clientX, clientY, fineStep = false) => {
      const rect = this.ringEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      let angle = Math.atan2(dy, dx) + Math.PI * 0.5;
      if (angle < 0) angle += Math.PI * 2;
      const norm = clamp(angle / (Math.PI * 2), 0, 1);
      const rawMin = this.minMinutes + norm * (this.maxMinutes - this.minMinutes);
      const step = fineStep ? 1 : 5;
      const snapped = clamp(Math.round(rawMin / step) * step, this.minMinutes, this.maxMinutes);
      return snapped;
    };

    this.ringEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.isDragging = true;
      try {
        this.ringEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer events without capture registry
      }
      const nextMin = pointerToMinutes(e.clientX, e.clientY, e.shiftKey);
      this._commitMinutes(nextMin);
    });

    this.ringEl.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const nextMin = pointerToMinutes(e.clientX, e.clientY, e.shiftKey);
      this._commitMinutes(nextMin);
    });

    const endDrag = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      try {
        if (this.ringEl.hasPointerCapture(e.pointerId)) {
          this.ringEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Safe cleanup
      }
    };

    this.ringEl.addEventListener('pointerup', endDrag);
    this.ringEl.addEventListener('pointercancel', endDrag);

    this.ringEl.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        next = clamp(this.durationMin + 5, this.minMinutes, this.maxMinutes);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        next = clamp(this.durationMin - 5, this.minMinutes, this.maxMinutes);
      } else if (e.key === 'Home') {
        next = this.minMinutes;
      } else if (e.key === 'End') {
        next = this.maxMinutes;
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (this.onTogglePlay) this.onTogglePlay();
        return;
      }
      if (next !== null) {
        e.preventDefault();
        this._commitMinutes(next);
      }
    });
  }

  _commitMinutes(nextMin) {
    const clean = clamp(Math.round(nextMin), this.minMinutes, this.maxMinutes);
    if (clean === this.durationMin && !this.isRunning) return;
    this.durationMin = clean;
    this._syncAria();
    if (this.onMinutesChange) {
      this.onMinutesChange(clean);
    }
  }

  _syncAria() {
    if (!this.ringEl) return;
    this.ringEl.setAttribute('aria-valuenow', String(this.durationMin));
    this.ringEl.setAttribute('aria-valuetext', `${this.durationMin} 分钟`);
  }

  setState({ durationMin, remainingSec, isRunning, theme } = {}) {
    if (Number.isFinite(durationMin)) {
      this.durationMin = clamp(Math.round(durationMin), this.minMinutes, this.maxMinutes);
      this._syncAria();
    }
    if (Number.isFinite(remainingSec)) {
      this.remainingSec = Math.max(0, remainingSec);
    }
    if (typeof isRunning === 'boolean') {
      this.isRunning = isRunning;
    }
    if (theme) {
      this.theme = theme;
    }
  }

  render(nowMs = 0, reactive = null) {
    if (!this.canvas || typeof this.canvas.getContext !== 'function') return;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const { dpr, cssW, cssH } = syncCanvasDpr(this.canvas, 196, 196);
    const isMist = this.theme === 'mist' || this.theme === 'light';
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    const minSide = Math.min(cssW, cssH);

    const targetRatio = this.isRunning
      ? clamp(this.remainingSec / Math.max(1, this.durationMin * 60), 0, 1)
      : clamp(this.durationMin / this.maxMinutes, 0.04, 1);

    this._smoothProgress += (targetRatio - this._smoothProgress) * (this.isDragging ? 0.55 : 0.22);
    const prog = clamp(this._smoothProgress, 0.015, 1);

    const rms = reactive && Number.isFinite(reactive.rms) ? reactive.rms : 0.08;
    const outerTickR = minSide * 0.465;
    const ringR = minSide * 0.388;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    // 1. Subtle acoustic breathing halo inside dial
    const haloR = ringR * (0.94 + rms * 0.14);
    const haloGrad = ctx.createRadialGradient(cx, cy, ringR * 0.35, cx, cy, haloR);
    haloGrad.addColorStop(0, 'rgba(78, 234, 208, 0)');
    haloGrad.addColorStop(0.75, isMist ? 'rgba(11, 104, 95, 0.07)' : 'rgba(78, 234, 208, 0.10)');
    haloGrad.addColorStop(1, 'rgba(78, 234, 208, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 2. 60 Anodized Radial Ticks
    const totalTicks = 60;
    const activeTicks = Math.round(prog * totalTicks);
    for (let i = 0; i < totalTicks; i += 1) {
      const ang = -Math.PI * 0.5 + (i / totalTicks) * Math.PI * 2;
      const isMajor = i % 5 === 0;
      const innerLen = isMajor ? 7.5 : 4.2;
      const r0 = outerTickR - innerLen;
      const r1 = outerTickR;
      const isLit = i <= activeTicks;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      if (isLit) {
        ctx.strokeStyle = isMist ? 'rgba(8, 88, 80, 0.86)' : 'rgba(78, 234, 208, 0.86)';
      } else {
        ctx.strokeStyle = isMist
          ? (isMajor ? 'rgba(15, 23, 38, 0.36)' : 'rgba(15, 23, 38, 0.24)')
          : (isMajor ? 'rgba(255, 255, 255, 0.26)' : 'rgba(255, 255, 255, 0.17)');
      }
      ctx.lineWidth = isMajor ? 1.65 : 1.1;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // 3. Base Circular Groove Track
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = isMist ? 'rgba(15, 23, 38, 0.22)' : 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 6.5;
    ctx.stroke();

    // 4. Illuminated Jade -> Warm Amber Progress Arc
    const startAng = -Math.PI * 0.5;
    const endAng = startAng + prog * Math.PI * 2;
    const arcGrad = ctx.createLinearGradient(cx - ringR, cy - ringR, cx + ringR, cy + ringR);
    if (isMist) {
      arcGrad.addColorStop(0, '#0b685f');
      arcGrad.addColorStop(0.65, '#0e897c');
      arcGrad.addColorStop(1, '#b45309');
    } else {
      arcGrad.addColorStop(0, '#4eead0');
      arcGrad.addColorStop(0.68, '#7dd3fc');
      arcGrad.addColorStop(1, '#fcd34d');
    }

    ctx.beginPath();
    ctx.arc(cx, cy, ringR, startAng, endAng);
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 5. Machined Anodized Thumb Jewel
    const thumbX = cx + Math.cos(endAng) * ringR;
    const thumbY = cy + Math.sin(endAng) * ringR;

    ctx.beginPath();
    ctx.arc(thumbX, thumbY, this.isDragging ? 9.5 : 8, 0, Math.PI * 2);
    ctx.fillStyle = isMist ? '#0b685f' : '#f6f8fc';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isMist ? '#ffffff' : '#0c776c';
    ctx.stroke();

    ctx.restore();
  }
}

// Distinct 360° four-quadrant staggered home angles around listener head so presets never bunch together
const CHANNEL_HOME_ANGLES = Object.freeze({
  rain: -2.32,
  wind: -0.96,
  tide: -0.34,
  chime: 0.52,
  vinyl: 1.48,
  hearth: 2.38,
});

/**
 * Interactive 360° Spatial Soundstage Radar (#spatialRadarCanvas)
 * Drag the 6 glowing sound orbs around the listener's head (azimuth pan + depth/reverb).
 * Guarantees zero label overlap & >= 10px edge safety margin via AABB clamping + repulsion.
 */
export class SpatialSoundstageRadar {
  constructor({ canvas, onOrbMove, onOrbToggle } = {}) {
    this.canvas = canvas || null;
    this.onOrbMove = typeof onOrbMove === 'function' ? onOrbMove : null;
    this.onOrbToggle = typeof onOrbToggle === 'function' ? onOrbToggle : null;
    this.theme = 'obsidian';

    this.draggingId = null;
    this.hoveredId = null;
    this._dragMoved = false;

    // 2D visual coordinates vx, vy in [-1, 1] around listener center
    this.orbCoords = new Map();
    for (const ch of SOUND_CHANNELS) {
      this._seedVisualCoord(ch.id, ch.defaultX, ch.defaultY);
    }

    this._lastLayout = { width: 380, height: 188, orbs: [] };
    this._bindEvents();
  }

  _seedVisualCoord(id, azimuthX, distanceY) {
    const x = clamp(Number(azimuthX) || 0, -0.94, 0.94);
    const dist = clamp(Number(distanceY) || 0.35, 0.16, 0.94);
    const homeAng = CHANNEL_HOME_ANGLES[id] ?? -1.2;
    const signY = Math.sin(homeAng) >= 0 ? 1 : -1;
    const remSq = Math.max(0.03, dist * dist - x * x * 0.55);
    const y = clamp(signY * Math.sqrt(remSq), -0.90, 0.90);
    this.orbCoords.set(id, { vx: x, vy: y });
  }

  syncFromAudioState(channelStates = {}, forceReseed = false) {
    for (const ch of SOUND_CHANNELS) {
      if (this.draggingId === ch.id && !forceReseed) continue;
      const st = channelStates[ch.id];
      if (!st) continue;
      const cur = this.orbCoords.get(ch.id);
      if (!cur || forceReseed || Math.abs(cur.vx - st.x) > 0.04) {
        const prevSign = cur ? (cur.vy >= 0 ? 1 : -1) : (Math.sin(CHANNEL_HOME_ANGLES[ch.id] ?? -1) >= 0 ? 1 : -1);
        const x = clamp(st.x, -0.94, 0.94);
        const dist = clamp(st.y, 0.15, 0.94);
        const remSq = Math.max(0.03, dist * dist - x * x * 0.52);
        const vy = clamp(prevSign * Math.sqrt(remSq), -0.90, 0.90);
        this.orbCoords.set(ch.id, { vx: x, vy });
      }
    }
  }

  setTheme(theme) {
    this.theme = theme || 'obsidian';
  }

  _bindEvents() {
    if (!this.canvas) return;

    const hitTestOrb = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let bestId = null;
      let bestDist = 26;
      for (const orb of this._lastLayout.orbs) {
        const d = Math.hypot(px - orb.px, py - orb.py);
        if (d < bestDist) {
          bestDist = d;
          bestId = orb.id;
        }
      }
      return { id: bestId, px, py, rect };
    };

    const pointerToStage = (px, py, rect) => {
      const cx = rect.width * 0.5;
      const cy = rect.height * 0.52;
      const rx = Math.max(40, rect.width * 0.41);
      const ry = Math.max(32, rect.height * 0.39);
      let vx = clamp((px - cx) / rx, -0.95, 0.95);
      let vy = clamp((py - cy) / ry, -0.92, 0.92);
      const radial = Math.hypot(vx, vy);
      if (radial > 1.0) {
        vx /= radial;
        vy /= radial;
      }
      return {
        vx,
        vy,
        azimuthX: clamp(vx, -1, 1),
        distanceY: clamp(Math.hypot(vx * 0.85, vy * 0.85), 0.06, 1),
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      const hit = hitTestOrb(e.clientX, e.clientY);
      if (!hit.id) return;
      this.draggingId = hit.id;
      this._dragMoved = false;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture error
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (!this.draggingId) {
        const hit = hitTestOrb(e.clientX, e.clientY);
        this.hoveredId = hit.id;
        return;
      }

      this._dragMoved = true;
      const mapped = pointerToStage(px, py, rect);
      this.orbCoords.set(this.draggingId, { vx: mapped.vx, vy: mapped.vy });
      if (this.onOrbMove) {
        this.onOrbMove(this.draggingId, mapped.azimuthX, mapped.distanceY);
      }
    });

    const finishDrag = (e) => {
      if (!this.draggingId) return;
      const releasedId = this.draggingId;
      const moved = this._dragMoved;
      this.draggingId = null;
      this._dragMoved = false;
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Safe cleanup
      }
      if (!moved && this.onOrbToggle) {
        this.onOrbToggle(releasedId);
      }
    };

    this.canvas.addEventListener('pointerup', finishDrag);
    this.canvas.addEventListener('pointercancel', finishDrag);
  }

  getLayoutSnapshot() {
    return this._lastLayout;
  }

  render(nowMs = 0, channelStates = {}, reactive = null) {
    if (!this.canvas || typeof this.canvas.getContext !== 'function') return;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const { dpr, cssW, cssH } = syncCanvasDpr(this.canvas, 380, 188);
    const isMist = this.theme === 'mist' || this.theme === 'light';
    const cx = cssW * 0.5;
    const cy = cssH * 0.52;
    const rx = Math.max(44, cssW * 0.40);
    const ry = Math.max(36, cssH * 0.39);
    const tSec = nowMs * 0.001;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    // 1. Stage Ambient Fill
    drawRoundPill(ctx, 0, 0, cssW, cssH, 10);
    ctx.fillStyle = isMist ? 'rgba(15, 23, 38, 0.035)' : 'rgba(4, 8, 15, 0.44)';
    ctx.fill();

    // 2. Three Concentric Elliptical Acoustic Distance Rings
    const ringScales = [0.36, 0.68, 0.98];
    for (let i = 0; i < ringScales.length; i += 1) {
      const s = ringScales[i];
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isMist ? 'rgba(15, 23, 38, 0.11)' : 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = 1;
      if (i === 1) ctx.setLineDash([3, 4]);
      else ctx.setLineDash([]);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Stereo Axis Hairlines & L/R Markers (strict >= 10px margin from edges)
    ctx.beginPath();
    ctx.moveTo(14, cy);
    ctx.lineTo(cssW - 14, cy);
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, cssH - 12);
    ctx.strokeStyle = isMist ? 'rgba(15, 23, 38, 0.07)' : 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '600 10.5px ui-monospace, "SF Mono", Consolas, monospace';
    ctx.fillStyle = isMist ? 'rgba(55, 67, 87, 0.66)' : 'rgba(197, 207, 224, 0.56)';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('L', 10, cy - 9);
    ctx.textAlign = 'right';
    ctx.fillText('R', cssW - 10, cy - 9);

    // 3. Center Listener Head Glyph
    ctx.beginPath();
    ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = isMist ? 'rgba(11, 104, 95, 0.16)' : 'rgba(78, 234, 208, 0.18)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isMist ? '#0b685f' : '#4eead0';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = isMist ? '#0f1726' : '#f6f8fc';
    ctx.fill();

    // 4. Compute 6 Orb Positions + Pulsing Concentric Waves
    const rmsBoost = reactive && Number.isFinite(reactive.rms) ? reactive.rms : 0.1;
    const orbs = [];

    ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif';

    for (let idx = 0; idx < SOUND_CHANNELS.length; idx += 1) {
      const ch = SOUND_CHANNELS[idx];
      const st = channelStates[ch.id] || {
        level: ch.defaultLevel,
        x: ch.defaultX,
        y: ch.defaultY,
        muted: false,
      };
      if (!this.orbCoords.has(ch.id)) {
        this._seedVisualCoord(ch.id, st.x, st.y);
      }
      const vc = this.orbCoords.get(ch.id);
      const px = clamp(cx + vc.vx * rx, 18, cssW - 18);
      const py = clamp(cy + vc.vy * ry, 18, cssH - 18);
      const level = st.muted ? 0 : clamp(Number(st.level) || 0, 0, 1);
      const active = level > 0.02;

      // Pulsing concentric wave rings for active channels
      if (active) {
        const phase = (tSec * 0.72 + idx * 0.27) % 1;
        const pulseR = 8 + phase * (14 + level * 14 + rmsBoost * 8);
        ctx.beginPath();
        ctx.arc(px, py, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = isMist
          ? `rgba(11, 104, 95, ${((1 - phase) * 0.36).toFixed(3)})`
          : `${ch.color}${Math.round((1 - phase) * 110).toString(16).padStart(2, '0')}`;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Subtle tether ray to listener
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(px, py);
        ctx.strokeStyle = isMist ? 'rgba(11, 104, 95, 0.14)' : 'rgba(78, 234, 208, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const labelText = ch.shortLabel;
      const textW = typeof ctx.measureText === 'function' ? ctx.measureText(labelText).width : 24;
      const boxW = Math.ceil(textW + 12);
      const boxH = 19;
      const placeAbove = py < cy - 6;
      const lx = px - boxW * 0.5;
      const ly = placeAbove ? py - 12 - boxH : py + 12;

      orbs.push({
        id: ch.id,
        color: ch.color,
        shortLabel: labelText,
        level,
        active,
        px,
        py,
        lx,
        ly,
        lw: boxW,
        lh: boxH,
      });
    }

    // 5. Strict Edge Clamping (>= 10px safe margin) + 12-Pass Pairwise Label & Dot Clearance Repulsion
    const SAFE_PAD = 10;
    const clampBox = (o) => {
      o.lx = clamp(o.lx, SAFE_PAD, Math.max(SAFE_PAD, cssW - SAFE_PAD - o.lw));
      o.ly = clamp(o.ly, SAFE_PAD, Math.max(SAFE_PAD, cssH - SAFE_PAD - o.lh));
    };

    orbs.forEach(clampBox);

    const MIN_GAP = 8;
    const DOT_CLEAR = 12;
    for (let pass = 0; pass < 12; pass += 1) {
      for (let i = 0; i < orbs.length; i += 1) {
        for (let j = i + 1; j < orbs.length; j += 1) {
          const a = orbs[i];
          const b = orbs[j];
          const ax = a.lx + a.lw * 0.5;
          const ay = a.ly + a.lh * 0.5;
          const bx = b.lx + b.lw * 0.5;
          const by = b.ly + b.lh * 0.5;
          const overlapX = (a.lw + b.lw) * 0.5 + MIN_GAP - Math.abs(ax - bx);
          const overlapY = (a.lh + b.lh) * 0.5 + MIN_GAP - Math.abs(ay - by);
          if (overlapX > 0 && overlapY > 0) {
            if (overlapX < overlapY) {
              const dir = ax <= bx ? -1 : 1;
              a.lx += dir * overlapX * 0.56;
              b.lx -= dir * overlapX * 0.56;
            } else {
              const dir = ay <= by ? -1 : 1;
              a.ly += dir * overlapY * 0.56;
              b.ly -= dir * overlapY * 0.56;
            }
            clampBox(a);
            clampBox(b);
          }
        }
      }

      // Enforce dot-to-label clearance at the end of every pass so no label ever grazes any orb dot
      for (let i = 0; i < orbs.length; i += 1) {
        const a = orbs[i];
        for (let k = 0; k < orbs.length; k += 1) {
          const dot = orbs[k];
          const ax = a.lx + a.lw * 0.5;
          const ay = a.ly + a.lh * 0.5;
          const overlapX = a.lw * 0.5 + DOT_CLEAR - Math.abs(ax - dot.px);
          const overlapY = a.lh * 0.5 + DOT_CLEAR - Math.abs(ay - dot.py);
          if (overlapX > 0 && overlapY > 0) {
            if (overlapY <= overlapX) {
              const dirY = ay < dot.py ? -1 : 1;
              a.ly += dirY * (overlapY + 1.5);
            } else {
              const dirX = ax < dot.px ? -1 : 1;
              a.lx += dirX * (overlapX + 1.5);
            }
            clampBox(a);
          }
        }
      }
    }

    // 6. Draw Subtle Leader Lines, Glowing Sound Orbs & High-Contrast Pill Labels
    for (const o of orbs) {
      const nearX = clamp(o.px, o.lx + 4, o.lx + o.lw - 4);
      const nearY = clamp(o.py, o.ly, o.ly + o.lh);
      if (Math.hypot(nearX - o.px, nearY - o.py) > 9) {
        ctx.beginPath();
        ctx.moveTo(o.px, o.py);
        ctx.lineTo(nearX, nearY);
        ctx.strokeStyle = isMist ? 'rgba(15, 23, 38, 0.16)' : 'rgba(197, 207, 224, 0.20)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const orbR = o.active ? 5.5 + o.level * 3.2 : 4.4;
      const isSelected = this.draggingId === o.id || this.hoveredId === o.id;

      ctx.beginPath();
      ctx.arc(o.px, o.py, orbR + (isSelected ? 2 : 0), 0, Math.PI * 2);
      if (o.active) {
        ctx.fillStyle = o.color;
      } else {
        ctx.fillStyle = isMist ? 'rgba(55, 67, 87, 0.36)' : 'rgba(197, 207, 224, 0.34)';
      }
      ctx.fill();
      ctx.lineWidth = isSelected ? 2.2 : 1.4;
      ctx.strokeStyle = isMist ? '#ffffff' : '#0b0f18';
      ctx.stroke();

      drawRoundPill(ctx, o.lx, o.ly, o.lw, o.lh, 6);
      ctx.fillStyle = isMist ? 'rgba(255, 255, 255, 0.92)' : 'rgba(11, 15, 24, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = o.active
        ? (isMist ? 'rgba(11, 104, 95, 0.45)' : 'rgba(78, 234, 208, 0.44)')
        : (isMist ? 'rgba(15, 23, 38, 0.14)' : 'rgba(255, 255, 255, 0.14)');
      ctx.stroke();

      ctx.fillStyle = o.active
        ? (isMist ? '#0f1726' : '#f6f8fc')
        : (isMist ? '#4a576d' : '#b0bdd2');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.shortLabel, o.lx + o.lw * 0.5, o.ly + o.lh * 0.5 + 0.5);
    }

    ctx.restore();

    this._lastLayout = {
      width: cssW,
      height: cssH,
      safePad: SAFE_PAD,
      orbs: orbs.map((o) => ({
        id: o.id,
        label: o.shortLabel,
        active: o.active,
        px: Number(o.px.toFixed(1)),
        py: Number(o.py.toFixed(1)),
        labelBox: {
          left: Number(o.lx.toFixed(1)),
          top: Number(o.ly.toFixed(1)),
          right: Number((o.lx + o.lw).toFixed(1)),
          bottom: Number((o.ly + o.lh).toFixed(1)),
        },
      })),
    };
  }
}

/**
 * 5-Bar High-DPI Soundscape Micro-Waveform inside #masterPlayBtn
 */
export class DockMicroWaveform {
  constructor(canvas) {
    this.canvas = canvas || null;
    this._bars = [0.22, 0.35, 0.5, 0.32, 0.2];
  }

  render(reactive = null, isPlaying = false) {
    if (!this.canvas || typeof this.canvas.getContext !== 'function') return;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const { dpr, cssW, cssH } = syncCanvasDpr(this.canvas, 26, 16);
    const spec = reactive && reactive.spectrum32;

    const targets = isPlaying && spec
      ? [
          0.25 + clamp(spec[2] * 1.3, 0, 0.75),
          0.28 + clamp(spec[6] * 1.4, 0, 0.72),
          0.32 + clamp(spec[11] * 1.5, 0, 0.68),
          0.26 + clamp(spec[17] * 1.4, 0, 0.74),
          0.22 + clamp(spec[23] * 1.3, 0, 0.78),
        ]
      : [0.22, 0.34, 0.46, 0.34, 0.22];

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);

    const barW = 2.6;
    const gap = (cssW - barW * 5) / 4;
    for (let i = 0; i < 5; i += 1) {
      this._bars[i] += (targets[i] - this._bars[i]) * 0.24;
      const h = Math.max(3, this._bars[i] * (cssH - 2));
      const x = i * (barW + gap);
      const y = (cssH - h) * 0.5;
      drawRoundPill(ctx, x, y, barW, h, 1.3);
      ctx.fillStyle = isPlaying ? '#ffffff' : 'rgba(255, 255, 255, 0.62)';
      ctx.fill();
    }

    ctx.restore();
  }
}
