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
    first, second = get('.lot').first, get('.lot').last
    assert first.bounding_box()['y'] == second.bounding_box()['y']
    page.wait_for_function("Array.from(document.querySelectorAll('#lots img')).every(i=>i.complete&&i.naturalWidth>0)")
    for i in range(6):
        get('.lot').last.click()
        assert get('.winner').count()==1
        assert get('#proof a').first.get_attribute('href').endswith('.zip')
        if i == 0:
            assert '$500' in get('.winner').inner_text()
            assert '$385' in get('#result').inner_text()
            assert get('.lot .bar').first.evaluate('n=>n.style.width') == '23%'
            assert get('#advance').evaluate('n=>n===document.activeElement && n.getBoundingClientRect().bottom <= innerHeight')
            get('#proof .btn').last.press('Enter')
            get('#copy:enabled').wait_for()
            assert get('#term').input_value() == 'Canoe'
            assert get('#summary').evaluate('n=>n===document.activeElement')
            get('#term').press('Enter')
            assert get('#summary').evaluate('n=>n===document.activeElement')
            assert '$5,600' in get('#range').inner_text()
            assert get('#sales .bidKey:visible').count() == 6
            get('#sales summary').first.press('Enter')
            assert '$52 above' in get('#sales .lens').first.inner_text()
            get('#drawPair').press('Enter')
            assert first.evaluate('n=>n===document.activeElement')
            assert all('Canoe' in l.inner_text() for l in (first, second))
            assert 'view=challenge' in page.url and 'q=' not in page.url
            get('#challenge').click()
            assert page.evaluate('window.lastLink') == page.url
            first.press('Space')
            assert get('#score').is_hidden()
            get('#classic').press('Enter')
            assert get('#advance').evaluate('n=>n===document.activeElement')
            assert 'Score 1 / 6' == get('#score').inner_text()
            assert get('.winner').count() == 1
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        get('#advance').click()
    assert 'Round 1' in get('#round').inner_text()
    get('#browse').click()
    get('#copy:enabled').wait_for()
    get('#term').fill('canoe')
    assert '6 records' in get('#summary').inner_text()
    get('#region').select_option('NS')
    assert get('#drawPair').is_disabled()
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
    assert get('#comparison').is_hidden()
    get('#play').click()
    assert get('#game').is_visible()
    previous = page.url
    get('#how').click()
    assert get('#method').evaluate("d => d.open")
    assert page.url == previous
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def challenge(page):
    get = page.locator
    root = page.url.split('#')[0]
    link = root + '#view=challenge&a=2025-R5HA0018808&b=2025-R5MO0020074'
    page.goto(link)
    get('#classic').wait_for()
    page.reload()
    get('#classic').wait_for()
    assert 'Coleman' in get('.lot').first.inner_text()
    assert '17 Used Canoes' in get('.lot').last.inner_text()
    assert get('#proof a').count() == 0
    assert get('.winner').count() == 0
    get('.lot').last.press('Enter')
    assert '$5,100' in get('#result').inner_text()
    assert '$5,600' in get('.winner').inner_text()
    assert get('#proof a').count() == 2
    assert page.url == link
    page.goto(link.replace('R5MO0020074','R5HA0018808'))
    get('#challengeStatus').filter(has_text='That challenge').wait_for()
    assert 'Piano' in get('#lots').inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def main():
    (ROOT / 'browser-checks').mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pl:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            for width in (320, 375, 390, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.add_init_script('''Object.defineProperty(navigator, 'clipboard', {
                    value:{writeText:async (link) => window.lastLink = link}
                })''')
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                exercise(page)
                challenge(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
