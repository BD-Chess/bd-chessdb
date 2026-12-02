import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {loadReaderRatings,loadReaderRatingsV2,readerRating,ratingMarkup} from '../scripts/nara-reader-ratings.mjs';
import {loadIllustrations} from '../scripts/nara-illustrations.mjs';
import {validateRecord,validateLog,validateCatalog} from '../scripts/nara-daily.mjs';

const root = process.cwd();

test('R48 v2 ratings and v5 941x1672 illustrations validate for 2026-11-26..29 while keeping v1 intact', () => {
  const v1 = loadReaderRatings(root);
  assert.ok(v1 && v1.schema === 'nara.reader-ratings.v1');
  const v2 = loadReaderRatingsV2(root);
  assert.ok(v2 && v2.schema === 'nara.reader-ratings.v2');
  const catalog = validateCatalog(JSON.parse(fs.readFileSync(path.join(root, 'public/Nara/daily/catalog.json'), 'utf8')));

  const expected = {
    '2026-11-26': {gpt: 78, claude: 56, hydrogen: 66, combined: 66.7},
    '2026-11-27': {gpt: 72, claude: 52, hydrogen: 68, combined: 64.0},
    '2026-11-28': {gpt: 76, claude: 56, hydrogen: 76, combined: 69.3},
    '2026-11-29': {gpt: 78, claude: 56, hydrogen: 76, combined: 70.0},
  };

  for (const [date, exp] of Object.entries(expected)) {
    const entry = catalog.records.find(r => r.date === date);
    assert.ok(entry, `missing catalog entry for ${date}`);
    const rec = validateRecord(JSON.parse(fs.readFileSync(path.join(root, 'public/Nara', entry.file), 'utf8')));
    const log = validateLog(JSON.parse(fs.readFileSync(path.join(root, 'public/Nara', entry.log_file), 'utf8')));
    assert.equal(log.author, 'GEMINI_CARBON');
    assert.equal(log.critic, 'GEMINI_ARGON');
    assert.equal(log.evaluation.combined, exp.combined);

    const rating = readerRating(root, rec.id);
    assert.equal(rating.gpt, exp.gpt);
    assert.equal(rating.claude, exp.claude);
    assert.equal(rating.hydrogen, exp.hydrogen);
    assert.equal(rating.combined, exp.combined);
    const html = ratingMarkup(rating);
    assert.ok(html.includes(`Gemini Hydrogen ${exp.hydrogen}`));
    assert.ok(html.includes('1/3 each'));

    const inst = JSON.parse(fs.readFileSync(path.join(root, `public/Nara/daily/records/${date}/S1.json`), 'utf8'));
    const tr = JSON.parse(fs.readFileSync(path.join(root, `public/Nara/daily/translations/sl/${date}/S1.json`), 'utf8'));
    const imgs = loadIllustrations(root, inst, tr);
    assert.equal(imgs.length, 3);
    for (const img of imgs) {
      assert.equal(img.variants.L_HD.width, 1672);
      assert.equal(img.variants.L_HD.height, 941);
      assert.equal(img.variants.P_HD.width, 941);
      assert.equal(img.variants.P_HD.height, 1672);
    }
  }
});
