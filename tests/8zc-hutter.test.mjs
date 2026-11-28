import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (name) => readFileSync(new URL(name, root), 'utf8');

test('8zC-Hutter page, hutter-data.json, redirects, headers and 8zC-results F1 banner are valid and CSP-safe', () => {
  const hutterHtml = read('public/8zC-Hutter/index.html');
  const hutterData = JSON.parse(read('public/8zC-Hutter/hutter-data.json'));
  const resultsHtml = read('public/8zC-results/index.html');
  const headers = read('public/_headers');
  const redirects = read('public/_redirects');

  // Verify no inline script or style blocks violate script-src 'self'
  assert.doesNotMatch(hutterHtml, /<script(?![^>]*\bsrc=)/i, 'no inline scripts allowed');
  assert.match(hutterHtml, /8zHutter3/);
  assert.match(hutterHtml, /126\u202f836 B/);
  assert.match(hutterHtml, /174\u202f545 B/);
  assert.match(hutterHtml, /178\u202f231 B/);

  // Verify bilingual EN | SL spans
  assert.match(hutterHtml, /<span lang="sl">/);
  assert.match(hutterHtml, /<span lang="en">/);

  // Verify 8zC-results top F1 banner links to /8zC-Hutter/
  assert.match(resultsHtml, /id="hutter-f1-banner"/);
  assert.match(resultsHtml, /href="\/8zC-Hutter\/"/);

  // Verify hutter-data.json schema and key runs
  assert.equal(hutterData.project, '8zC-Hutter');
  assert.equal(hutterData.enwik6_matrix_1mb.raw_bytes, 1000000);
  assert.ok(hutterData.enwik6_matrix_1mb.runs.length >= 10);

  // Verify redirects and headers
  assert.match(headers, /\/8zC-Hutter\/\*/);
  assert.match(redirects, /\/8zc-hutter\/ \/8zC-Hutter\/index\.html 200!/);
  assert.match(redirects, /\/8zHutter \/8zC-Hutter\/ 301!/);
  assert.match(redirects, /\/8zhutter \/8zC-Hutter\/ 301!/);
});

test('BD’s bilingual ideas are linked from the Hutter navigation and the R4 story update', () => {
  const page = read('public/8zC-Hutter/index.html');
  const story = read('public/8zc-story/index.html');
  const ideas = page.match(/<section id="bd-origin-ideas"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(ideas);
  assert.match(page, /<nav class="section-links"[^>]*>\s*<a href="#bd-origin-ideas">/);
  assert.match(page, /<time datetime="2026-11-28"><span lang="sl">28\. november 2026<\/span><span lang="en">28 November 2026<\/span>/);
  const entries = ideas.match(/<ol>\s*([\s\S]*?)<\/ol>/)?.[1].match(/<li>([\s\S]*?)<\/li>/g);
  assert.equal(entries?.length, 10);
  for (const entry of entries) {
    assert.match(entry, /<span lang="sl">/);
    assert.match(entry, /<span lang="en">/);
  }
  assert.match(ideas, /href="\/8zc-story\/"/);
  assert.match(story, /id="story-r4-update"/);
  for (const lang of ['sl', 'en']) {
    assert.ok(story.includes(`href="/8zC-Hutter/?lang=${lang}#bd-origin-ideas"`));
  }
});

test('awarded, submitted and archive-only scores use distinct accounting', () => {
  const page = read('public/8zC-Hutter/index.html');
  const data = read('public/8zC-Hutter/hutter-data.json');
  const { track_a: prize, track_b: research } = JSON.parse(data).tracks;
  assert.equal(prize.world_record_enwik9_B, 100424672);
  assert.equal(prize.world_record_s1_B + prize.world_record_s2_B, prize.world_record_enwik9_B);
  assert.equal(prize.neif_2_0_compressor_B + research.enwik9_ltcb_self_extracting_archives_B.cmix_neif_2_0,
    prize.neif_2_0_submitted_total_B);
  assert.equal(research.enwik9_ltcb_self_extracting_archives_B.ex_girlfriend_2_0, 88983124);
  assert.equal(research.enwik6_v2_25_0_baseline_paq8px_B - research.enwik6_v2_25_0_paq8px_stream_B, 1682);
  assert.equal(research.enwik6_v2_25_0_baseline_paq8px_B - research.enwik6_v2_25_0_paq8px_8zh_B, 1666);
  assert.equal(research.enwik7_v2_24_1_baseline_paq8px_B - research.enwik7_v2_24_1_clean_text_paq8px_B, 17919);
  assert.match(page, /100\.424\.672 B/);
  assert.match(page, /89\.346\.392 B/);
  assert.doesNotMatch(page + data, /lib8zhutter2\.a|Post[- ]SSE|\bhent\(|110[.,]?793[.,]?128/i);
});
