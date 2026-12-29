import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const toLF = (text) => text.replace(/\r\n?/g, '\n');
const readText = (relOrAbs) => toLF(fs.readFileSync(path.resolve(rootDir, relOrAbs), 'utf8'));

const argValue = (prefix, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};

const REMOTE_PROTO_RE = new RegExp('^(?:ht' + 'tps?:)?//', 'i');
const REMOTE_TAG_RE = new RegExp('<(?:script|link)\\b[^>]*(?:src|href)=["\']ht' + 'tps?:', 'i');

const t0 = performance.now();
const pkg = JSON.parse(readText('package.json'));
const outFile = argValue('--out=', 'dist/index.html');
const htmlFile = argValue('--html=', 'src/index.html');
const defaultEntry = argValue('--entry=', 'src/ui/app.mjs');
const selfTest = process.argv.includes('--self-test');

if (selfTest) {
  const candidates = [
    defaultEntry,
    'src/audio/spatial-mixer.mjs',
    'src/audio/dsp-channels.mjs',
  ];
  const probeRel = candidates.find((rel) => fs.existsSync(path.resolve(rootDir, rel)));
  if (!probeRel) {
    throw new Error('No entry module found for esbuild self-test');
  }
  const bundle = await build({
    entryPoints: [path.resolve(rootDir, probeRel)],
    loader: { '.webp': 'dataurl' },
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    target: 'es2022',
    legalComments: 'none',
    define: {
      __AURASPHERE_VERSION__: JSON.stringify(pkg.version),
    },
  });
  const elapsed = (performance.now() - t0).toFixed(1);
  console.log(
    `AuraSphere ${pkg.version} · esbuild self-test OK (${bundle.outputFiles[0].contents.byteLength} bytes in ${elapsed} ms)`
  );
  process.exit(0);
}

const htmlPath = path.resolve(rootDir, htmlFile);
if (!fs.existsSync(htmlPath)) {
  throw new Error(`Missing HTML template at ${htmlFile}`);
}

let html = readText(htmlPath);
const srcDir = path.dirname(htmlPath);

const cssPaths = [];
const addCssIfExists = (candidatePath) => {
  const abs = path.resolve(candidatePath);
  if (fs.existsSync(abs) && !cssPaths.includes(abs)) {
    cssPaths.push(abs);
  }
};

// Always ensure tokens.css then aura.css lead in deterministic cascade order when present
addCssIfExists(path.resolve(rootDir, 'src/styles/tokens.css'));
addCssIfExists(path.resolve(rootDir, 'src/styles/aura.css'));

// Include tag indentation so removing an inlined stylesheet leaves no trailing spaces.
const linkTagRe = /[ \t]*<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi;
const hrefRe = /\bhref=["']([^"']+)["']/i;
const matchedLinks = [];
let linkMatch;
while ((linkMatch = linkTagRe.exec(html)) !== null) {
  const tag = linkMatch[0];
  const hrefHit = tag.match(hrefRe);
  if (!hrefHit) continue;
  const href = hrefHit[1];
  if (REMOTE_PROTO_RE.test(href)) {
    throw new Error(`External stylesheet forbidden in offline build: ${href}`);
  }
  const resolvedCss = fs.existsSync(path.resolve(srcDir, href))
    ? path.resolve(srcDir, href)
    : path.resolve(rootDir, href.replace(/^\//, ''));
  addCssIfExists(resolvedCss);
  matchedLinks.push(tag);
}

const combinedCss = cssPaths.map((p) => toLF(fs.readFileSync(p, 'utf8'))).join('\n');

const scriptSrcRe = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi;
const matchedScripts = [];
let entryAbs = path.resolve(rootDir, defaultEntry);
let scriptMatch;
while ((scriptMatch = scriptSrcRe.exec(html)) !== null) {
  const fullTag = scriptMatch[0];
  const srcVal = scriptMatch[1];
  if (REMOTE_PROTO_RE.test(srcVal)) {
    throw new Error(`External script forbidden in offline build: ${srcVal}`);
  }
  const candidate = fs.existsSync(path.resolve(srcDir, srcVal))
    ? path.resolve(srcDir, srcVal)
    : path.resolve(rootDir, srcVal.replace(/^\//, ''));
  if (fs.existsSync(candidate) && matchedScripts.length === 0) {
    entryAbs = candidate;
  }
  matchedScripts.push(fullTag);
}

if (!fs.existsSync(entryAbs)) {
  throw new Error(`Missing JS entry point: ${path.relative(rootDir, entryAbs)}`);
}

const jsResult = await build({
  entryPoints: [entryAbs],
  loader: { '.webp': 'dataurl' },
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  legalComments: 'none',
  define: {
    __AURASPHERE_VERSION__: JSON.stringify(pkg.version),
    __AURASPHERE_HOME__: JSON.stringify(pkg.homepage),
  },
});

const safeJs = toLF(jsResult.outputFiles[0].text).replace(/<\/script/gi, '<\\/script');

html = html.replace(/@@VERSION@@/g, pkg.version);

if (html.includes('<!-- @@STYLE@@ -->')) {
  html = html.replace('<!-- @@STYLE@@ -->', () => `<style>\n${combinedCss}\n</style>`);
} else if (html.includes('/* @@STYLE@@ */')) {
  html = html.replace('/* @@STYLE@@ */', () => combinedCss);
} else if (html.includes('@@STYLE@@')) {
  html = html.replace('@@STYLE@@', () => combinedCss);
} else if (matchedLinks.length > 0) {
  html = html.replace(matchedLinks[0], () => `<style>\n${combinedCss}\n</style>`);
  for (let i = 1; i < matchedLinks.length; i += 1) {
    html = html.replace(matchedLinks[i], '');
  }
} else if (combinedCss.length > 0) {
  html = html.replace(/<\/head>/i, () => `<style>\n${combinedCss}\n</style>\n</head>`);
}

for (const tag of matchedLinks) {
  if (html.includes(tag)) {
    html = html.replace(tag, '');
  }
}

if (html.includes('<!-- @@JS@@ -->')) {
  html = html.replace('<!-- @@JS@@ -->', () => `<script>\n${safeJs}\n</script>`);
} else if (html.includes('/* @@JS@@ */')) {
  html = html.replace('/* @@JS@@ */', () => safeJs);
} else if (html.includes('@@JS@@')) {
  html = html.replace('@@JS@@', () => safeJs);
} else if (matchedScripts.length > 0) {
  html = html.replace(matchedScripts[0], () => `<script>\n${safeJs}\n</script>`);
  for (let i = 1; i < matchedScripts.length; i += 1) {
    html = html.replace(matchedScripts[i], '');
  }
} else {
  html = html.replace(/<\/body>/i, () => `<script>\n${safeJs}\n</script>\n</body>`);
}

for (const tag of matchedScripts) {
  if (html.includes(tag)) {
    html = html.replace(tag, '');
  }
}

const finalHtml = toLF(html);
if (REMOTE_TAG_RE.test(finalHtml)) {
  throw new Error('Offline gate failed: external tag URL found in dist HTML');
}

const outAbs = path.resolve(rootDir, outFile);
fs.mkdirSync(path.dirname(outAbs), { recursive: true });
fs.writeFileSync(outAbs, Buffer.from(finalHtml, 'utf8'));

const elapsedMs = (performance.now() - t0).toFixed(1);
console.log(
  `AuraSphere ${pkg.version} · single-file offline HTML (${Buffer.byteLength(finalHtml, 'utf8')} bytes in ${elapsedMs} ms) -> ${outFile}`
);
