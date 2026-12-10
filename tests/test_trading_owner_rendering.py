#!/usr/bin/env python3
"""Browser regressions for the trading access/rendering boundary.

Run: CHROME=/path/to/chromium python tests/test_trading_owner_rendering.py
Requires Python cryptography + playwright and a Chromium installation. With no
CHROME override, Playwright uses its installed Chromium. All encrypted fixtures,
keys, salts and content below are synthetic. No production registry is read.

Tests serve only an ephemeral loopback origin, run the real repository runtimes,
and apply the real CI trading-form replacement. No page content is published.
"""
from __future__ import annotations

import base64
import gzip
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest import mock
from urllib.parse import urlsplit

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from playwright.sync_api import expect, sync_playwright

REPO = Path(__file__).resolve().parents[1]
# Public test fixture only: never substitute an actual owner password here.
FIXTURE_PASSWORD = 'synthetic-trading-fixture-only'


def b64(value: bytes) -> str:
    return base64.b64encode(value).decode('ascii')


def fixture_bytes(label: str, length: int) -> bytes:
    """Fixed fixture material provides repeatable fixtures, never production keys."""
    return hashlib.sha256(('trading-render-test:' + label).encode()).digest()[:length]


def owner_pack(path: str, content: str, name: str) -> dict:
    pair = 'fixture-' + name
    prefix = f'BD_ACCESS_V1:{path}:{pair}:'
    salt = fixture_bytes(name + ':salt', 16)
    wrap_iv = fixture_bytes(name + ':wrap', 12)
    unit_iv = fixture_bytes(name + ':unit', 12)
    content_key = fixture_bytes(name + ':key', 32)
    wrapping_key = hashlib.pbkdf2_hmac(
        'sha256', FIXTURE_PASSWORD.encode(), salt, 600000, 32
    )
    aad = prefix + '0:document'
    compressed = gzip.compress(content.encode(), mtime=0)
    return {
        'schema': 'BD_ACCESS_V1', 'path': path, 'pair': pair,
        'kdf': {'name': 'PBKDF2-SHA256', 'iterations': 600000, 'salt': b64(salt)},
        'wrap': {
            'iv': b64(wrap_iv),
            'cipher': b64(AESGCM(wrapping_key).encrypt(
                wrap_iv, content_key, (prefix + 'wrap').encode()
            )),
        },
        'units': [{
            'id': 0, 'kind': 'document', 'target': None, 'aad': aad,
            'iv': b64(unit_iv),
            'cipher': b64(AESGCM(content_key).encrypt(unit_iv, compressed, aad.encode())),
        }],
    }


def legacy_blob(content: str) -> str:
    """Produce a fixture using the documented runtime's 8Z_AUTH_V1 format."""
    password_hash = hashlib.sha256(FIXTURE_PASSWORD.encode()).digest()
    salt = fixture_bytes('legacy-salt', 32)
    iv = fixture_bytes('legacy-iv', 12)
    seed = hashlib.sha256(password_hash + salt + b'8Z_AUTH_V1').digest()
    state = int.from_bytes(seed[:8], 'big') or 0x9E3779B97F4A7C15
    mask = (1 << 64) - 1
    for _ in range(1024):
        state = (state ^ ((state >> 12) & mask)) & mask
        state = (state ^ ((state << 25) & mask)) & mask
        state = (state ^ ((state >> 27) & mask)) & mask
    state_hash = hashlib.sha256(state.to_bytes(8, 'big')).digest()
    key = hashlib.pbkdf2_hmac('sha256', password_hash + state_hash, salt, 500000, 32)
    cipher = AESGCM(key).encrypt(iv, gzip.compress(content.encode(), mtime=0), None)
    return b64(salt + iv + cipher)


def injected_shield_runtime() -> str:
    """Use CI's exact trading mutation, stopping before unrelated app mutations."""
    spec = importlib.util.spec_from_file_location(
        'trading_test_pm_injector', REPO / 'scripts/inject_password_manager.py'
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    class TradingPatchComplete(Exception):
        pass
    real_rep = module.rep
    with tempfile.TemporaryDirectory(prefix='trading-pm-fixture-') as name:
        root = Path(name)
        target = root / 'js/trading-password-shield.js'
        target.parent.mkdir()
        target.write_bytes((REPO / 'public/js/trading-password-shield.js').read_bytes())
        def apply_trading_only(path, old, new, label):
            if path != target or label != 'trading':
                raise AssertionError('CI trading mutation moved; adapt the focused fixture')
            real_rep(path, old, new, label)
            raise TradingPatchComplete
        with mock.patch.object(module, 'rep', apply_trading_only):
            try:
                module.patch_runtime(root)
            except TradingPatchComplete:
                pass
        result = target.read_text()
    if 'value="bd-trading"' not in result:
        raise AssertionError('Fixture did not receive the real hidden-username injection')
    return result


FRAGMENT = '''<main id="protected-content">
<h1 id="protected-probe">Synthetic protected fixture</h1>
<a id="toc-link" href="#chapter">Fixture chapter</a>
<button id="increment" type="button">Increment</button>
<output id="counter">not initialized</output>
<section id="chapter" style="margin-top:1100px">Fixture chapter body</section>
</main>
<script src="/fixture-dependency.js"></script>
<script>
window.fixtureInitCount=(window.fixtureInitCount||0)+1;
const output=document.getElementById('counter');
output.textContent=String(window.fixtureDependency);
document.getElementById('increment').addEventListener('click',()=>{
 output.textContent=String(Number(output.textContent)+1);
});
</script>'''

FULL_DOCUMENT = '''<!doctype html><html lang="en"><head>
<title>Complete synthetic document</title>
<style id="replacement-style">#protected-probe{color:rgb(91, 67, 43)}</style>
</head><body><main id="protected-content"><h1 id="protected-probe">Full document</h1>
<button id="increment" type="button">Increment</button><output id="counter">0</output>
</main><script>
document.getElementById('increment').addEventListener('click',()=>{
 const o=document.getElementById('counter');o.textContent=String(Number(o.textContent)+1);
});</script></body></html>'''

LEGACY_CONTENT = '''<div id="legacy-content">Synthetic legacy content
<button id="legacy-action" type="button">Run fixture</button><output id="legacy-output">0</output>
</div><script>window.fixtureLegacyEngine=true;
document.getElementById('legacy-action').addEventListener('click',()=>{
 document.getElementById('legacy-output').textContent='1';
});</script>'''


def owner_shell(pack: dict) -> str:
    return '''<!doctype html><html lang="en"><head>
<base href="/legacy/"><meta charset="utf-8"><title>Original synthetic wrapper</title>
<style id="original-style">#protected-probe{color:rgb(17, 34, 51)}</style>
<style id="trading-protected-shell-style">
body.trading-protected-outer #protected-probe{color:rgb(220,0,0)!important}
</style></head><body class="trading-protected-outer" style="font-size:8px">
<main id="public-shell">Public synthetic shell</main>
<script id="bd-access-data" type="application/json">''' + json.dumps(pack) + '''</script>
<script src="/js/bd-owner-access-v1.js" defer></script></body></html>'''


def legacy_shell(*, hold: bool = False) -> str:
    pending = ' data-engine-pending="true"' if hold else ''
    return '''<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Legacy synthetic fixture</title></head><body>
<section data-trading-shield data-8z-blob="''' + legacy_blob(LEGACY_CONTENT) + '"' + pending + '''></section>
<script src="/js/trading-password-shield.js" defer></script></body></html>'''


class FixtureHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/favicon.ico':
            self.send_response(204)
            self.end_headers()
            return
        value = self.server.routes.get(path)
        if value is None:
            self.send_error(404)
            return
        body, content_type = value
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Security-Policy',
                         "default-src 'self'; script-src 'self' 'unsafe-inline'; "
                         "style-src 'self' 'unsafe-inline'; base-uri 'self'; object-src 'none'")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_):
        pass


class TradingRenderingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), FixtureHandler)
        cls.server.daemon_threads = True
        cls.server.routes = {}
        def add(path, text, mime='text/html; charset=utf-8'):
            cls.server.routes[path] = (text.encode(), mime)
        add('/js/bd-owner-access-v1.js',
            (REPO / 'public/js/bd-owner-access-v1.js').read_text(), 'text/javascript')
        add('/js/trading-password-shield.js', injected_shield_runtime(), 'text/javascript')
        add('/fixture-dependency.js', 'window.fixtureDependency=41;', 'text/javascript')
        add('/legacy/', '<!doctype html><title>Wrong anchor destination</title><p>Legacy root</p>')
        for name in ['bdts', 'bbsh']:
            add('/8zt/' + name, owner_shell(owner_pack(
                f'BD/private-trading/{name.upper()}.html', FRAGMENT, name
            )))
        add('/8zt/full', owner_shell(owner_pack(
            'BD/private-trading/BDTS.html', FULL_DOCUMENT, 'full'
        )))
        add('/unrelated/fragment', owner_shell(owner_pack(
            'Unrelated/example.html', FRAGMENT, 'unrelated'
        )))
        tampered = owner_pack('BD/private-trading/BDTS.html', FRAGMENT, 'tampered')
        cipher = bytearray(base64.b64decode(tampered['units'][0]['cipher']))
        cipher[-1] ^= 1
        tampered['units'][0]['cipher'] = b64(cipher)
        add('/8zt/tampered', owner_shell(tampered))
        add('/8zt/legacy-shield', legacy_shell())
        add('/8zt/legacy-hold', legacy_shell(hold=True))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.origin = f'http://127.0.0.1:{cls.server.server_port}'
        cls.playwright = sync_playwright().start()
        options = {'headless': True, 'args': ['--no-sandbox']}
        executable = os.environ.get('CHROME')
        if executable:
            options['executable_path'] = executable
        cls.browser = cls.playwright.chromium.launch(**options)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=3)

    def setUp(self):
        self.context = self.browser.new_context(viewport={'width': 1000, 'height': 720})
        self.context.route('**/*', lambda route: route.continue_()
                           if urlsplit(route.request.url).netloc == urlsplit(self.origin).netloc
                           else route.abort())
        self.page = self.context.new_page()
        self.page.set_default_timeout(8000)
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.on('console', lambda message: self.errors.append(message.text)
                     if message.type == 'error' else None)

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [], 'Browser emitted script, resource or CSP errors')

    def unlock_owner(self, route, password=FIXTURE_PASSWORD):
        self.page.goto(self.origin + route)
        expect(self.page.locator('#bd-owner-password')).to_be_visible()
        self.page.locator('#bd-owner-password').fill(password)
        self.page.get_by_role('button', name='Unlock', exact=True).click()

    def expect_owner_open(self):
        expect(self.page.locator('#protected-content')).to_be_visible()
        expect(self.page.locator('#bd-owner-lock')).to_be_visible()
        expect(self.page.locator('#bd-owner-password')).to_have_count(0)

    def test_fragment_preserves_head_and_initializes_controls(self):
        for name in ['bdts', 'bbsh']:
            with self.subTest(page=name):
                self.unlock_owner('/8zt/' + name)
                self.expect_owner_open()
                expect(self.page).to_have_title('Original synthetic wrapper')
                expect(self.page.locator('#original-style')).to_have_count(1)
                expect(self.page.locator('#trading-protected-shell-style')).to_have_count(0)
                self.assertEqual(self.page.locator('#protected-probe').evaluate(
                    '(n)=>getComputedStyle(n).color'), 'rgb(17, 34, 51)')
                self.assertNotIn('trading-protected-outer',
                                 self.page.locator('body').get_attribute('class') or '')
                self.assertIsNone(self.page.locator('body').get_attribute('style'))
                self.assertEqual(self.page.evaluate('()=>document.baseURI'), self.origin + '/legacy/')
                expect(self.page.locator('#counter')).to_have_text('41')
                self.page.locator('#increment').click()
                expect(self.page.locator('#counter')).to_have_text('42')
                self.assertEqual(self.page.evaluate('()=>window.fixtureInitCount'), 1)

    def test_hash_navigation_stays_in_document_despite_legacy_base(self):
        self.unlock_owner('/8zt/bbsh?edition=fixture')
        self.expect_owner_open()
        self.page.locator('#toc-link').click()
        expect(self.page).to_have_url(self.origin + '/8zt/bbsh?edition=fixture#chapter')
        expect(self.page.locator('#protected-content')).to_be_visible()
        self.assertGreater(self.page.evaluate('()=>window.scrollY'), 500)

    def test_full_document_uses_its_own_head(self):
        self.unlock_owner('/8zt/full')
        self.expect_owner_open()
        expect(self.page).to_have_title('Complete synthetic document')
        expect(self.page.locator('#original-style')).to_have_count(0)
        expect(self.page.locator('#replacement-style')).to_have_count(1)
        self.assertEqual(self.page.locator('#protected-probe').evaluate(
            '(n)=>getComputedStyle(n).color'), 'rgb(91, 67, 43)')
        self.page.locator('#increment').click()
        expect(self.page.locator('#counter')).to_have_text('1')

    def test_unrelated_fragment_keeps_existing_document_semantics(self):
        self.unlock_owner('/unrelated/fragment')
        self.expect_owner_open()
        expect(self.page.locator('#original-style')).to_have_count(0)
        expect(self.page.locator('base')).to_have_count(0)
        expect(self.page.locator('#counter')).to_have_text('41')

    def test_wrong_password_does_not_mount_or_store_key(self):
        self.unlock_owner('/8zt/bdts', 'wrong-synthetic-password')
        expect(self.page.get_by_role('status')).to_have_text('Unlock failed. No content opened.')
        expect(self.page.locator('#public-shell')).to_be_visible()
        expect(self.page.locator('#protected-content')).to_have_count(0)
        expect(self.page.locator('#bd-owner-password')).to_have_value('')
        self.assertEqual(self.page.evaluate('()=>sessionStorage.length'), 0)
        self.assertTrue(self.page.evaluate('()=>typeof window.fixtureDependency==="undefined"'))

    def test_tampered_ciphertext_does_not_mount(self):
        self.unlock_owner('/8zt/tampered')
        expect(self.page.get_by_role('status')).to_have_text('Unlock failed. No content opened.')
        expect(self.page.locator('#public-shell')).to_be_visible()
        expect(self.page.locator('#protected-content')).to_have_count(0)
        self.assertEqual(self.page.evaluate('()=>sessionStorage.length'), 0)

    def test_refresh_restores_once_and_lock_clears_session(self):
        self.unlock_owner('/8zt/bdts')
        self.expect_owner_open()
        self.page.reload()
        self.expect_owner_open()
        expect(self.page.locator('#counter')).to_have_text('41')
        self.assertEqual(self.page.evaluate('()=>window.fixtureInitCount'), 1)
        self.page.locator('#bd-owner-lock').click()
        expect(self.page.locator('#bd-owner-password')).to_be_visible()
        expect(self.page.locator('#protected-content')).to_have_count(0)
        self.assertEqual(self.page.evaluate('()=>sessionStorage.length'), 0)

    def open_legacy_dialog(self, route):
        self.page.goto(self.origin + route)
        self.page.locator('.trading-shield-button').click()
        dialog = self.page.locator('#trading-password-dialog')
        expect(dialog).to_be_visible()
        # The real CI mutation adds username first; this is the regression trigger.
        self.assertEqual(dialog.locator('input').first.get_attribute('name'), 'username')
        expect(self.page.locator('#trading-password-input')).to_be_focused()
        return dialog

    def test_ci_injected_shield_reads_and_clears_password_input(self):
        dialog = self.open_legacy_dialog('/8zt/legacy-shield')
        password = self.page.locator('#trading-password-input')
        password.fill('wrong-synthetic-password')
        dialog.get_by_role('button', name='Unlock', exact=True).click()
        expect(dialog.locator('.trading-shield-status')).to_have_text(
            'The passphrase did not unlock this page.')
        expect(password).to_have_value('')
        expect(dialog.locator('input[name="username"]')).to_have_value('bd-trading')
        expect(self.page.locator('#legacy-content')).to_have_count(0)
        password.fill(FIXTURE_PASSWORD)
        dialog.get_by_role('button', name='Unlock', exact=True).click()
        expect(self.page.locator('#legacy-content')).to_be_visible()
        expect(dialog).not_to_be_visible()
        self.page.locator('#legacy-action').click()
        expect(self.page.locator('#legacy-output')).to_have_text('1')
        expect(password).to_have_value('')
        expect(dialog.locator('input[name="username"]')).to_have_value('bd-trading')

    def test_legacy_engine_hold_remains_inactive(self):
        dialog = self.open_legacy_dialog('/8zt/legacy-hold')
        self.page.locator('#trading-password-input').fill(FIXTURE_PASSWORD)
        dialog.get_by_role('button', name='Unlock', exact=True).click()
        expect(self.page.locator('#legacy-content')).to_be_visible()
        expect(self.page.locator('.trading-shield-engine-hold')).to_be_visible()
        self.assertTrue(self.page.evaluate('()=>typeof window.fixtureLegacyEngine==="undefined"'))
        self.page.locator('#legacy-action').click()
        expect(self.page.locator('#legacy-output')).to_have_text('0')


if __name__ == '__main__':
    unittest.main(verbosity=2)
