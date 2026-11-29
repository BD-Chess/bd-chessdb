import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {createHash} from 'node:crypto';
import {SHELL_FILES} from '../scripts/omnicpq/shell-contract.mjs';
import { prepare, fingerprint, inventory, isAlreadyPublished, checkRuns, deployArgs, verifyFunctionInventory, MARKER } from '../scripts/netlify-auto-release.mjs';
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'bd-netlify-release-'));
  for (const dir of ['public/chess', 'public/Trip', 'public/S', 'public/BD/O', 'functions', 'scripts']) await mkdir(join(root, dir), { recursive: true });
  const files = { 'public/index.html': 'MDL', 'public/chess/index.html': 'CHESS', 'public/Trip/index.html': 'TRIP', 'public/S/index.html': 'S', 'public/BD/O/encrypted.json': 'ciphertext', 'functions/auth.mjs': 'export const handler=()=>{}', 'netlify.toml': 'headers', 'package.json': '{}', 'package-lock.json': '{}', 'scripts/netlify-auto-release.mjs': 'release-v1' };
  for (const [name, text] of Object.entries(files)) await writeFile(join(root, name), text);
  const shell=join(root,'public/OmniCPQ'),hashes={};
  for(const name of SHELL_FILES){const path=join(shell,name);await mkdir(join(path,'..'),{recursive:true});const bytes=Buffer.from('SYNTHETIC '+name);await writeFile(path,bytes);hashes[name]=createHash('sha256').update(bytes).digest('hex');}
  const release=createHash('sha256').update(JSON.stringify(hashes)).digest('hex').slice(0,20);
  await writeFile(join(shell,'shell-integrity.json'),JSON.stringify({schema:'omnicpq.shell_integrity.v1',release,files:hashes}));
  await writeFile(join(shell,'sw.js'),`const RELEASE = '${release}';\nconst FILES = ${JSON.stringify(SHELL_FILES)};`);
  return root;
}
const sha = 'a'.repeat(40);
test('prebuilt CLI arguments publish complete artifacts without build-only context flags or explicit credentials', () => {
  const args = deployArgs({ dir: '/tmp/tested-artifact', id: 'existing-site' }, 'source proof');
  for (const flag of ['--prod', '--no-build', '--dir', '--functions', '--site', '--json']) assert.ok(args.includes(flag));
  for (const flag of ['--context', '--build', '--trigger', '--auth']) assert.ok(!args.includes(flag));
  assert.equal(args[args.indexOf('--dir') + 1], '/tmp/tested-artifact');
  assert.equal(args[args.indexOf('--functions') + 1], 'functions');
});
test('dual-site snapshots preserve shared routes and encrypted bytes with correct root overlay', async t => {
  const root = await fixture(); t.after(() => rm(root, { recursive: true, force: true }));
  const output = join(root, 'out'), m = await prepare(root, output, sha);
  assert.equal(await readFile(join(output, 'mdlxdcc/index.html'), 'utf8'), 'MDL');
  assert.equal(await readFile(join(output, 'bd-chess/index.html'), 'utf8'), 'CHESS');
  for (const site of ['mdlxdcc', 'bd-chess']) {
    assert.equal(await readFile(join(output, site, 'Trip/index.html'), 'utf8'), 'TRIP');
    assert.equal(await readFile(join(output, site, 'BD/O/encrypted.json'), 'utf8'), 'ciphertext');
    const marker = JSON.parse(await readFile(join(output, site, MARKER), 'utf8'));
    assert.equal(marker.fingerprint, m.sites[site].fingerprint); assert.equal(marker.source_sha, sha);
  }
});
test('unlisted 8zTSP entry is staged for MDLxDCC and omitted from public receipts', async t => {
  const root = await fixture(); t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'public/8zTSP'));
  await writeFile(join(root, 'public/8zTSP/index.html'), 'protected');
  await writeFile(join(root, 'public/8zTSP/manifest.webmanifest'), '{"id":"/8zTSP/","start_url":"/8zTSP/"}');
  await writeFile(join(root, 'public/_headers'), '');
  await writeFile(join(root, 'scripts/8ztsp-rd-template.html'), 'unlisted __TSP_RD_KEY__ __TSP_RD_MANIFEST__');
  const previousKey = process.env.TSP_RD_RELEASE_KEY;
  const previousEntry = process.env.TSP_RD_ENTRY_FILE;
  t.after(() => {
    if (previousKey === undefined) delete process.env.TSP_RD_RELEASE_KEY;
    else process.env.TSP_RD_RELEASE_KEY = previousKey;
    if (previousEntry === undefined) delete process.env.TSP_RD_ENTRY_FILE;
    else process.env.TSP_RD_ENTRY_FILE = previousEntry;
  });
  process.env.TSP_RD_RELEASE_KEY = 'a'.repeat(64);
  process.env.TSP_RD_ENTRY_FILE = 'rd-test-entry.html';
  const output = join(root, 'out');
  const release = await prepare(root, output, sha);
  const file = '8zTSP/' + process.env.TSP_RD_ENTRY_FILE;
  const mdl = join(output, 'mdlxdcc');
  const page = await readFile(join(mdl, file), 'utf8');
  const privateManifest = page.split(' ').at(-1);
  assert.match(page, new RegExp(process.env.TSP_RD_RELEASE_KEY));
  assert.equal(JSON.parse(await readFile(join(mdl, privateManifest), 'utf8')).start_url, '/' + file);
  assert.equal(JSON.parse(await readFile(join(mdl, '8zTSP/manifest.webmanifest'), 'utf8')).start_url, '/8zTSP/');
  assert.equal(await readFile(join(mdl, '8zTSP/index.html'), 'utf8'), 'protected');
  assert.match(await readFile(join(mdl, '_headers'), 'utf8'), /X-Robots-Tag: noindex/);
  assert.ok(release.sites.mdlxdcc.files.some(entry => entry.path === file));
  assert.ok(!release.sites['bd-chess'].files.some(entry => entry.path === file));
  const receipt = await readFile(join(output, 'manifest-receipt.json'), 'utf8');
  assert.ok(!receipt.includes(file) && !receipt.includes(privateManifest));
  await assert.rejects(readFile(join(mdl, '8zTSP/rd-access.json')), { code: 'ENOENT' });
  await assert.rejects(readFile(join(root, 'public', file)), { code: 'ENOENT' });
});
test('8zTSP precache checks the final staged bytes', async t => {
  const root = await fixture(); t.after(() => rm(root, { recursive: true, force: true }));
  const dir = join(root, 'public/8zTSP');
  await mkdir(dir);
  const path = 'app.js';
  const contents = 'final application bytes';
  await writeFile(join(dir, path), contents);
  await writeFile(join(dir, 'precache-manifest.json'), JSON.stringify({
    files: [{ path, sha256: createHash('sha256').update(contents).digest('hex') }],
  }));
  await prepare(root, join(root, 'out1'), sha, ['mdlxdcc']);
  await writeFile(join(dir, path), 'transformed application bytes');
  await assert.rejects(prepare(root, join(root, 'out2'), sha, ['mdlxdcc']), /8zTSP precache mismatch: app.js/);
});
test('fingerprints ignore commit-only changes and react to functions, headers and static bytes', async t => {
  const root = await fixture(); t.after(() => rm(root, { recursive: true, force: true }));
  const m = await prepare(root, join(root, 'out1'), sha), n = await prepare(root, join(root, 'out2'), 'b'.repeat(40));
  assert.equal(m.sites.mdlxdcc.fingerprint, n.sites.mdlxdcc.fingerprint);
  await writeFile(join(root, 'functions/auth.mjs'), 'changed function');
  const f = await prepare(root, join(root, 'out3'), sha);
  assert.notEqual(m.sites.mdlxdcc.fingerprint, f.sites.mdlxdcc.fingerprint);
  await writeFile(join(root, 'netlify.toml'), 'changed headers');
  const h = await prepare(root, join(root, 'out4'), sha);
  assert.notEqual(f.sites.mdlxdcc.fingerprint, h.sites.mdlxdcc.fingerprint);
  await writeFile(join(root, 'public/index.html'), 'changed page');
  const s = await prepare(root, join(root, 'out5'), sha);
  assert.notEqual(h.sites.mdlxdcc.fingerprint, s.sites.mdlxdcc.fingerprint);
});
test('invalid identity, unknown site, private plaintext and symlinks are rejected', async t => {
  const root = await fixture(); t.after(() => rm(root, { recursive: true, force: true }));
  await assert.rejects(prepare(root, join(root, 'out'), 'short'), /full source SHA/);
  assert.throws(() => fingerprint('unknown', [], [], []), /Unknown site/);
  await writeFile(join(root, 'public/.env'), 'not-a-real-secret');
  await assert.rejects(inventory(join(root, 'public')), /Private input/);
  await rm(join(root, 'public/.env'));
  await symlink(join(root, 'public/index.html'), join(root, 'public/link'));
  await assert.rejects(inventory(join(root, 'public')), /symlink/);
});
test('deduplication needs matching live marker and provider production provenance', () => {
  const fp = 'c'.repeat(64), marker = { schema: 'bd.deploy.v1', site: 'mdlxdcc', source_sha: sha, fingerprint: fp };
  const p = { state: 'ready', title: `prebuilt:v1 mdlxdcc ${sha} ${fp}` };
  assert.equal(isAlreadyPublished(p, marker, 'mdlxdcc', fp), true);
  assert.equal(isAlreadyPublished({ ...p, title: 'unrelated overlay' }, marker, 'mdlxdcc', fp), false);
  assert.equal(isAlreadyPublished(p, null, 'mdlxdcc', fp), false);
  assert.equal(isAlreadyPublished(p, marker, 'bd-chess', fp), false);
});
test('CI requires secret scan success and respects failed/pending checks, excluding retired jobs', () => {
  const secret = { id: 1, path: '.github/workflows/secret-boundary.yml', event: 'push', status: 'completed', conclusion: 'success' };
  assert.equal(checkRuns([], 99).ready, false); assert.equal(checkRuns([secret], 99).ready, true);
  assert.equal(checkRuns([secret, { id: 2, path: 'test', event: 'push', status: 'in_progress' }], 99).ready, false);
  assert.equal(checkRuns([secret, { id: 3, path: 'test', event: 'push', status: 'completed', conclusion: 'failure' }], 99).bad.length, 1);
  assert.equal(checkRuns([secret, { id: 4, path: 'retired', event: 'workflow_run', status: 'completed', conclusion: 'cancelled' }], 99).ready, true);
});

test('actual Netlify compact function inventory confirms all handlers and rejects missing or unknown metadata', () => {
  const files = [{path:'auth.mjs'}, {path:'maps.mts'}, {path:'lib/helper.mjs'}, {path:'package.json'}];
  assert.deepEqual(verifyFunctionInventory({available_functions:[{n:'auth'}, {n:'maps'}]}, files), ['auth', 'maps']);
  assert.deepEqual(verifyFunctionInventory({functions:[{name:'auth'}, {name:'maps'}]}, files), ['auth', 'maps']);
  assert.throws(() => verifyFunctionInventory({available_functions:[{n:'auth'}]}, files), /incomplete: maps/);
  assert.throws(() => verifyFunctionInventory({}, files), /incomplete: auth, maps/);
});
test('final-artifact gate rejects HTML transformed after shell sealing',async t=>{
  const root=await fixture();t.after(()=>rm(root,{recursive:true,force:true}));
  await writeFile(join(root,'public/OmniCPQ/index.html'),'TRANSFORMED_AFTER_HASH');
  await assert.rejects(prepare(root,join(root,'out'),sha),/final shell hash mismatch: index.html/);
});

