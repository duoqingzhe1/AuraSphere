/**
 * Purpose: Headless Edge 2x Retina E2E, Spatial Instrument/Circadian/Sleep Functional & 24-Point Consumer Design Audit Suite for AuraSphere 2.0.0
 * Input: Single-file offline bundle `dist/index.html` loaded strictly via `file://` protocol
 * Output: Structured JSON audit report + 12 high-DPI (deviceScaleFactor=2) Retina PNG screenshots
 * Run: `node qc/aurasphere-e2e.cjs [path/to/dist/index.html]`
 * Dependencies: Local Playwright core + system Microsoft Edge (`msedge.exe`), zero external network requests
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..');
const targetArg = process.argv[2] || path.resolve(ROOT, 'dist/index.html');
const targetPath = path.resolve(targetArg);
const targetUrl = /^https?:\/\//i.test(targetArg) ? targetArg : pathToFileURL(targetPath).href;
const shotDir = process.env.AURASPHERE_SHOT_DIR
  ? path.resolve(process.env.AURASPHERE_SHOT_DIR)
  : path.resolve(ROOT, 'qc', 'screenshots_v2');

const BANNED_DEFENSIVE_PATTERN =
  '\\u9057\\u61be\\u7684\\u662f|\\u4ec5|\\u53ea\\u662f|\\u6548\\u679c\\u6709\\u9650|\\u521d\\u6b65|\\u6709\\u5f85\\u8fdb\\u4e00\\u6b65\\u7814\\u7a76|\\u4e0d\\u96be\\u770b\\u51fa|\\u67d0\\u79cd\\u7a0b\\u5ea6\\u4e0a|\\u4f60\\u53ef\\u80fd\\u4f1a\\u95ee|\\u9700\\u8981\\u6307\\u51fa\\u7684\\u662f|\\u4f17\\u6240\\u5468\\u77e5|\\u4e0d\\u80fd\\u6392\\u9664';

const BANNED_DOMAIN_PATTERN =
  '\\u79d1\\u7814|\\u5316\\u5b66|\\u5b9e\\u9a8c|\\u9ad8\\u5206\\u5b50|\\u5171\\u6df7|\\u70e7\\u8680|\\u76f8\\u7574|\\u6c27\\u4e59\\u7094|\\u7845\\u6a61\\u80f6|\\u78b3\\u7ea4\\u7ef4|\\u786b\\u5316|\\u5bc6\\u70bc|\\u5f00\\u9898|\\u6587\\u732e|\\u8bba\\u6587|\\u5ba1\\u7a3f|\\u8bfe\\u9898\\u7ec4|\\u5b9e\\u9a8c\\u5ba4|\\u805a\\u5408\\u7269|\\u5f39\\u6027\\u4f53|\\u70ed\\u89e3|\\u9676\\u74f7\\u5316|\\u0063\\u0061\\u0068\\u006e\\u002d\\u0068\\u0069\\u006c\\u006c\\u0069\\u0061\\u0072\\u0064|\\u0066\\u006c\\u006f\\u0072\\u0079\\u002d\\u0068\\u0075\\u0067\\u0067\\u0069\\u006e\\u0073|\\b\\u0065\\u0070\\u0064\\u006d\\b|\\b\\u0070\\u0076\\u006d\\u0071\\b|\\b\\u0070\\u006f\\u0073\\u0073\\b|\\u0061\\u0062\\u006c\\u0061\\u0074\\u0069\\u006f\\u006e|\\u0070\\u006f\\u006c\\u0079\\u006d\\u0065\\u0072|\\u0076\\u0075\\u006c\\u0063\\u0061\\u006e\\u0069\\u007a';

const BANNED_DEFENSIVE_RE = new RegExp(BANNED_DEFENSIVE_PATTERN, 'g');
const BANNED_DOMAIN_RE = new RegExp(BANNED_DOMAIN_PATTERN, 'gi');

function collectTextFiles(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  for (const ent of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, ent.name);
    if (ent.isDirectory()) {
      collectTextFiles(full, out);
    } else if (/\.(mjs|cjs|js|css|html|md|json)$/i.test(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

function auditRepositoryFileHygiene(bundlePath) {
  const filesToScan = [
    ...collectTextFiles(path.join(ROOT, 'src')),
    ...collectTextFiles(path.join(ROOT, 'docs')),
    bundlePath
  ];

  for (const filePath of filesToScan) {
    const rel = path.relative(ROOT, filePath);
    const raw = fs.readFileSync(filePath, 'utf8');

    assert.equal(raw.includes('\r'), false, `${rel} must use strict LF (CR = 0)`);

    if (!/\.md$/i.test(filePath)) {
      assert.equal(
        /transition\s*:\s*all\b/i.test(raw),
        false,
        `Gate A10 violation in ${rel}: must contain 0 transition: all`
      );
    }

    const defHits = raw.match(BANNED_DEFENSIVE_RE) || [];
    assert.deepEqual(defHits, [], `${rel} hit banned defensive words: ${defHits.join(', ')}`);

    const domHits = raw.match(BANNED_DOMAIN_RE) || [];
    assert.deepEqual(domHits, [], `Gate A20 violation in ${rel}: hit banned non-consumer domain words: ${domHits.join(', ')}`);
  }

  return filesToScan.length;
}

function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    process.env.APPDATA && path.join(process.env.APPDATA, 'npm/node_modules/@playwright/mcp/node_modules/playwright'),
    path.join(os.homedir(), 'AppData/Roaming/npm/node_modules/@playwright/mcp/node_modules/playwright'),
    'playwright'
  ].filter(Boolean);
  for (const cand of candidates) {
    try {
      return require(cand);
    } catch {}
  }
  throw new Error('Playwright runtime not found. Set PLAYWRIGHT_PATH to local playwright module.');
}

function resolveEdgePath() {
  if (process.env.EDGE_PATH && fs.existsSync(process.env.EDGE_PATH)) return process.env.EDGE_PATH;
  if (process.platform === 'win32') {
    const candidates = [
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
}

function readPngDimensions(buf) {
  assert.ok(buf.length >= 24, 'PNG file too short');
  assert.equal(buf.readUInt32BE(0), 0x89504e47, 'Invalid PNG signature');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20)
  };
}

async function hideToast(page) {
  await page.evaluate(() => {
    const t = document.getElementById('auraToast');
    if (t) {
      t.style.transition = 'none';
      t.setAttribute('data-show', 'false');
      t.style.opacity = '0';
      void t.offsetWidth;
    }
  });
}

async function assertZeroOverflowAndSpatialBounds(page, label, checkRestRatio = false) {
  const report = await page.evaluate(({ checkRatio }) => {
    const issues = [];
    const doc = document.documentElement;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (doc.scrollWidth > doc.clientWidth + 1) {
      issues.push(`documentElement scrollWidth ${doc.scrollWidth} > clientWidth ${doc.clientWidth}`);
    }
    if (doc.scrollHeight > doc.clientHeight + 2) {
      issues.push(`documentElement scrollHeight ${doc.scrollHeight} > clientHeight ${doc.clientHeight}`);
    }

    for (const canvasId of ['worldCanvas', 'stardustCanvas']) {
      const c = document.getElementById(canvasId);
      if (!c) {
        issues.push(`missing #${canvasId}`);
      } else {
        const cr = c.getBoundingClientRect();
        if (Math.abs(cr.width - vw) > 2 || Math.abs(cr.height - vh) > 2) {
          issues.push(`#${canvasId} not full-bleed: ${cr.width.toFixed(1)}x${cr.height.toFixed(1)} vs ${vw}x${vh}`);
        }
      }
    }

    const podSelectors = [
      '#topBar',
      '#flowTimerPod',
      '#harmoniaPod',
      '#spatialDock',
      '#mixerDrawer',
      '#breathDrawer',
      '#journalDrawer',
      '#statsDrawer'
    ];

    const visibleBoxes = [];

    for (const sel of podSelectors) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const st = getComputedStyle(el);
      if (el.hidden || st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) continue;
      if ((el.classList.contains('spatial-drawer') || sel === '#harmoniaPod') && el.getAttribute('data-open') !== 'true') continue;
      if (document.body.dataset.zen === 'true' && ['#topBar', '#flowTimerPod', '#harmoniaPod', '#spatialDock'].includes(sel)) continue;

      const r = el.getBoundingClientRect();
      if (r.left < -1.5 || r.right > vw + 1.5) {
        issues.push(`${sel} exceeds viewport width: [${r.left.toFixed(1)}, ${r.right.toFixed(1)}] vs ${vw}`);
      }
      if (r.top < -1.5 || r.bottom > vh + 1.5) {
        issues.push(`${sel} exceeds viewport height: [${r.top.toFixed(1)}, ${r.bottom.toFixed(1)}] vs ${vh}`);
      }
      visibleBoxes.push({ sel, r });
    }

    // Strict 2D AABB pairwise zero-overlap check across visible floating pods & desktop drawers
    // (On mobile <= 768px, .spatial-drawer is a modal-style iOS Bottom Sheet over #drawerScrim)
    for (let i = 0; i < visibleBoxes.length; i += 1) {
      for (let j = i + 1; j < visibleBoxes.length; j += 1) {
        const a = visibleBoxes[i];
        const b = visibleBoxes[j];
        const aIsMobileSheet = vw <= 768 && a.sel.endsWith('Drawer');
        const bIsMobileSheet = vw <= 768 && b.sel.endsWith('Drawer');
        if (aIsMobileSheet || bIsMobileSheet) continue;

        const overlapX = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const overlapY = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (overlapX > 1.5 && overlapY > 1.5) {
          issues.push(`${a.sel} overlaps ${b.sel} by ${overlapX.toFixed(1)}x${overlapY.toFixed(1)}px`);
        }
      }
    }

    // Gate A01: Resting desktop chrome area <= 21% (>= 79% unobstructed living world)
    if (checkRatio && document.body.dataset.zen !== 'true') {
      const topR = document.getElementById('topBar')?.getBoundingClientRect();
      const heroR = document.getElementById('flowTimerPod')?.getBoundingClientRect();
      const dockR = document.getElementById('spatialDock')?.getBoundingClientRect();
      if (topR && heroR && dockR) {
        const chromeArea =
          Math.max(0, topR.width * topR.height) +
          Math.max(0, heroR.width * heroR.height) +
          Math.max(0, dockR.width * dockR.height);
        const ratio = chromeArea / Math.max(1, vw * vh);
        if (ratio > 0.22) {
          issues.push(`Gate A01 violation: resting pods occupy ${(ratio * 100).toFixed(1)}% > 22% of living canvas`);
        }
      }
    }

    // Gate A09: #worldTabsGlider must align strictly within <= 2px of active .world-tab
    if (document.body.dataset.zen !== 'true') {
      const activeTab = document.querySelector('.world-tab[aria-selected="true"]');
      const glider = document.getElementById('worldTabsGlider');
      if (activeTab && glider) {
        const tr = activeTab.getBoundingClientRect();
        const gr = glider.getBoundingClientRect();
        if (Math.abs(gr.left - tr.left) > 2.2 || Math.abs(gr.width - tr.width) > 2.2) {
          issues.push(`Gate A09 violation: #worldTabsGlider [${gr.left.toFixed(1)}, w=${gr.width.toFixed(1)}] misaligned with active tab [${tr.left.toFixed(1)}, w=${tr.width.toFixed(1)}]`);
        }
      }
    }

    // Gate A06: Max 1 spatial-drawer open at any time; on mobile (<= 768px) Harmonia & drawers are mutually exclusive
    const openDrawers = Array.from(document.querySelectorAll('.spatial-drawer[data-open="true"]')).map((d) => d.id);
    if (openDrawers.length > 1) {
      issues.push(`Gate A06 violation: multiple drawers open simultaneously (${openDrawers.join(', ')})`);
    }
    const harmoniaOpen = document.getElementById('harmoniaPod')?.getAttribute('data-open') === 'true';
    if (vw <= 768 && harmoniaOpen && openDrawers.length > 0) {
      issues.push(`Mobile exclusivity violation: #harmoniaPod and ${openDrawers.join(', ')} open together at ${vw}px`);
    }

    return issues;
  }, { checkRatio: checkRestRatio });

  assert.deepEqual(report, [], `${label} spatial/overflow violations: ${report.join(' | ')}`);
}

async function auditConsumerOpticalGates(page, themeName) {
  return page.evaluate((tName) => {
    function parseRgba(str) {
      const m = String(str || '').match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    }
    function composite(fg, bg) {
      const a = fg.a + bg.a * (1 - fg.a);
      if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
      return {
        r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
        g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
        b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
        a
      };
    }
    function effectiveBgOverBackdrop(el, shaderRgb) {
      const chain = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const bg = parseRgba(getComputedStyle(cur).backgroundColor);
        if (bg && bg.a > 0) chain.unshift(bg);
        cur = cur.parentElement;
      }
      let acc = { ...shaderRgb, a: 1 };
      for (const layer of chain) acc = composite(layer, acc);
      return acc;
    }
    function relLum({ r, g, b }) {
      const chan = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
    }
    function contrastRatio(c1, c2) {
      const l1 = relLum(c1);
      const l2 = relLum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    const darkAuroraBg = { r: 6, g: 9, b: 17 };
    const brightGoldenBg = { r: 246, g: 196, b: 120 };

    const titleEl = document.querySelector('.brand-name');
    const badgeEl = document.getElementById('activeWorldTitle');
    const timerEl = document.getElementById('timerDisplay');
    const clockEl = document.getElementById('heroClock');
    const subEl = document.getElementById('activeWorldSubtitle');
    const ctaEl = document.getElementById('timerToggleBtn');
    const podEl = document.getElementById('flowTimerPod');

    const titleFg = parseRgba(getComputedStyle(titleEl).color);
    const badgeFg = parseRgba(getComputedStyle(badgeEl).color);
    const timerFg = parseRgba(getComputedStyle(timerEl).color);
    const clockFg = parseRgba(getComputedStyle(clockEl).color);
    const subFg = parseRgba(getComputedStyle(subEl).color);
    const ctaFg = parseRgba(getComputedStyle(ctaEl).color);

    const contrasts = {
      theme: tName,
      titleOverDarkShader: Number(contrastRatio(titleFg, effectiveBgOverBackdrop(titleEl, darkAuroraBg)).toFixed(2)),
      titleOverBrightShader: Number(contrastRatio(titleFg, effectiveBgOverBackdrop(titleEl, brightGoldenBg)).toFixed(2)),
      badgeOverBrightShader: Number(contrastRatio(badgeFg, effectiveBgOverBackdrop(badgeEl, brightGoldenBg)).toFixed(2)),
      timerOverDarkShader: Number(contrastRatio(timerFg, effectiveBgOverBackdrop(timerEl, darkAuroraBg)).toFixed(2)),
      timerOverBrightShader: Number(contrastRatio(timerFg, effectiveBgOverBackdrop(timerEl, brightGoldenBg)).toFixed(2)),
      clockOverBrightShader: Number(contrastRatio(clockFg, effectiveBgOverBackdrop(clockEl, brightGoldenBg)).toFixed(2)),
      subOverDarkShader: Number(contrastRatio(subFg, effectiveBgOverBackdrop(subEl, darkAuroraBg)).toFixed(2)),
      subOverBrightShader: Number(contrastRatio(subFg, effectiveBgOverBackdrop(subEl, brightGoldenBg)).toFixed(2)),
      ctaContrast: Number(contrastRatio(ctaFg, effectiveBgOverBackdrop(ctaEl, darkAuroraBg)).toFixed(2))
    };

    const podStyle = getComputedStyle(podEl);
    const backdrop = podStyle.backdropFilter || podStyle.webkitBackdropFilter || '';
    const boxShadow = podStyle.boxShadow || '';
    const podRadius = parseFloat(podStyle.borderRadius);

    // Gate A01 exact resting chrome coverage ratio
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const r1 = document.getElementById('topBar').getBoundingClientRect();
    const r2 = document.getElementById('flowTimerPod').getBoundingClientRect();
    const r3 = document.getElementById('spatialDock').getBoundingClientRect();
    const chromePct = Number((((r1.width * r1.height + r2.width * r2.height + r3.width * r3.height) / (vw * vh)) * 100).toFixed(1));

    // Gate A07 tabular-nums check across 1.0 + 2.0 numeric telemetry
    const tabularSelectors = [
      '#timerDisplay',
      '#heroClock',
      '#heroTodayMinutes',
      '#masterVolumeVal',
      '#harmoniaChordBadge',
      '#sleepQuickLabel',
      '#sleepRitualStatusText',
      '.harmonia-note'
    ];
    const nonTabular = tabularSelectors.filter((s) => {
      const el = document.querySelector(s);
      if (!el) return true;
      const st = getComputedStyle(el);
      return !st.fontVariantNumeric.includes('tabular-nums') && !st.fontFeatureSettings.includes('tnum');
    });

    // Gate A08 zero Emoji check
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;
    const emojiCount = (document.body.innerText.match(emojiRe) || []).length;

    return {
      contrasts,
      chromePct,
      livingWorldUnobstructedPct: Number((100 - chromePct).toFixed(1)),
      hasBackdropBlur: backdrop.includes('blur'),
      hasSpecularRim: boxShadow.includes('inset'),
      podRadius,
      nonTabular,
      emojiCount
    };
  }, themeName);
}

(async () => {
  assert.ok(fs.existsSync(targetPath), `Target bundle not found: ${targetPath}`);
  const filesAudited = auditRepositoryFileHygiene(targetPath);

  fs.mkdirSync(shotDir, { recursive: true });
  for (const oldFile of fs.readdirSync(shotDir)) {
    if (oldFile.endsWith('.png')) {
      fs.unlinkSync(path.join(shotDir, oldFile));
    }
  }

  const { chromium } = loadPlaywright();
  const executablePath = resolveEdgePath();

  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ['--no-first-run', '--disable-background-networking', '--mute-audio']
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      acceptDownloads: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);

    const errors = [];
    const externalRequests = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });
    page.on('request', (req) => {
      const u = req.url();
      if (/^https?:\/\//i.test(u)) externalRequests.push(u);
    });

    // 1. Cold Boot Speed, Gate A01 (>= 79% Unobstructed Canvas), Stardust Mouse Sweep & Shot 01
    const bootT0 = Date.now();
    await page.goto(targetUrl);
    await page.waitForFunction(() => Boolean(window.__AURASPHERE__ && window.__AURASPHERE__.version === '2.0.0' && window.__AURASPHERE__.getState().worldEngine));
    const bootMs = Date.now() - bootT0;
    assert.ok(bootMs < 4500, `Boot + WebGL2 shader compile took too long: ${bootMs}ms (must be < 4500ms)`);

    await page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
    await page.waitForTimeout(300);

    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Obsidian Kyoto Rain Hero', true);
    const obsidianAudit = await auditConsumerOpticalGates(page, 'obsidian');
    assert.ok(
      obsidianAudit.livingWorldUnobstructedPct >= 79,
      `Gate A01 expected >= 79% unobstructed living canvas, got ${obsidianAudit.livingWorldUnobstructedPct}%`
    );
    assert.ok(obsidianAudit.contrasts.titleOverDarkShader >= 7.0 && obsidianAudit.contrasts.titleOverBrightShader >= 7.0, `Obsidian title contrast must be >= 7:1 over all shaders: ${JSON.stringify(obsidianAudit.contrasts)}`);
    assert.ok(obsidianAudit.contrasts.timerOverDarkShader >= 7.0 && obsidianAudit.contrasts.timerOverBrightShader >= 7.0, `Obsidian timer contrast must be >= 7:1 over all shaders: ${JSON.stringify(obsidianAudit.contrasts)}`);
    assert.ok(obsidianAudit.contrasts.clockOverBrightShader >= 7.0, `Obsidian circadian clock contrast must be >= 7:1: ${JSON.stringify(obsidianAudit.contrasts)}`);
    assert.ok(obsidianAudit.contrasts.subOverDarkShader >= 4.5 && obsidianAudit.contrasts.subOverBrightShader >= 4.5, `Obsidian subtitle contrast must be >= 4.5:1: ${JSON.stringify(obsidianAudit.contrasts)}`);
    assert.ok(obsidianAudit.contrasts.ctaContrast >= 4.5, `Obsidian CTA contrast < 4.5:1 (${obsidianAudit.contrasts.ctaContrast})`);
    assert.equal(obsidianAudit.hasBackdropBlur, true);
    assert.equal(obsidianAudit.hasSpecularRim, true);
    assert.ok(obsidianAudit.podRadius >= 20);
    assert.deepEqual(obsidianAudit.nonTabular, []);
    assert.equal(obsidianAudit.emojiCount, 0);

    // Real pointer sweep across unobstructed #worldCanvas to verify 60fps Fluid Stardust Ribbon & Particles
    const stardustPts = [
      [180, 620],
      [230, 560],
      [290, 490],
      [350, 410],
      [310, 320],
      [250, 250],
      [210, 195]
    ];
    for (const [mx, my] of stardustPts) {
      await page.mouse.move(mx, my, { steps: 3 });
    }
    const stardustAfterMouse = await page.evaluate(() => {
      window.__AURASPHERE__.dropRipple(0.24, 0.58, 1.0);
      window.__AURASPHERE__.dropRipple(0.76, 0.46, 0.9);
      const smoothArc = [];
      for (let i = 0; i < 15; i += 1) {
        const u = i / 14;
        const nx = 0.14 + u * 0.70;
        const ny = 0.58 - Math.sin(u * Math.PI) * 0.24 + Math.sin(u * Math.PI * 2) * 0.06;
        smoothArc.push([Number(nx.toFixed(4)), Number(ny.toFixed(4))]);
      }
      window.__AURASPHERE__.traceStardust(smoothArc);
      return window.__AURASPHERE__.getState().stardust;
    });
    assert.ok(stardustAfterMouse.activeParticles > 0, `Expected stardust.activeParticles > 0, got ${stardustAfterMouse.activeParticles}`);
    assert.ok(stardustAfterMouse.ribbonNodes > 0, `Expected stardust.ribbonNodes > 0, got ${stardustAfterMouse.ribbonNodes}`);

    await page.waitForTimeout(120);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '01_kyoto_rain_obsidian_hero_circadian_1440.png') });

    // 2. Full-Time Keyboard A-K Improvisation + Harmonia 8-String Pad Glissando & 6-World Blooms + Shot 02
    await page.keyboard.press('a');
    await page.keyboard.press('f');
    const afterKeyPluck = await page.evaluate(() => window.__AURASPHERE__.getState());
    assert.ok(afterKeyPluck.harmonia.lastNote && afterKeyPluck.harmonia.lastNote.key === 'f', 'Full-time keyboard A-K must trigger Harmonia');
    assert.ok(afterKeyPluck.worldEngine.activeBlooms >= 1, 'Harmonia keyboard pluck must inject world bloom');

    // Open Harmonia Pad via dock #openHarmoniaBtn and test 3 voices + Glissando pointer sweep
    await page.click('#openHarmoniaBtn');
    await page.waitForSelector('#harmoniaPod[data-open="true"]');
    await page.waitForTimeout(260);
    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Harmonia Pod Open', false);

    // Switch through all 3 Harmonia voices
    for (const vId of ['felt-piano', 'warm-rhodes', 'crystal-harp']) {
      await page.click(`[data-harmonia-voice="${vId}"]`);
      assert.equal(await page.evaluate(() => window.__AURASPHERE__.getState().harmonia.voice), vId);
    }

    // Glissando Strum across all 8 strings via pointerdown + horizontal pointermove
    const str0Box = await page.locator('.harmonia-string[data-harmonia-index="0"]').boundingBox();
    const str7Box = await page.locator('.harmonia-string[data-harmonia-index="7"]').boundingBox();
    const strumY = str0Box.y + str0Box.height * 0.52;
    await page.mouse.move(str0Box.x + str0Box.width * 0.5, strumY);
    await page.mouse.down();
    await page.mouse.move(str7Box.x + str7Box.width * 0.5, strumY, { steps: 18 });
    await page.mouse.up();

    const glissandoState = await page.evaluate(() => window.__AURASPHERE__.getState().harmonia);
    assert.ok(glissandoState.strumCount >= 4, `Expected Glissando strumCount >= 4, got ${glissandoState.strumCount}`);
    assert.equal(glissandoState.lastNote.index, 7, 'Glissando sweep should reach string index 7 (K)');

    // Traverse all 6 worlds verifying worldEngine.activeBlooms >= 1 & zero subtitle truncation / zero overlap
    const worldBloomCounts = {};
    for (const wId of ['kyoto-rain', 'aurora-fjord', 'abyssal-glow', 'golden-coast', 'alpine-hearth', 'neotokyo-glass']) {
      await page.click(`#worldTab-${wId}`);
      await page.evaluate((id) => {
        window.__AURASPHERE__.setWorld(id, { immediate: true });
        window.__AURASPHERE__.playHarmonia('d');
        window.__AURASPHERE__.playHarmonia('j');
      }, wId);
      await page.waitForTimeout(80);
      const check = await page.evaluate(() => {
        const sub = document.getElementById('activeWorldSubtitle');
        const st = window.__AURASPHERE__.getState();
        return {
          worldId: st.worldId,
          activeBlooms: st.worldEngine.activeBlooms,
          sw: sub ? sub.scrollWidth : 0,
          cw: sub ? sub.clientWidth : 0
        };
      });
      assert.equal(check.worldId, wId);
      assert.ok(check.activeBlooms >= 1, `Expected activeBlooms >= 1 on ${wId}, got ${check.activeBlooms}`);
      assert.ok(check.sw <= check.cw + 1, `#activeWorldSubtitle truncated on ${wId}`);
      worldBloomCounts[wId] = check.activeBlooms;
      await assertZeroOverflowAndSpatialBounds(page, `1440x900 Harmonia on ${wId}`, false);
    }

    // Stage Shot 02: Aurora Fjord + 8-String Harmonia Pad + Emerald-Violet Meteor Blooms & Stardust
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('aurora-fjord', { immediate: true });
      window.__AURASPHERE__.setCircadianPreset('midnight');
      window.__AURASPHERE__.playHarmonia('s');
      window.__AURASPHERE__.playHarmonia('g');
      window.__AURASPHERE__.playHarmonia('k');
    });
    await page.waitForTimeout(100);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '02_aurora_fjord_harmonia_meteor_bloom_1440.png') });

    // 3. Simultaneous Harmonia Pad + Right-Side 360° Spatial Mixer Zero-Overlap Audit on Kyoto Rain (Shot 03)
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('kyoto-rain', { immediate: true });
      window.__AURASPHERE__.setCircadianMinutes(1290);
    });
    await page.click('#masterPlayBtn');
    await page.click('#openMixerBtn');
    await page.waitForSelector('#mixerDrawer[data-open="true"]');
    await page.waitForTimeout(320);

    // Drag orb on #spatialRadarCanvas & save custom mix while Harmonia Pad is open alongside it
    const radarSnap = await page.evaluate(() => window.__AURASPHERE__.getState().radarLayout);
    const radarBox = await page.locator('#spatialRadarCanvas').boundingBox();
    if (radarSnap && Array.isArray(radarSnap.orbs) && radarSnap.orbs.length > 0) {
      const orb0 = radarSnap.orbs[0];
      await page.mouse.move(radarBox.x + orb0.px, radarBox.y + orb0.py);
      await page.mouse.down();
      await page.mouse.move(radarBox.x + radarBox.width * 0.24, radarBox.y + radarBox.height * 0.32, { steps: 5 });
      await page.mouse.up();
    }
    // Verify Gate A11: 0 label-label overlaps and 0 orb-dot-inside-label overlaps on #spatialRadarCanvas
    const radarOverlapIssues = await page.evaluate(() => {
      const snap = window.__AURASPHERE__.getState().radarLayout;
      const errs = [];
      if (!snap || !Array.isArray(snap.orbs)) return ['missing radarLayout'];
      for (let i = 0; i < snap.orbs.length; i += 1) {
        const a = snap.orbs[i].labelBox;
        for (let j = i + 1; j < snap.orbs.length; j += 1) {
          const b = snap.orbs[j].labelBox;
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 0.5 && oy > 0.5) {
            errs.push(`label ${snap.orbs[i].id} overlaps label ${snap.orbs[j].id}`);
          }
        }
        for (let k = 0; k < snap.orbs.length; k += 1) {
          const dot = snap.orbs[k];
          if (dot.px > a.left - 4 && dot.px < a.right + 4 && dot.py > a.top - 4 && dot.py < a.bottom + 4) {
            errs.push(`label ${snap.orbs[i].id} covers orb dot ${dot.id}`);
          }
        }
      }
      return errs;
    });
    assert.deepEqual(radarOverlapIssues, [], `Gate A11 radar collision: ${radarOverlapIssues.join(' | ')}`);

    await page.fill('#customMixNameInput', '苔庭流萤夜雨');
    await page.click('#saveMixBtn');

    await page.evaluate(() => {
      window.__AURASPHERE__.playHarmonia('a');
      window.__AURASPHERE__.playHarmonia('f');
      window.__AURASPHERE__.playHarmonia('j');
    });
    await page.waitForTimeout(100);
    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Kyoto Harmonia + Mixer Simultaneous', false);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '03_kyoto_rain_harmonia_fireflies_mixer_1440.png') });

    // Close Mixer & Harmonia via P key and Escape
    await page.keyboard.press('p');
    assert.equal(await page.getAttribute('#harmoniaPod', 'data-open'), 'false', 'Shortcut P must toggle Harmonia closed');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('mixerDrawer').getAttribute('data-open') === 'false');
    await page.waitForTimeout(280);

    // Test Tactile Rotary Flow Timer Ring & tabular-nums zero-jitter width
    const dialBox = await page.locator('#flowDialRing').boundingBox();
    await page.mouse.move(dialBox.x + dialBox.width * 0.5, dialBox.y + 14);
    await page.mouse.down();
    await page.mouse.move(dialBox.x + dialBox.width - 12, dialBox.y + dialBox.height * 0.5, { steps: 6 });
    await page.mouse.up();
    await page.click('.preset-chip[data-preset-min="25"]');
    const timerWBefore = await page.evaluate(() => document.getElementById('timerDisplay').getBoundingClientRect().width);
    await page.click('#timerToggleBtn');
    await page.waitForTimeout(220);
    const timerWRunning = await page.evaluate(() => document.getElementById('timerDisplay').getBoundingClientRect().width);
    assert.ok(Math.abs(timerWRunning - timerWBefore) <= 0.5, `Gate A07 timer width jitter: ${timerWBefore} vs ${timerWRunning}`);
    await page.click('#timerToggleBtn');
    await page.click('#timerResetBtn');

    // 4. 24h Circadian Sky Scrubber Live Clock Sync, Manual Slider Drag & 4 Presets + Shots 04 & 05
    await page.click('#circadianAutoBtn');
    assert.equal(await page.evaluate(() => window.__AURASPHERE__.getState().circadian.autoMode), true, '#circadianAutoBtn must enable live clock sync');

    // Drag #circadianSlider manually across the track and verify autoMode switches automatically to false ('手动')
    const sliderBox = await page.locator('#circadianSlider').boundingBox();
    const sy = sliderBox.y + sliderBox.height * 0.5;
    await page.mouse.move(sliderBox.x + sliderBox.width * 0.24, sy);
    await page.mouse.down();
    await page.mouse.move(sliderBox.x + sliderBox.width * 0.78, sy, { steps: 8 });
    await page.mouse.up();
    const afterSlider = await page.evaluate(() => window.__AURASPHERE__.getState().circadian);
    assert.equal(afterSlider.autoMode, false, 'Scrubbing #circadianSlider must switch autoMode to manual');

    // Verify all 4 circadian presets & exact shader daylight / skyTint response
    const presetChecks = [
      { id: 'dawn', expectedDaylight: 0.38 },
      { id: 'noon', expectedDaylight: 1.00 },
      { id: 'golden', expectedDaylight: 0.42 },
      { id: 'midnight', expectedDaylight: 0.00 }
    ];
    for (const pc of presetChecks) {
      await page.click(`[data-circadian-preset="${pc.id}"]`);
      const we = await page.evaluate(() => window.__AURASPHERE__.getState().worldEngine);
      assert.ok(
        Math.abs(we.daylight - pc.expectedDaylight) < 0.03,
        `Circadian preset ${pc.id} expected daylight ~${pc.expectedDaylight}, got ${we.daylight}`
      );
    }

    // Switch to Mist Daylight theme and capture Shot 04 (06:00 Dawn Kyoto) & Shot 05 (17:45 Golden Coast)
    await page.click('#themeBtn');
    await page.waitForTimeout(260);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'mist');

    await page.evaluate(() => window.__AURASPHERE__.setWorld('kyoto-rain', { immediate: true }));
    await page.click('[data-circadian-preset="dawn"]');
    await page.evaluate(() => {
      window.__AURASPHERE__.dropRipple(0.30, 0.62, 0.95);
      window.__AURASPHERE__.traceStardust([[0.20, 0.42], [0.28, 0.36], [0.36, 0.32], [0.44, 0.30]]);
    });
    await page.waitForTimeout(120);
    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Dawn 06:00 Kyoto Mist', true);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '04_circadian_dawn_0600_kyoto_mist_1440.png') });

    await page.evaluate(() => window.__AURASPHERE__.setWorld('golden-coast', { immediate: true }));
    await page.click('[data-circadian-preset="golden"]');
    await page.evaluate(() => {
      window.__AURASPHERE__.playHarmonia('g');
      window.__AURASPHERE__.dropRipple(0.68, 0.68, 0.9);
    });
    await page.waitForTimeout(140);

    const mistAudit = await auditConsumerOpticalGates(page, 'mist');
    assert.ok(mistAudit.contrasts.titleOverDarkShader >= 7.0 && mistAudit.contrasts.titleOverBrightShader >= 7.0, `Mist title contrast must be >= 7:1: ${JSON.stringify(mistAudit.contrasts)}`);
    assert.ok(mistAudit.contrasts.badgeOverBrightShader >= 7.0, `Mist world badge contrast must be >= 7.0:1 AAA: ${JSON.stringify(mistAudit.contrasts)}`);
    assert.ok(mistAudit.contrasts.timerOverDarkShader >= 7.0 && mistAudit.contrasts.timerOverBrightShader >= 7.0, `Mist timer contrast must be >= 7:1: ${JSON.stringify(mistAudit.contrasts)}`);
    assert.ok(mistAudit.contrasts.clockOverBrightShader >= 7.0, `Mist circadian clock contrast must be >= 7:1: ${JSON.stringify(mistAudit.contrasts)}`);
    assert.ok(mistAudit.contrasts.subOverDarkShader >= 4.5 && mistAudit.contrasts.subOverBrightShader >= 4.5, `Mist subtitle contrast must be >= 4.5:1: ${JSON.stringify(mistAudit.contrasts)}`);
    assert.ok(mistAudit.contrasts.ctaContrast >= 4.5, `Mist CTA contrast < 4.5:1 (${mistAudit.contrasts.ctaContrast})`);

    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Golden 17:45 Coast Mist', true);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '05_circadian_golden_1745_coast_mist_1440.png') });

    // Switch back to Obsidian Spatial theme
    await page.click('#themeBtn');
    await page.waitForTimeout(220);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'obsidian');

    // 5. Breathing Resonance + 15/30/60m Exponential Sleep Fade-Out Ritual Audit (Shots 06 & 07)
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('abyssal-glow', { immediate: true });
      window.__AURASPHERE__.setCircadianPreset('midnight');
      window.__AURASPHERE__.toggleAudio(true);
    });
    await page.click('#openBreathBtn');
    await page.waitForSelector('#breathDrawer[data-open="true"]');
    await page.click('[data-sleep-preset="30"]');
    await page.waitForTimeout(220);

    const sleepInitial = await page.evaluate(() => window.__AURASPHERE__.getState().sleepRitual);
    assert.equal(sleepInitial.active, true);
    assert.equal(sleepInitial.minutes, 30);
    assert.equal(sleepInitial.display, '30:00');
    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Abyssal Breath + Sleep Ritual', false);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '06_abyssal_glow_breathing_sleep_ritual_1440.png') });

    // Advance sleep ritual halfway (900s = 15m) and verify exponential audio & brightness decay + Shot 07
    const sleepMid = await page.evaluate(() => {
      window.__AURASPHERE__.advanceSleepForTest(900);
      return window.__AURASPHERE__.getState();
    });
    assert.ok(
      sleepMid.sleepRitual.audioMultiplier < 0.35 && sleepMid.sleepRitual.audioMultiplier > 0.01,
      `Mid-sleep audioMultiplier out of exponential range: ${sleepMid.sleepRitual.audioMultiplier}`
    );
    assert.ok(
      sleepMid.sleepRitual.brightnessMultiplier < 0.35 && sleepMid.sleepRitual.brightnessMultiplier > 0.01,
      `Mid-sleep brightnessMultiplier out of exponential range: ${sleepMid.sleepRitual.brightnessMultiplier}`
    );
    assert.equal(sleepMid.masterVolume, 0.78, 'Sleep fade must not overwrite user masterVolume setting');
    assert.equal(await page.textContent('#sleepQuickLabel'), '15:00');

    await page.waitForTimeout(160);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '07_sleep_fadeout_mid_dimming_veil_1440.png') });

    // Advance remaining 900s -> 00:00 completion: exact 0.0 zeroing, audio auto-pause, and gentle wake
    const sleepDone = await page.evaluate(() => {
      window.__AURASPHERE__.advanceSleepForTest(900);
      return window.__AURASPHERE__.getState();
    });
    assert.equal(sleepDone.sleepRitual.completed, true);
    assert.equal(sleepDone.sleepRitual.audioMultiplier, 0);
    assert.equal(sleepDone.sleepRitual.brightnessMultiplier, 0);
    assert.equal(sleepDone.worldEngine.sleepBrightness, 0);
    assert.equal(sleepDone.isPlaying, false, 'Audio engine must auto-pause at 00:00 sleep completion');

    await page.waitForSelector('#sleepWakeBtn:not([hidden])');
    await page.click('#sleepWakeBtn');
    const afterWake = await page.evaluate(() => window.__AURASPHERE__.getState());
    assert.equal(afterWake.sleepRitual.audioMultiplier, 1);
    assert.equal(afterWake.sleepRitual.brightnessMultiplier, 1);
    assert.equal(afterWake.worldEngine.sleepBrightness, 1);

    // Close Breath drawer
    await page.keyboard.press('Escape');
    await page.waitForTimeout(240);

    // 6. Alpine Hearth Harmonia Rising Embers + Thought Capsules Persistence (Shot 08)
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('alpine-hearth', { immediate: true });
      window.__AURASPHERE__.setCircadianMinutes(1290);
      window.__AURASPHERE__.setHarmoniaOpen(true);
      window.__AURASPHERE__.setHarmoniaVoice('warm-rhodes');
    });
    await page.click('#openJournalBtn');
    await page.waitForSelector('#journalDrawer[data-open="true"]');
    await page.click('[data-capsule-mood="温柔"]');
    const testThought = '松木炉火跃起微光星火，琴弦轻响时雪夜也变得温润。';
    await page.fill('#capsuleInput', testThought);
    await page.click('#addCapsuleBtn');
    await page.evaluate(() => {
      window.__AURASPHERE__.playHarmonia('s');
      window.__AURASPHERE__.playHarmonia('f');
      window.__AURASPHERE__.playHarmonia('h');
    });
    await page.waitForTimeout(160);

    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Alpine Hearth Harmonia + Journal', false);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '08_alpine_hearth_harmonia_embers_journal_1440.png') });

    // Reload page and verify thought capsule & saved custom mix persist locally across refresh
    await page.reload();
    await page.waitForFunction(() => Boolean(window.__AURASPHERE__ && window.__AURASPHERE__.getState().worldEngine));
    await page.waitForTimeout(260);
    const persistedState = await page.evaluate(() => window.__AURASPHERE__.getState());
    assert.ok(
      persistedState.journal.capsules.some((c) => c.text.includes('松木炉火跃起微光星火')),
      'Local thought capsule must persist across page reload'
    );
    assert.ok(persistedState.customMixesCount >= 1, 'Saved custom mix must persist across page reload');

    // Verify stats drawer & timer completion ring
    await page.evaluate(() => window.__AURASPHERE__.completeTimerNowForTest());
    await page.click('#openStatsBtn');
    await page.waitForSelector('#statsDrawer[data-open="true"]');
    await page.waitForTimeout(140);
    await assertZeroOverflowAndSpatialBounds(page, '1440x900 Stats Drawer Open', false);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(160);

    // 7. AuraSphere 2.0 1600x1000 Retina Sonic Postcard with Circadian Imprint & Stardust Layer (Shot 09)
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('kyoto-rain', { immediate: true });
      window.__AURASPHERE__.setCircadianPreset('golden');
      window.__AURASPHERE__.playHarmonia('d');
      window.__AURASPHERE__.playHarmonia('j');
      window.__AURASPHERE__.traceStardust([
        [0.18, 0.62],
        [0.28, 0.52],
        [0.42, 0.44],
        [0.58, 0.38],
        [0.74, 0.45]
      ]);
    });
    await page.click('#postcardBtn');
    await page.waitForSelector('#postcardModal[open]');
    await page.fill('#postcardQuoteInput', '暮金天光掠过檐角，八弦微光在雨声里缓缓舒展。');
    await page.click('#refreshPostcardBtn');
    await page.waitForTimeout(220);

    const postcardCheck = await page.evaluate(() => {
      const img = document.getElementById('postcardPreviewImg');
      const generated = window.__AURASPHERE__.generatePostcard({
        quote: '暮金天光掠过檐角，八弦微光在雨声里缓缓舒展。'
      });
      return {
        nw: img.naturalWidth,
        nh: img.naturalHeight,
        meta: generated.meta
      };
    });
    assert.equal(postcardCheck.nw, 1600);
    assert.equal(postcardCheck.nh, 1000);
    assert.equal(postcardCheck.meta.edition, '2.0');
    assert.equal(postcardCheck.meta.capturedLiveCanvas, true);
    assert.equal(postcardCheck.meta.capturedStardustCanvas, true);
    assert.ok(postcardCheck.meta.circadianLabel.includes('17:45'), `Expected circadianLabel with 17:45, got ${postcardCheck.meta.circadianLabel}`);

    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '09_sonic_postcard_v2_1600x1000_modal_1440.png') });

    const postcardDlPromise = page.waitForEvent('download');
    await page.click('#downloadPostcardBtn');
    const postcardDl = await postcardDlPromise;
    const pngBuf = fs.readFileSync(await postcardDl.path());
    const pngHdr = readPngDimensions(pngBuf);
    assert.equal(pngHdr.width, 1600);
    assert.equal(pngHdr.height, 1000);
    assert.ok(pngBuf.length > 40000, `Downloaded Sonic Postcard 2.0 PNG too small: ${pngBuf.length} bytes`);

    await page.click('#closePostcardBtn');
    await page.waitForFunction(() => !document.getElementById('postcardModal').open);

    // 8. Neo-Tokyo Cinema Bokeh Blooms + ⌘K 2.0 Global Command Palette (Shot 10)
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('neotokyo-glass', { immediate: true });
      window.__AURASPHERE__.setCircadianMinutes(1290);
      window.__AURASPHERE__.playHarmonia('s');
      window.__AURASPHERE__.playHarmonia('g');
      window.__AURASPHERE__.playHarmonia('k');
    });
    await page.focus('#cmdBtn');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#cmdModal[open]');
    await page.waitForTimeout(180);

    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '10_neotokyo_bokeh_spotlight_cmdk_1440.png') });

    // Execute a 2.0 command via Spotlight ('琉璃琴') & verify single-press Escape focus restoration
    await page.fill('#cmdInput', '琉璃琴');
    await page.waitForTimeout(80);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.getElementById('cmdModal').open);
    assert.equal(await page.evaluate(() => window.__AURASPHERE__.getState().harmonia.voice), 'crystal-harp');
    await page.evaluate(() => window.__AURASPHERE__.setHarmoniaOpen(false));

    await page.focus('#cmdBtn');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#cmdModal[open]');
    await page.fill('#cmdInput', '助眠');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('cmdModal').open);
    assert.equal(await page.evaluate(() => document.activeElement?.id || ''), 'cmdBtn', 'Escape must restore focus to #cmdBtn');

    // 9. Widescreen 1920x1080 @2x Zero-Chrome `Z` Zen Cinema Mode + Aurora Meteors & Stardust (Shot 11)
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('aurora-fjord', { immediate: true });
      window.__AURASPHERE__.setCircadianPreset('midnight');
    });
    await page.waitForTimeout(260);
    await assertZeroOverflowAndSpatialBounds(page, '1920x1080 Obsidian Aurora Hero', true);

    await page.keyboard.press('z');
    await page.waitForTimeout(380);
    assert.equal(await page.evaluate(() => document.body.dataset.zen), 'true');

    // Play A-K keys blindly while in Zen mode + sweep widescreen fluid stardust silk ribbon
    await page.keyboard.press('s');
    await page.keyboard.press('g');
    await page.keyboard.press('j');
    await page.evaluate(() => {
      window.__AURASPHERE__.dropRipple(0.42, 0.72, 1.0);
      window.__AURASPHERE__.traceStardust([
        [0.18, 0.58],
        [0.27, 0.50],
        [0.38, 0.42],
        [0.50, 0.36],
        [0.62, 0.39],
        [0.73, 0.46],
        [0.83, 0.38]
      ]);
    });
    assert.ok(
      (await page.evaluate(() => window.__AURASPHERE__.getState().worldEngine.activeBlooms)) >= 2,
      'A-K keyboard improvisation must trigger aurora meteors in Zen Cinema mode'
    );
    await page.waitForTimeout(120);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '11_zen_cinema_stardust_aurora_1920.png') });

    await page.keyboard.press('Escape');
    await page.waitForTimeout(260);
    assert.equal(await page.evaluate(() => document.body.dataset.zen), 'false');

    // 10. Mobile Portrait 390x844 @2x Zero-Overflow, >=44px Dock Targets & >=72px 8-String Harmonia Touch Pad (Shot 12)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.__AURASPHERE__.setWorld('aurora-fjord', { immediate: true });
      window.__AURASPHERE__.setCircadianPreset('midnight');
    });
    await assertZeroOverflowAndSpatialBounds(page, '390x844 Mobile Obsidian Hero', false);

    // Open mobile Harmonia touch pad via #openHarmoniaBtn
    await page.click('#openHarmoniaBtn');
    await page.waitForSelector('#harmoniaPod[data-open="true"]');
    await page.waitForTimeout(320);

    const mobileMetrics = await page.evaluate(() => {
      const dockBtns = [
        '#masterPlayBtn',
        '#sleepQuickBtn',
        '#dockMoodBtn',
        '#openHarmoniaBtn',
        '#openMixerBtn',
        '#openBreathBtn',
        '#openJournalBtn',
        '#openStatsBtn'
      ].map((sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return { sel, w: Math.round(r.width), h: Math.round(r.height) };
      });
      const stringRects = Array.from(document.querySelectorAll('.harmonia-string')).map((el) => {
        const r = el.getBoundingClientRect();
        return { w: Number(r.width.toFixed(2)), h: Math.round(r.height) };
      });
      const timerOpacity = parseFloat(getComputedStyle(document.getElementById('flowTimerPod')).opacity);
      return { dockBtns, stringRects, timerOpacity };
    });

    for (const b of mobileMetrics.dockBtns) {
      assert.ok(b.h >= 44 && b.w >= 44, `Mobile dock button ${b.sel} < 44x44px (${b.w}x${b.h})`);
    }
    assert.equal(mobileMetrics.stringRects.length, 8);
    for (const sr of mobileMetrics.stringRects) {
      assert.ok(sr.w >= 44 && sr.h >= 72, `Gate A18 mobile Harmonia string ${sr.w}x${sr.h}px must be >= 44x72px`);
    }
    assert.ok(mobileMetrics.timerOpacity < 0.08, `Mobile #flowTimerPod should fade back when Harmonia is open (opacity=${mobileMetrics.timerOpacity})`);

    // Pluck strings on mobile Harmonia pad to light up open sky above pad (Shot 12)
    await page.evaluate(() => {
      window.__AURASPHERE__.playHarmonia(1);
      window.__AURASPHERE__.playHarmonia(4);
      window.__AURASPHERE__.playHarmonia(6);
      window.__AURASPHERE__.traceStardust([
        [0.18, 0.36],
        [0.34, 0.28],
        [0.54, 0.24],
        [0.76, 0.30]
      ]);
    });
    await page.waitForTimeout(100);
    await assertZeroOverflowAndSpatialBounds(page, '390x844 Mobile Harmonia Touch Pad', false);
    await hideToast(page);
    await page.screenshot({ path: path.join(shotDir, '12_mobile_390_harmonia_touch_pad.png') });

    // Verify bidirectional mobile mutual exclusion:
    // 1) Tapping #openMixerBtn while #harmoniaPod is open auto-closes #harmoniaPod
    await page.click('#openMixerBtn');
    await page.waitForSelector('#mixerDrawer[data-open="true"]');
    await page.waitForTimeout(300);
    assert.equal(await page.getAttribute('#harmoniaPod', 'data-open'), 'false', 'Opening drawer on mobile must auto-close #harmoniaPod');
    await assertZeroOverflowAndSpatialBounds(page, '390x844 Mobile Mixer Bottom Sheet', false);

    // 2) Opening #harmoniaPod (via shortcut P) while #mixerDrawer is open auto-closes #mixerDrawer
    await page.keyboard.press('p');
    await page.waitForSelector('#harmoniaPod[data-open="true"]');
    await page.waitForTimeout(260);
    assert.equal(await page.getAttribute('#mixerDrawer', 'data-open'), 'false', 'Opening Harmonia on mobile must auto-close bottom-sheet drawers');
    await page.click('#closeHarmoniaBtn');
    await page.waitForTimeout(180);

    // 11. Gate A20 Full Rendered DOM Copy Hygiene & Reduced-Motion Restraint Verification
    const uiCopyIssues = await page.evaluate(
      ({ defPat, domPat }) => {
        const text = document.body.innerText;
        return {
          defHits: text.match(new RegExp(defPat, 'g')) || [],
          domHits: text.match(new RegExp(domPat, 'gi')) || []
        };
      },
      { defPat: BANNED_DEFENSIVE_PATTERN, domPat: BANNED_DOMAIN_PATTERN }
    );
    assert.deepEqual(uiCopyIssues.defHits, [], `Rendered UI hit banned defensive words: ${uiCopyIssues.defHits.join(', ')}`);
    assert.deepEqual(uiCopyIssues.domHits, [], `Gate A20 rendered UI hit non-consumer terms: ${uiCopyIssues.domHits.join(', ')}`);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(120);
    const reducedStardust = await page.evaluate(() => {
      window.__AURASPHERE__.traceStardust([[0.2, 0.4], [0.5, 0.5], [0.8, 0.4]]);
      return window.__AURASPHERE__.getState().stardust;
    });
    assert.equal(reducedStardust.reducedMotion, true);
    assert.equal(reducedStardust.activeParticles, 0, 'Gate A23: prefers-reduced-motion must halt stardust particle emission');

    assert.deepEqual(externalRequests, [], `Unexpected external network calls: ${externalRequests.join(', ')}`);
    assert.deepEqual(errors, [], `Console/Page errors: ${errors.join(' | ')}`);

    const shots = fs.readdirSync(shotDir).filter((f) => f.endsWith('.png')).sort();
    assert.equal(shots.length, 12, `Expected 12 Retina screenshots, got ${shots.length}: ${shots.join(', ')}`);

    const shotMeta = shots.map((file) => {
      const buf = fs.readFileSync(path.join(shotDir, file));
      const dims = readPngDimensions(buf);
      return { file, width: dims.width, height: dims.height, bytes: buf.length };
    });

    console.log(
      JSON.stringify(
        {
          ok: true,
          app: 'AuraSphere',
          version: '2.0.0',
          filesAudited,
          bootMs,
          livingWorldUnobstructedPct: obsidianAudit.livingWorldUnobstructedPct,
          obsidianContrasts: obsidianAudit.contrasts,
          mistContrasts: mistAudit.contrasts,
          harmoniaGlissandoStrums: glissandoState.strumCount,
          worldBloomCounts,
          sleepMidEnvelope: {
            audioMultiplier: Number(sleepMid.sleepRitual.audioMultiplier.toFixed(4)),
            brightnessMultiplier: Number(sleepMid.sleepRitual.brightnessMultiplier.toFixed(4))
          },
          postcardDimensions: `${pngHdr.width}x${pngHdr.height}`,
          postcardBytes: pngBuf.length,
          viewportsVerified: ['1440x900@2x', '1920x1080@2x', '390x844@2x'],
          screenshotDir: shotDir,
          screenshots: shots,
          screenshotDetails: shotMeta,
          errors: errors.length,
          externalRequests: externalRequests.length
        },
        null,
        2
      )
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
