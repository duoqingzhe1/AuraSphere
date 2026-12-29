const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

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
    const candidates = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
      .filter(Boolean).map(base => path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    for (const p of candidates) {
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
}

// A busy compositor can refuse a full 2x PNG even after fonts are ready.
// Retry that read once with identical viewport, DPR, options and output path.
async function capture(page, options) {
  try {
    return await page.screenshot({ timeout: 30000, ...options });
  } catch (error) {
    if (page.isClosed() || !/Page\.captureScreenshot|screenshot: Timeout/.test(error.message)) throw error;
    console.warn('Retrying 2x capture', path.basename(options.path));
    await page.waitForTimeout(500);
    return page.screenshot({ timeout: 30000, ...options });
  }
}

module.exports = { loadPlaywright, resolveEdgePath, capture };
