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
  assert.match(hutterHtml, /2,555,962 B/);
  assert.match(hutterHtml, /1[.,]757[.,]34[02]/);
  assert.doesNotMatch(hutterHtml, /203\u202f373 B|202\u202f960 B|176\u202f661 B/);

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
  assert.match(page, /<nav class="section-links"[^>]*>[\s\S]*?<a href="#bd-origin-ideas">/);
  assert.match(page, /<time datetime="2026-11-29"><span lang="sl">29\. november 2026<\/span><span lang="en">29 November 2026<\/span>/);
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
  assert.doesNotMatch(page + data, /Post[- ]SSE|\bhent\(|110[.,]?793[.,]?128/i);
});

test('roadmap and verified benchmark tables expose the requested controls', () => {
  const page = read('public/8zC-Hutter/index.html');
  const script = read('public/8zC-Hutter/hutter.js');
  const roadmap = page.match(/<section id="planned-roadmap"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(roadmap);
  const entries = [...roadmap.matchAll(/<li>([\s\S]*?)<\/li>/g)];
  assert.equal(entries.length, 12);
  for (const entry of entries) {
    assert.match(entry[1], /lang="sl"/);
    assert.match(entry[1], /lang="en"/);
  }
  assert.match(page, /href="#planned-roadmap"/);
  assert.equal((page.match(/class="overview-table sortable-results"/g) || []).length, 4);
  assert.match(script, /data-sort-column/);
  assert.match(script, /aria-sort/);
  assert.match(page, /251.190 B/);
  assert.match(page, /2.555.962 B/);
  assert.match(page, /0,01 USD\/GB/);
});

test('sortable benchmark columns order numbers and keep missing values last', async () => {
  const { runInNewContext } = await import('node:vm');
  const source = read('public/8zC-Hutter/hutter.js');
  const sorting = source.slice(source.indexOf("for (const table of document.querySelectorAll('.sortable-results'))"));
  const button = { dataset: { sortColumn: '1' }, closest: () => header,
    addEventListener: (_event, handler) => { button.click = handler; } };
  const header = { setAttribute: (name, value) => { header[name] = value; }, removeAttribute: name => { delete header[name]; } };
  const cell = value => ({ dataset: { sortValue: value }, textContent: value });
  const rows = ['20', '', '3', '100'].map(value => ({ cells: [{ textContent: 'x' }, cell(value)] }));
  const body = { rows, append: (...ordered) => { body.rows = ordered; } };
  const table = { tBodies: [body], querySelectorAll: () => [button] };
  runInNewContext(sorting, { document: { querySelectorAll: () => [table] }, root: { lang: 'en' } });
  button.click();
  assert.deepEqual(body.rows.map(row => row.cells[1].dataset.sortValue), ['3', '20', '100', '']);
  assert.equal(header['aria-sort'], 'ascending');
  button.click();
  assert.deepEqual(body.rows.map(row => row.cells[1].dataset.sortValue), ['100', '20', '3', '']);
  assert.equal(header['aria-sort'], 'descending');
});

test('2026-12-02 1 MB enwik6 world record (114,205 B) is consistently published in HTML and JSON', () => {
  const page = read('public/8zC-Hutter/index.html');
  const data = JSON.parse(read('public/8zC-Hutter/hutter-data.json'));
  const wr = data.tracks.track_b.enwik6_v23_1mb_world_record_20261202;

  assert.equal(data.tracks.track_b.enwik6_best_s2_B, 114205);
  assert.equal(wr.winner.s2_B, 114205);
  assert.equal(wr.winner.s1_B + wr.winner.s2_B, wr.winner.s_total_B);
  assert.equal(wr.sha256_pass, true);
  assert.equal(wr.head_to_head_runs.length, 6);
  for (const run of wr.head_to_head_runs) {
    assert.equal(run.sha256_pass, true);
    assert.equal(run.s1_B + run.s2_B, run.s_total_B);
  }

  assert.match(page, /8zH2-neif v2\.3-1MB/);
  assert.match(page, /data-sort-value="114205">114\.205</);
  assert.match(page, /data-sort-value="114587">114\.587</);
  assert.match(page, /data-sort-value="114603">114\.603</);
  assert.match(page, /data-sort-value="114984">114\.984</);
  assert.match(page, /data-sort-value="126349">126\.349</);
  assert.match(page, /data-sort-value="126352">126\.352</);
});

test('8zc-story R9 chapter covers 1 MB breakthrough and 8z-Pre cleanly without internal host paths', () => {
  const story = read('public/8zc-story/index.html');
  assert.match(story, /id="story-r9-update"/);
  const ch15 = story.match(/<section id="r9-breakthrough"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(ch15, 'chapter 15 (#r9-breakthrough) must exist');
  assert.match(ch15, /<span lang="sl">/);
  assert.match(ch15, /<span lang="en">/);
  assert.match(ch15, /114\.205 B/);
  assert.match(ch15, /114,205 B/);
  assert.match(ch15, /8z-Pre/);
  assert.match(ch15, /href="\/8zC-Hutter\/"/);
  assert.match(ch15, /href="\/8zc-results\/"/);
  assert.doesNotMatch(ch15, /\/home\/|ts-bd01|BD-Omen|bd-home-razer|195\.88\.|175[.,]137|2[.,]36×|512[.,]5|\+940|\+384|\+102/i);
});

test('2026-12-03 R4 10 MB/100 MB/1 GB records are published cleanly without internal host names', () => {
  const page = read('public/8zC-Hutter/index.html');
  const rawJson = read('public/8zC-Hutter/hutter-data.json');
  const data = JSON.parse(rawJson);
  const tb = data.tracks.track_b;

  assert.equal(tb.enwik7_best_s2_B, 1152970);
  assert.equal(tb.enwik7_v23_v24_10mb_20261203.winner.s2_B, 1153045);
  assert.equal(tb.enwik8_100mb_20261203.cleanxml_paq8px_8_s2_B, 16050653);
  assert.equal(tb.enwik9_1gb_20261203.zpaq_m5_s2_B, 168590740);
  assert.equal(tb.enwik9_1gb_20261203.cleantxt_xz_9e_s2_B, 195418168);

  assert.match(page, /data-sort-value="1153045">1\.153\.045</);
  assert.match(page, /data-sort-value="16050653">16\.050\.653</);
  assert.match(page, /data-sort-value="168590740">168\.590\.740</);
  assert.match(page, /data-sort-value="195418168">195\.418\.168</);
  assert.match(page, /47\.686\.540/);

  const forbidden = /BD-Omen|BD-O2|8W-QA|ts-bd01|bd-home-razer|AI8_LIVE|\/home\/|\bOMEN\b|\bBD-VM\b/i;
  assert.doesNotMatch(page, forbidden, 'public/8zC-Hutter/index.html must not contain internal host names or paths');
  assert.doesNotMatch(rawJson, forbidden, 'public/8zC-Hutter/hutter-data.json must not contain internal host names or paths');

  // Guard: in every sortable benchmark row with numeric S_total, S_total must strictly exceed S2
  let checked = 0;
  for (const tr of page.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const row = tr[1];
    const tds = [...row.matchAll(/<td(?:\s+data-sort-value="([^"]*)")?[^>]*>/g)];
    if (tds.length >= 9 && tds[0][1] && tds[6][1]) {
      const s2 = Number(tds[0][1]);
      const st = Number(tds[6][1]);
      assert.ok(st > s2, `S_total (${st}) must exceed S2 (${s2})`);
      checked++;
    }
  }
  assert.ok(checked >= 25, `expected >= 25 checked S_total rows, got ${checked}`);
});

test('2026-12-04 R15 records and /8zC/ web demo boundary labels are cleanly published', () => {
  const hutter = read('public/8zC-Hutter/index.html');
  const data = JSON.parse(read('public/8zC-Hutter/hutter-data.json'));
  const tb = data.tracks.track_b;

  assert.equal(tb.enwik7_best_s2_B, 1152970);
  assert.equal(tb.enwik7_v25_v26_10mb_20261204.winner.s2_B, 1152970);
  assert.equal(tb.enwik8_100mb_20261204.cleanxml_paq8px_3_s2_B, 17574237);
  assert.equal(tb.enwik9_1gb_20261204.z8_boost_v215_s2_B, 199642784);
  assert.equal(tb.multi_domain_corpora_20261204.silesia_z8_boost_v215_s2_B, 44836175);

  assert.match(hutter, /data-sort-value="1152970">1\.152\.970</);
  assert.match(hutter, /data-sort-value="17574237">17\.574\.237</);
  assert.match(hutter, /data-sort-value="199642784">199\.642\.784</);
  assert.match(hutter, /44\.836\.175/);

  const page8zc = read('public/8zC/index.html');
  const app8zc = read('public/8zC/app.js');
  assert.match(page8zc, /1 GB: nativna meritev; spletni demo: do 256 MiB na obnovljeno datoteko\./);
  assert.match(app8zc, /1 GB: native benchmark; web demo: up to 256 MiB per restored file\./);
  assert.match(app8zc, /it\.op === "decode"/);
  assert.match(app8zc, /"Output SHA-256" : "SHA-256 izhoda"/);
});
