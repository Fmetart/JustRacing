"""Verify the local static build (default) or the actual Pages site (--live)."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright


class ProjectSite(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if not path.startswith('/JustRacing/') or '..' in path or '/.' in path:
            return self.send_error(404)
        self.path = path[len('/JustRacing'):]
        return super().do_GET()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory='dist', **kwargs)


def verify(url, label):
    print('Checking', url, flush=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True, args=['--enable-gpu'])
        page = browser.new_page(viewport={'width': 1440, 'height': 810})
        errors, assets = [], set()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('requestfailed', lambda r: errors.append((r.url, r.failure)))
        page.on('console', lambda m: print(m.type, m.text[:400], flush=True))

        def response(r):
            if not r.ok:
                errors.append((r.status, r.url))
            elif '/assets/' in r.url:
                assets.add(urlsplit(r.url).path)

        page.on('response', response)
        try:
            result = page.goto(url, timeout=90000, wait_until='domcontentloaded')
            assert result.ok, f'{result.status}: {result.url}'
            page.wait_for_function('window.tick > 40', timeout=90000)
            assert len(assets) == 7, assets
            assert page.locator('#hud').is_visible()
            assert page.locator('#loading').is_hidden()
            page.screenshot(path=f'test/{label}.jpg', quality=91)
            page.keyboard.down('w')
            page.wait_for_function("document.getElementById('gear').textContent === '1'", timeout=6000)
            page.wait_for_timeout(750)
            page.keyboard.up('w')
            page.keyboard.press('Enter')
            page.wait_for_function("document.getElementById('mode').textContent === 'STREET RACE'")
            page.keyboard.down('w')
            page.wait_for_function("document.getElementById('elapsed').textContent.startsWith('00:01')", timeout=12000)
            page.keyboard.up('w')
            assert page.locator('#gear').inner_text() == '1'
            page.screenshot(path=f'test/{label}-race.jpg', quality=90)
            page.keyboard.press('Escape')
            page.locator('[data-action=quit]').click()
            page.keyboard.press('g')
            page.locator('[data-action=model]').click()
            assert page.locator('#panel h1').inner_text() == 'Nami S'
            page.keyboard.press('Escape')
            print('PASS: loaded 7 assets, drove, raced, exited and switched car.', page.evaluate('window.raceStats'))
            assert not errors, errors
        finally:
            if errors:
                print('Errors:', errors)
            browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--gl', action='store_true')
    args = parser.parse_args()
    suffix = '?gl=1' if args.gl else ''
    if args.live:
        verify('https://fmetart.github.io/JustRacing/' + suffix, 'pages')
    else:
        assert Path('dist/index.html').exists(), 'Run npm run build:site first'
        with ThreadingHTTPServer(('127.0.0.1', 0), ProjectSite) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                verify(f'http://127.0.0.1:{server.server_port}/JustRacing/' + suffix, 'local-site')
            finally:
                server.shutdown()
