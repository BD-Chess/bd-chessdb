import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const sha256File = rel => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');

test('AI8 Evolving (/AI8E/) v0.02 is CSP-safe, bilingual, non-dogmatic, covers origin/contributors/results, and is free of internal host or private markers', () => {
  const html = read('public/AI8E/index.html');
  const css = read('public/AI8E/ai8e.css');
  const js = read('public/AI8E/ai8e.js');
  const redirects = read('public/_redirects');

  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /default-src 'self'/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, 'no inline scripts allowed in /AI8E/');
  assert.doesNotMatch(html, /\bon[a-z]+\s*=/i, 'no inline event handlers allowed in /AI8E/');
  assert.doesNotMatch(html, /\sstyle=/i, 'no inline styles allowed under strict style-src self');
  assert.ok(css.length > 1000 && js.length > 1000);

  assert.match(html, /AI8 Evolving/);
  assert.match(html, /data-ai8e-version="v0\.02"/);
  assert.match(html, /NE zabetonirano pravilo/);
  assert.match(html, /NOT a rule carved in stone/);
  assert.match(html, /id="origin"/);
  assert.match(html, /id="contributors"/);
  assert.match(html, /24 GB VRAM/);
  assert.match(html, /ChatGPT/);
  assert.match(html, /DeepSeek/);
  assert.match(html, /Claude Opus 5\.5/);
  assert.match(html, /Gemini 4 Neon/);
  assert.match(html, /SEED-19/);
  assert.match(html, /SEED-12/);
  assert.match(html, /SEED-22/);
  assert.match(html, /QLoRA/);
  assert.match(html, /Qwen3-4B/);
  assert.match(html, /Cortex v0\.02/);
  assert.match(html, /C_no_exchange/);
  assert.match(html, /AI8-SEED/);
  assert.match(html, /Stream of Thought/);
  assert.match(html, /Disagreement Reserve/);
  assert.match(html, /<span lang="sl">/);
  assert.match(html, /<span lang="en">/);
  assert.match(css, /\[lang="en"\]:not\(\[data-select-language\]\)/, 'EN toggle button must stay visible in SL mode');
  assert.match(css, /\[lang="sl"\]:not\(\[data-select-language\]\)/, 'SL toggle button must stay visible in EN mode');

  // Verify all 6 architecture images (SL + EN) exist
  for (const img of [
    'public/AI8E/assets/ai8-system-overview-r1.jpg',
    'public/AI8E/assets/ai8-system-detailed-r1.jpg',
    'public/AI8E/assets/ai8-stream-of-thought-r1.jpg',
    'public/AI8E/assets/ai8-system-overview-r1-en.jpg',
    'public/AI8E/assets/ai8-system-detailed-r1-en.jpg',
    'public/AI8E/assets/ai8-stream-of-thought-r1-en.jpg',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, img)), `missing asset ${img}`);
    assert.ok(fs.statSync(path.join(ROOT, img)).size > 50_000, `asset too small ${img}`);
  }

  // Case-insensitive redirect aliases exist
  assert.match(redirects, /\/ai8e\s+\/AI8E\/index\.html\s+200!/);
  assert.match(redirects, /\/ai8e\/\s+\/AI8E\/index\.html\s+200!/);

  // Public web hygiene: zero internal host names, paths, or private personal terms
  const forbidden = /BD-Omen|BD-O2|8W-QA|ts-bd01|bd-home-razer|AI8_LIVE|\/home\/|C:\\8Z|\bOMEN\b|\bBD-VM\b|\bRazer\b|00_PRIVATE_ORIGINAL_DIALOGUE|žolčnik|gallbladder/i;
  for (const [name, content] of [
    ['index.html', html],
    ['v0.02/index.html', read('public/AI8E/versions/v0.02/index.html')],
    ['ai8e.css', css],
    ['ai8e.js', js],
  ]) {
    assert.doesNotMatch(content, forbidden, `${name} must not contain internal hosts/paths or private terms`);
  }
});

test('AI8 Evolving immutable version archive preserves v0.01 untouched and v0.02 self-contained with matching SHA-256', () => {
  const manifestRaw = read('public/AI8E/versions/manifest.json');
  const manifest = JSON.parse(manifestRaw);

  assert.equal(manifest.current, 'v0.02');
  assert.ok(Array.isArray(manifest.versions) && manifest.versions.length >= 2, 'manifest.versions must preserve v0.01 and v0.02');

  const v001 = manifest.versions.find(v => v.version === 'v0.01');
  assert.ok(v001, 'v0.01 must remain archived');
  assert.equal(v001.sha256, '8c35ccecadc70b321fc4a79a434826f1e00c5beeeee32165cb0e230b2811018b', 'v0.01 SHA-256 must never change');

  for (const entry of manifest.versions) {
    const rel = `public/AI8E/versions/${entry.version}/index.html`;
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `archived snapshot missing: ${rel}`);
    const actualSha = sha256File(rel);
    assert.equal(actualSha, entry.sha256, `SHA-256 mismatch for archived ${entry.version}`);
    const snap = read(rel);
    assert.match(snap, /data-ai8e-frozen="true"/, `archived ${entry.version} must be marked frozen`);
  }

  // Self-contained pinned CSS/JS for v0.02
  assert.ok(fs.existsSync(path.join(ROOT, 'public/AI8E/versions/v0.02/ai8e.css')), 'v0.02 pinned CSS missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'public/AI8E/versions/v0.02/ai8e.js')), 'v0.02 pinned JS missing');
});
