/**
 * AuraSphere · 灵境 2.0 — 60fps Fluid Stardust Pointer & Harmonia Burst Renderer
 * Zero-per-frame-GC pre-allocated 128-slot particle pool + pre-baked 64x64 Gaussian starlight sprites
 * + 22-node segmented Bezier silk ribbon queue with automatic jump-break protection
 */

export const STARDUST_PARTICLE_CAPACITY = 128;
export const STARDUST_RIBBON_CAPACITY = 22;
export const STARDUST_SPRITE_SIZE = 64;
export const STARDUST_RIBBON_BREAK_PX = 140;

const TWO_PI = Math.PI * 2;

function clamp01(v) {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function parseHexToRgbTuple(hex, outTuple, fallbackR, fallbackG, fallbackB) {
  const s = typeof hex === 'string' ? hex.trim() : '';
  if (s.length === 7 && s.charCodeAt(0) === 35) {
    const n = parseInt(s.slice(1), 16);
    if (!Number.isNaN(n)) {
      outTuple[0] = (n >> 16) & 255;
      outTuple[1] = (n >> 8) & 255;
      outTuple[2] = n & 255;
      return;
    }
  }
  outTuple[0] = fallbackR;
  outTuple[1] = fallbackG;
  outTuple[2] = fallbackB;
}

function liftToStarlightTint(rgb, mixTowardWhite = 0.58) {
  const keep = 1 - mixTowardWhite;
  return [
    Math.min(255, Math.round(rgb[0] * keep + 255 * mixTowardWhite)),
    Math.min(255, Math.round(rgb[1] * keep + 250 * mixTowardWhite)),
    Math.min(255, Math.round(rgb[2] * keep + 240 * mixTowardWhite))
  ];
}

function allocateOffscreenSpriteCanvas(size, customFactory) {
  if (typeof customFactory === 'function') {
    try {
      const c = customFactory(size, size);
      if (c && typeof c.getContext === 'function') return c;
    } catch {
      // Fall through
    }
  }
  if (typeof OffscreenCanvas === 'function') {
    try {
      return new OffscreenCanvas(size, size);
    } catch {
      // Fall through
    }
  }
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }
  return null;
}

function bakeGaussianStarSprite(spriteCanvas, tintRgb) {
  if (!spriteCanvas || typeof spriteCanvas.getContext !== 'function') return false;
  const size = STARDUST_SPRITE_SIZE;
  spriteCanvas.width = size;
  spriteCanvas.height = size;
  const sctx = spriteCanvas.getContext('2d');
  if (!sctx || typeof sctx.createRadialGradient !== 'function') return false;

  const half = size * 0.5;
  const [r, g, b] = tintRgb;

  sctx.clearRect(0, 0, size, size);
  const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.00, 'rgba(255, 253, 248, 0.96)');
  grad.addColorStop(0.14, `rgba(${r}, ${g}, ${b}, 0.72)`);
  grad.addColorStop(0.34, `rgba(${r}, ${g}, ${b}, 0.28)`);
  grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.068)`);
  grad.addColorStop(0.86, `rgba(${r}, ${g}, ${b}, 0.012)`);
  grad.addColorStop(1.00, `rgba(${r}, ${g}, ${b}, 0.00)`);

  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, size, size);
  return true;
}

/**
 * Zero-GC fixed-pool 60fps fluid stardust trail & Harmonia burst renderer.
 */
export class StardustTrailRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas || null;
    this.ctx = this.canvas && typeof this.canvas.getContext === 'function'
      ? this.canvas.getContext('2d')
      : null;

    this.dpr = 1;
    this.cssWidth = Number(options.width || (this.canvas && this.canvas.clientWidth) || 1440);
    this.cssHeight = Number(options.height || (this.canvas && this.canvas.clientHeight) || 900);

    this.reducedMotion = Boolean(options.reducedMotion ?? this._detectReducedMotion());

    // Pre-allocated 128-slot particle pool (mutated strictly in-place)
    this._particles = Array.from({ length: STARDUST_PARTICLE_CAPACITY }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: 0,
      maxAge: 1,
      radius: 8,
      peakAlpha: 0.65,
      swirl: 0,
      spriteIndex: 0,
      r: 252,
      g: 235,
      b: 204
    }));
    this._particleCursor = 0;
    this._activeParticleCount = 0;

    // Pre-allocated 22-node Bezier silk ribbon ring buffer with stroke-break flags
    this._ribbonPool = Array.from({ length: STARDUST_RIBBON_CAPACITY }, () => ({
      active: false,
      x: 0,
      y: 0,
      age: 0,
      maxAge: 0.56,
      width: 2.0,
      breakBefore: false
    }));
    this._ribbonHead = 0;
    this._ribbonCount = 0;

    // High-luminance starlight palette cache (avoids dark slate secondary tones)
    this._lastGlowHex = '';
    this._lastAccentHex = '';
    this._rawGlow = [247, 201, 126];
    this._rawAccent = [232, 168, 90];
    this._tintSlots = [
      [252, 234, 202],
      [246, 218, 182],
      [255, 247, 232]
    ];

    // Pre-baked 64x64 Gaussian radial glow sprites (zero per-frame gradient allocation)
    this._spriteFactory = typeof options.createSpriteCanvas === 'function' ? options.createSpriteCanvas : null;
    this._sprites = [
      allocateOffscreenSpriteCanvas(STARDUST_SPRITE_SIZE, this._spriteFactory),
      allocateOffscreenSpriteCanvas(STARDUST_SPRITE_SIZE, this._spriteFactory),
      allocateOffscreenSpriteCanvas(STARDUST_SPRITE_SIZE, this._spriteFactory)
    ];
    this._spritesReady = false;
    this._rebakeSprites();

    // Pointer kinematics & deterministic pseudo-random phase counter
    this._hasPointer = false;
    this._lastNormX = 0.5;
    this._lastNormY = 0.5;
    this._rngPhase = 1;

    this.resize();
  }

  _detectReducedMotion() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch {
        return false;
      }
    }
    return false;
  }

  _nextUnitRand() {
    this._rngPhase = (this._rngPhase * 1664525 + 1013904223) >>> 0;
    return this._rngPhase / 4294967296;
  }

  _rebakeSprites() {
    const b0 = bakeGaussianStarSprite(this._sprites[0], this._tintSlots[0]);
    const b1 = bakeGaussianStarSprite(this._sprites[1], this._tintSlots[1]);
    const b2 = bakeGaussianStarSprite(this._sprites[2], this._tintSlots[2]);
    this._spritesReady = Boolean(b0 && b1 && b2);
  }

  _syncPaletteCache(palette) {
    if (!palette || typeof palette !== 'object') return;
    let changed = false;
    if (palette.glow && palette.glow !== this._lastGlowHex) {
      this._lastGlowHex = palette.glow;
      parseHexToRgbTuple(palette.glow, this._rawGlow, 247, 201, 126);
      this._tintSlots[0] = liftToStarlightTint(this._rawGlow, 0.54);
      changed = true;
    }
    if (palette.accent && palette.accent !== this._lastAccentHex) {
      this._lastAccentHex = palette.accent;
      parseHexToRgbTuple(palette.accent, this._rawAccent, 232, 168, 90);
      this._tintSlots[1] = liftToStarlightTint(this._rawAccent, 0.58);
      changed = true;
    }
    if (changed) {
      this._tintSlots[2] = [255, 247, 232];
      this._rebakeSprites();
    }
  }

  resize(explicitWidth, explicitHeight, explicitDpr) {
    const dpr = Math.min(
      2,
      Math.max(
        1,
        Number(explicitDpr || (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1)
      )
    );
    const cssW = Math.max(
      1,
      Number(
        explicitWidth ||
        (this.canvas && this.canvas.clientWidth) ||
        (typeof window !== 'undefined' ? window.innerWidth : 0) ||
        (this.canvas && this.canvas.width) ||
        1440
      )
    );
    const cssH = Math.max(
      1,
      Number(
        explicitHeight ||
        (this.canvas && this.canvas.clientHeight) ||
        (typeof window !== 'undefined' ? window.innerHeight : 0) ||
        (this.canvas && this.canvas.height) ||
        900
      )
    );

    this.dpr = dpr;
    this.cssWidth = cssW;
    this.cssHeight = cssH;

    if (this.canvas) {
      const targetW = Math.max(1, Math.round(cssW * dpr));
      const targetH = Math.max(1, Math.round(cssH * dpr));
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
    }
  }

  setReducedMotion(flag) {
    const next = Boolean(flag);
    this.reducedMotion = next;
    if (next) {
      this.clear();
    }
  }

  _pushRibbonNode(px, py, speedPx, breakBefore = false) {
    let writeIdx;
    if (this._ribbonCount < STARDUST_RIBBON_CAPACITY) {
      writeIdx = (this._ribbonHead + this._ribbonCount) % STARDUST_RIBBON_CAPACITY;
      this._ribbonCount += 1;
    } else {
      writeIdx = this._ribbonHead;
      this._ribbonHead = (this._ribbonHead + 1) % STARDUST_RIBBON_CAPACITY;
    }
    const node = this._ribbonPool[writeIdx];
    node.active = true;
    node.x = px;
    node.y = py;
    node.age = 0;
    node.maxAge = 0.56;
    node.width = Math.min(4.8, 1.4 + speedPx * 0.032);
    node.breakBefore = Boolean(breakBefore);
  }

  _emitParticle(px, py, vx, vy, maxAge, radius, peakAlpha, swirl, colorIndex) {
    const slot = this._particles[this._particleCursor];
    this._particleCursor = (this._particleCursor + 1) % STARDUST_PARTICLE_CAPACITY;

    if (!slot.active) {
      this._activeParticleCount += 1;
    }
    const spriteIndex = colorIndex % 3;
    const rgb = this._tintSlots[spriteIndex];
    slot.active = true;
    slot.x = px;
    slot.y = py;
    slot.vx = vx;
    slot.vy = vy;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.radius = radius;
    slot.peakAlpha = peakAlpha;
    slot.swirl = swirl;
    slot.spriteIndex = spriteIndex;
    slot.r = rgb[0];
    slot.g = rgb[1];
    slot.b = rgb[2];
  }

  recordPointer(normX, normY, palette = {}) {
    this._syncPaletteCache(palette);
    const nx = clamp01(normX);
    const ny = clamp01(normY);

    if (this.reducedMotion) {
      this._lastNormX = nx;
      this._lastNormY = ny;
      this._hasPointer = true;
      return;
    }

    const px = nx * this.cssWidth;
    const py = ny * this.cssHeight;

    if (!this._hasPointer) {
      this._lastNormX = nx;
      this._lastNormY = ny;
      this._hasPointer = true;
      this._pushRibbonNode(px, py, 12, true);
      const angle = this._nextUnitRand() * TWO_PI;
      this._emitParticle(
        px,
        py,
        Math.cos(angle) * 18,
        Math.sin(angle) * 18 - 8,
        0.78,
        6.5,
        0.52,
        (this._nextUnitRand() - 0.5) * 3.0,
        2
      );
      return;
    }

    const rawDx = px - this._lastNormX * this.cssWidth;
    const rawDy = py - this._lastNormY * this.cssHeight;
    const distPx = Math.hypot(rawDx, rawDy);

    if (distPx < 1.5 && this._ribbonCount > 0) {
      return;
    }

    this._lastNormX = nx;
    this._lastNormY = ny;

    // Break Bezier stroke cleanly when pointer teleports across screen (> 140px)
    const isJumpBreak = distPx > STARDUST_RIBBON_BREAK_PX;
    const effectiveSpeed = isJumpBreak ? 22 : distPx;
    const dx = isJumpBreak ? 0 : rawDx;
    const dy = isJumpBreak ? 0 : rawDy;

    this._pushRibbonNode(px, py, effectiveSpeed, isJumpBreak);

    const spawnCount = isJumpBreak ? 2 : (distPx > 44 ? 3 : distPx > 14 ? 2 : 1);
    for (let i = 0; i < spawnCount; i += 1) {
      const t = (i + 1) / spawnCount;
      const jitterR = 3 + this._nextUnitRand() * 9;
      const jitterA = this._nextUnitRand() * TWO_PI;
      const sx = px - dx * (1 - t) * 0.58 + Math.cos(jitterA) * jitterR;
      const sy = py - dy * (1 - t) * 0.58 + Math.sin(jitterA) * jitterR;
      const angle = this._nextUnitRand() * TWO_PI;
      const radialSpeed = 14 + this._nextUnitRand() * 38;
      const vx = dx * 0.85 + Math.cos(angle) * radialSpeed;
      const vy = dy * 0.85 + Math.sin(angle) * radialSpeed - 9;
      const maxAge = 0.72 + this._nextUnitRand() * 0.58;
      const radius = 5.2 + this._nextUnitRand() * 6.8;
      const peakAlpha = 0.44 + this._nextUnitRand() * 0.28;
      const swirl = (this._nextUnitRand() - 0.5) * 3.8;
      this._emitParticle(sx, sy, vx, vy, maxAge, radius, peakAlpha, swirl, this._particleCursor);
    }
  }

  spawnHarmoniaBurst(normX, normY, palette = {}, worldId = 'kyoto-rain') {
    this._syncPaletteCache(palette);
    if (this.reducedMotion) {
      return 0;
    }

    const px = clamp01(normX) * this.cssWidth;
    const py = clamp01(normY) * this.cssHeight;
    const count = 14;

    const upwardBias =
      worldId === 'kyoto-rain' || worldId === 'alpine-hearth' || worldId === 'abyssal-glow'
        ? -42
        : worldId === 'aurora-fjord'
          ? -22
          : -12;
    const horizontalStretch = worldId === 'golden-coast' ? 1.55 : worldId === 'aurora-fjord' ? 1.30 : 1.0;

    for (let i = 0; i < count; i += 1) {
      const baseAngle = (i / count) * TWO_PI + (this._nextUnitRand() - 0.5) * 0.34;
      // Airy initial blossom corona (10..36px) prevents cauliflower clumping on short shutter frames
      const initCorona = 10 + this._nextUnitRand() * 26;
      const sx = px + Math.cos(baseAngle) * initCorona * horizontalStretch;
      const sy = py + Math.sin(baseAngle) * initCorona * 0.82;

      const speed = 28 + this._nextUnitRand() * 68;
      const vx = Math.cos(baseAngle) * speed * horizontalStretch;
      const vy = Math.sin(baseAngle) * speed + upwardBias;
      const maxAge = 0.88 + this._nextUnitRand() * 0.72;

      // Astronomical magnitude hierarchy: 3 primary stars, 5 shimmer motes, 6 micro-stardust grains
      const isPrimary = i % 5 === 0;
      const isMedium = !isPrimary && i % 2 === 1;
      const radius = isPrimary
        ? 11.5 + this._nextUnitRand() * 4.0
        : isMedium
          ? 7.5 + this._nextUnitRand() * 2.8
          : 4.5 + this._nextUnitRand() * 2.2;
      const peakAlpha = isPrimary ? 0.78 : isMedium ? 0.56 : 0.40;
      const swirl = (this._nextUnitRand() - 0.5) * 3.4;

      this._emitParticle(sx, sy, vx, vy, maxAge, radius, peakAlpha, swirl, i);
    }
    return count;
  }

  stepAndRender(dtSec) {
    const dt = Math.max(0, Math.min(0.1, Number.isFinite(dtSec) ? dtSec : 1 / 60));

    // 1. Step 22-node Bezier ribbon queue lifetimes in-place
    let expiredFromHead = 0;
    for (let i = 0; i < this._ribbonCount; i += 1) {
      const idx = (this._ribbonHead + i) % STARDUST_RIBBON_CAPACITY;
      const node = this._ribbonPool[idx];
      node.age += dt;
      if (node.age >= node.maxAge && i === expiredFromHead) {
        node.active = false;
        expiredFromHead += 1;
      }
    }
    if (expiredFromHead > 0) {
      this._ribbonHead = (this._ribbonHead + expiredFromHead) % STARDUST_RIBBON_CAPACITY;
      this._ribbonCount -= expiredFromHead;
    }

    // 2. Step 128-slot particle pool with micro-vortex drift & exp(-dt * 2.6) damping
    const damping = Math.exp(-dt * 2.6);
    let liveParticles = 0;
    for (let i = 0; i < STARDUST_PARTICLE_CAPACITY; i += 1) {
      const p = this._particles[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        continue;
      }
      const swirlAngle = p.swirl * dt;
      const cs = Math.cos(swirlAngle);
      const sn = Math.sin(swirlAngle);
      const rvx = (p.vx * cs - p.vy * sn) * damping;
      const rvy = (p.vx * sn + p.vy * cs) * damping - 6.5 * dt;
      p.vx = rvx;
      p.vy = rvy;
      p.x += rvx * dt;
      p.y += rvy * dt;
      liveParticles += 1;
    }
    this._activeParticleCount = liveParticles;

    // 3. Render onto transparent overlay Canvas2D when context is available
    if (!this.ctx || !this.canvas) {
      return;
    }

    const ctx = this.ctx;
    const pixelW = this.canvas.width || Math.round(this.cssWidth * this.dpr);
    const pixelH = this.canvas.height || Math.round(this.cssHeight * this.dpr);

    ctx.save();
    ctx.clearRect(0, 0, pixelW, pixelH);

    if (this._ribbonCount === 0 && liveParticles === 0) {
      ctx.restore();
      return;
    }

    if (typeof ctx.scale === 'function' && this.dpr !== 1) {
      ctx.scale(this.dpr, this.dpr);
    }
    ctx.globalCompositeOperation = 'lighter';

    // Draw gossamer segmented quadratic Bezier glowing silk ribbon (respecting jump breaks)
    if (this._ribbonCount >= 2) {
      ctx.lineCap = 'round';
      const glow = this._tintSlots[0];
      const star = this._tintSlots[2];

      for (let i = 0; i < this._ribbonCount - 1; i += 1) {
        const n0 = this._ribbonPool[(this._ribbonHead + i) % STARDUST_RIBBON_CAPACITY];
        const n1 = this._ribbonPool[(this._ribbonHead + i + 1) % STARDUST_RIBBON_CAPACITY];
        if (n1.breakBefore) continue;

        const life = Math.max(0, 1 - n1.age / n1.maxAge);
        const progress = (i + 1) / this._ribbonCount;
        const auraAlpha = life * progress * 0.16;
        const coreAlpha = life * progress * 0.48;
        if (coreAlpha <= 0.008) continue;

        const hasValidPrev = i > 0 && !n0.breakBefore;
        const prev = hasValidPrev
          ? this._ribbonPool[(this._ribbonHead + i - 1) % STARDUST_RIBBON_CAPACITY]
          : n0;
        const startX = hasValidPrev ? (prev.x + n0.x) * 0.5 : n0.x;
        const startY = hasValidPrev ? (prev.y + n0.y) * 0.5 : n0.y;

        const hasNextCont = i + 2 < this._ribbonCount &&
          !this._ribbonPool[(this._ribbonHead + i + 2) % STARDUST_RIBBON_CAPACITY].breakBefore;
        const endX = hasNextCont ? (n0.x + n1.x) * 0.5 : n1.x;
        const endY = hasNextCont ? (n0.y + n1.y) * 0.5 : n1.y;

        const taper = 0.38 + 0.62 * progress;

        // Soft outer starlight aura
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(n0.x, n0.y, endX, endY);
        ctx.strokeStyle = `rgba(${glow[0]}, ${glow[1]}, ${glow[2]}, ${auraAlpha.toFixed(3)})`;
        ctx.lineWidth = n1.width * taper * 2.1;
        ctx.stroke();

        // Crisp gossamer luminous core thread
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(n0.x, n0.y, endX, endY);
        ctx.strokeStyle = `rgba(${star[0]}, ${star[1]}, ${star[2]}, ${coreAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.9, n1.width * taper * 0.55);
        ctx.stroke();
      }
    }

    // Draw active stardust particles using pre-baked 64x64 Gaussian radial glow sprites
    for (let i = 0; i < STARDUST_PARTICLE_CAPACITY; i += 1) {
      const p = this._particles[i];
      if (!p.active) continue;
      const lifeRatio = 1 - p.age / p.maxAge;
      const fadeIn = Math.min(1, 0.38 + p.age * 7.5);
      const env = fadeIn * lifeRatio * lifeRatio * p.peakAlpha;
      if (env <= 0.01) continue;

      const drawR = p.radius * (0.72 + 0.32 * lifeRatio);
      const sprite = this._spritesReady ? this._sprites[p.spriteIndex] : null;

      if (sprite && typeof ctx.drawImage === 'function') {
        ctx.globalAlpha = env;
        ctx.drawImage(sprite, p.x - drawR, p.y - drawR, drawR * 2, drawR * 2);
      } else if (typeof ctx.createRadialGradient === 'function') {
        ctx.globalAlpha = 1;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, drawR);
        grad.addColorStop(0.0, `rgba(255, 253, 248, ${(env * 0.95).toFixed(3)})`);
        grad.addColorStop(0.32, `rgba(${p.r}, ${p.g}, ${p.b}, ${(env * 0.34).toFixed(3)})`);
        grad.addColorStop(1.0, `rgba(${p.r}, ${p.g}, ${p.b}, 0.000)`);
        ctx.fillStyle = grad;
        ctx.fillRect(p.x - drawR, p.y - drawR, drawR * 2, drawR * 2);
      }
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  renderFrame(dtSec) {
    this.stepAndRender(dtSec);
  }

  clear() {
    for (let i = 0; i < STARDUST_PARTICLE_CAPACITY; i += 1) {
      this._particles[i].active = false;
    }
    for (let i = 0; i < STARDUST_RIBBON_CAPACITY; i += 1) {
      this._ribbonPool[i].active = false;
      this._ribbonPool[i].breakBefore = false;
    }
    this._activeParticleCount = 0;
    this._ribbonHead = 0;
    this._ribbonCount = 0;
    this._hasPointer = false;

    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width || 0, this.canvas.height || 0);
    }
  }

  destroy() {
    this.clear();
  }

  getState() {
    let breakSegments = 0;
    for (let i = 0; i < this._ribbonCount; i += 1) {
      const node = this._ribbonPool[(this._ribbonHead + i) % STARDUST_RIBBON_CAPACITY];
      if (node.breakBefore) breakSegments += 1;
    }
    return {
      activeParticles: this._activeParticleCount,
      ribbonNodes: this._ribbonCount,
      ribbonSegments: breakSegments,
      spritesReady: this._spritesReady,
      reducedMotion: this.reducedMotion
    };
  }
}
