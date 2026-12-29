const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const bundle = path.join(ROOT, 'dist/index.html');

const BANNED_DEFENSIVE_PATTERN =
  '\\u9057\\u61be\\u7684\\u662f|\\u4ec5|\\u53ea\\u662f|\\u6548\\u679c\\u6709\\u9650|\\u521d\\u6b65|\\u6709\\u5f85\\u8fdb\\u4e00\\u6b65\\u7814\\u7a76|\\u4e0d\\u96be\\u770b\\u51fa|\\u67d0\\u79cd\\u7a0b\\u5ea6\\u4e0a|\\u4f60\\u53ef\\u80fd\\u4f1a\\u95ee|\\u9700\\u8981\\u6307\\u51fa\\u7684\\u662f|\\u4f17\\u6240\\u5468\\u77e5|\\u4e0d\\u80fd\\u6392\\u9664';

const BANNED_DOMAIN_PATTERN =
  '\\u79d1\\u7814|\\u5316\\u5b66|\\u5b9e\\u9a8c|\\u9ad8\\u5206\\u5b50|\\u5171\\u6df7|\\u70e7\\u8680|\\u76f8\\u7574|\\u6c27\\u4e59\\u7094|\\u7845\\u6a61\\u80f6|\\u78b3\\u7ea4\\u7ef4|\\u786b\\u5316|\\u5bc6\\u70bc|\\u5f00\\u9898|\\u6587\\u732e|\\u8bba\\u6587|\\u5ba1\\u7a3f|\\u8bfe\\u9898\\u7ec4|\\u5b9e\\u9a8c\\u5ba4|\\u805a\\u5408\\u7269|\\u5f39\\u6027\\u4f53|\\u70ed\\u89e3|\\u9676\\u74f7\\u5316|\\u0063\\u0061\\u0068\\u006e\\u002d\\u0068\\u0069\\u006c\\u006c\\u0069\\u0061\\u0072\\u0064|\\u0066\\u006c\\u006f\\u0072\\u0079\\u002d\\u0068\\u0075\\u0067\\u0067\\u0069\\u006e\\u0073|\\b\\u0065\\u0070\\u0064\\u006d\\b|\\b\\u0070\\u0076\\u006d\\u0071\\b|\\b\\u0070\\u006f\\u0073\\u0073\\b|\\u0061\\u0062\\u006c\\u0061\\u0074\\u0069\\u006f\\u006e|\\u0070\\u006f\\u006c\\u0079\\u006d\\u0065\\u0072|\\u0076\\u0075\\u006c\\u0063\\u0061\\u006e\\u0069\\u007a';

const BANNED_DEFENSIVE_RE = new RegExp(BANNED_DEFENSIVE_PATTERN, 'g');
const BANNED_DOMAIN_RE = new RegExp(BANNED_DOMAIN_PATTERN, 'gi');

// A single VP8 frame with no EXIF, ICC, XMP, animation or trailing chunks.
function checkPhoto(bytes, name) {
  assert.ok(bytes.length >= 30, name);
  assert.equal(bytes.toString('latin1', 0, 4), 'RIFF', name);
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, name);
  assert.equal(bytes.toString('latin1', 8, 16), 'WEBPVP8 ', name);
  const size = bytes.readUInt32LE(16);
  assert.equal(20 + size + (size % 2), bytes.length, name);
  assert.equal(bytes.toString('hex', 23, 26), '9d012a', name);
  assert.equal(bytes.readUInt16LE(26) & 0x3fff, 1672, name);
  assert.equal(bytes.readUInt16LE(28) & 0x3fff, 941, name);
}

function auditRepositoryFileHygiene(bundlePath = bundle) {
  const names = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
  const files = new Set([...names.map(n => path.join(ROOT, n)), bundlePath]);
  const privateData = [
    /(?:\b[a-z]:[\\/](?![\\/])|\/(?:Users|home)\/)[^\s"']+/i,
    /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i,
    /\b(?:\d{1,3}\.){3}\d{1,3}\b|\blocalhost\b/i,
    /\b(?:github_pat_|gh[pousr]_|sk-)[a-z0-9_-]{16,}/i,
    /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/,
    /https?:\/\/[^/\s]+:[^/\s]+@/i,
  ];
  // Always audit the source images before checking their bundled forms.
  files.delete(bundlePath);
  files.add(bundlePath);
  const photos = new Set();
  for (const file of files) {
    const name = path.relative(ROOT, file);
    assert.ok(!/(?:^|[\\/])(?:\.env|credentials|id_rsa)(?:\.|$)/i.test(name), name);
    const bytes = fs.readFileSync(file);
    if (/\.webp$/i.test(name)) {
      assert.equal(path.dirname(file), path.join(ROOT, 'src/scenes'), name);
      checkPhoto(bytes, name);
      photos.add(bytes.toString('base64'));
      continue;
    }
    if (/\.png$/i.test(name)) {
      assert.equal(bytes.readUInt32BE(0), 0x89504e47);
      for (let pos = 8; pos + 12 <= bytes.length; pos += bytes.readUInt32BE(pos) + 12) {
        assert.ok(!/^(?:eXIf|tEXt|iTXt|zTXt)$/.test(bytes.toString('ascii', pos+4, pos+8)), name + ' metadata');
      }
      continue;
    }
    let raw = bytes.toString('utf8');
    if (file === bundlePath) {
      // Compare the complete encoded bytes against approved files before
      // running the text-only rules on the surrounding JS, CSS and HTML.
      const embedded = [];
      raw = raw.replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g, (_, data) => {
        embedded.push(data);
        return 'data:image/webp;base64,';
      });
      assert.equal(embedded.length, 8, 'Expected eight embedded photographs');
      assert.equal(new Set(embedded).size, 8, 'Duplicate photograph');
      for (const data of embedded) {
        assert.ok(photos.has(data), 'Unrecognized embedded photograph');
      }
    }
    assert.ok(!raw.includes('\r') && !raw.includes('\0'), name + ' must use LF text');
    for (const re of privateData) assert.ok(!re.test(raw), name + ' private identifiers or credentials, rule ' + privateData.indexOf(re));
    if (!name.endsWith('.md') && !name.endsWith('.yml')) {
      assert.ok(!/transition\s*:\s*all\b/i.test(raw), name);
    }
    assert.ok(!raw.match(BANNED_DEFENSIVE_RE), name + ' copy gate');
    assert.ok(!raw.match(BANNED_DOMAIN_RE), name + ' domain gate');
  }

  assert.equal(photos.size, 8, 'Expected eight different scene assets');
  const html = fs.readFileSync(bundlePath, 'utf8');
  const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1];
  assert.equal(policy, "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none';");
  assert.ok(!/<(?:script|link|img|source|video|audio|iframe)\b[^>]*(?:src|href)=["'](?:https?:)?\/\//i.test(html));
  assert.ok(!/@import\s|url\(\s*["']?(?:https?:)?\/\//i.test(html));
  return files.size;
}

module.exports = { auditRepositoryFileHygiene, BANNED_DEFENSIVE_PATTERN, BANNED_DOMAIN_PATTERN };
if (require.main === module) {
  console.log('Public tree + bundle passed:', auditRepositoryFileHygiene(), 'files');
}
