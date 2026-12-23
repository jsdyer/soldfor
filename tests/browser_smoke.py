"""Check the actual static site at phone and desktop widths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(page):
    get = page.locator
    page.set_default_timeout(6500)
    get('#app').wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.screenshot(path=ROOT / 'browser-checks' / f"{page.viewport_size['width']}.png")
    assert 'Canoe' in get('#lots').inner_text()
    page.wait_for_function("Array.from(document.querySelectorAll('#lots img')).every(i=>i.complete&&i.naturalWidth>0)")
    for i in range(6):
        get('.lot').last.click()
        assert get('.winner').count()==1
        assert get('#proof a').first.get_attribute('href').endswith('.zip')
        if i == 0:
            assert '$500' in get('.winner').inner_text()
            assert '$385' in get('#result').inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        get('#advance').click()
    assert 'Round 1' in get('#round').inner_text()
    get('#browse').click()
    get('#copy:enabled').wait_for()
    get('#term').fill('canoe')
    assert '6 records' in get('#summary').inner_text()
    get('#region').select_option('NS')
    get('#sales summary').first.click()
    assert get('#sales a').first.get_attribute('href').endswith('.zip')
    get('#year').select_option('2017')
    get('#copy:enabled').wait_for()
    get('#clear').click()
    assert '29,103' in get('#summary').inner_text()
    get('#next').click()
    page.reload()
    get('#copy:enabled').wait_for()
    assert '2 /' in get('#number').inner_text()
    get('#term').fill('zzzz-absent-thing')
    assert 'No matching' in get('#sales').inner_text()
    get('#play').click()
    assert get('#game').is_visible()
    previous = page.url
    get('#how').click()
    assert get('#method').evaluate("d => d.open")
    assert page.url == previous
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def main():
    (ROOT / 'browser-checks').mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pl:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            for width in (375, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                exercise(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
