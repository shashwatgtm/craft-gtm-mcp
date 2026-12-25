"""Run from the project root with Python Playwright and system Chromium.
Pass an e3ef6294 release checkout with dist and dependencies, then a new output folder.
Both servers run in memory. Chromium uses local files and no external services.
"""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path
from urllib.parse import urlsplit, unquote

from playwright.sync_api import sync_playwright

ROOT = Path.cwd()
ORIGIN = 'https://craft-gtm.gtmhelix.com'
WIDGET_SCRIPT = Path(__file__).with_name('browser-widgets.mjs').read_bytes()
WIDTHS = [375, 1440]


def widgets(root):
    cases = {}
    for profile in ('current', 'wave'):
        output = subprocess.check_output(['node', '--input-type=module', '-', profile],
                                         cwd=root, input=WIDGET_SCRIPT)
        cases.update(json.loads(output))
    return cases


# Keep text node boundaries and hidden application content. Compare the hidden font licence separately.
DOM = """() => {
  const all = s => [...document.querySelectorAll(s)];
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const text = [], visible = [], notices = [], links = [], headings = [], sections = [];
  while (nodes.nextNode()) {
    const n = nodes.currentNode, e = n.parentElement;
    if (e.closest("script,style") || !n.data.trim()) continue;
    if (e.closest('footer details[hidden] pre')) notices.push(n.data);
    else {
      text.push(n.data);
      const range = new Range();
      range.selectNode(n);
      if (range.getClientRects().length && getComputedStyle(e).visibility === 'visible')
        visible.push(n.data);
    }
  }
  for (const a of all('a,area,form')) links.push([a.tagName, a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('action')]);
  for (const e of all('h1,h2,h3,h4,h5,h6,[role=heading]')) headings.push([e.tagName, e.getAttribute('aria-level'), e.textContent]);
  for (const e of all('section,article,aside,nav,header,footer,main')) sections.push([e.tagName, e.id, e.getAttribute('aria-label'), e.querySelector('h1,h2,h3,h4,h5,h6')?.textContent]);
  return {text, visible, links, headings, sections, notices};
}"""


def expected_header(snapshot):
    """Apply only B2 to the release snapshot. The hidden notice must match exactly."""
    for key in ('text', 'visible'):
        assert snapshot[key][0] == 'Helix GTM Consulting'
        snapshot[key][0:1] = ['h', 'Helix GTM Consulting', 'All tools', 'Guides', 'Work with Shashwat']
    snapshot['links'][:0] = [['A', url, '_blank', None] for url in (
        'https://tools.gtmhelix.com/tools/', 'https://gtmhelix.com/guides/',
        'https://gtmhelix.com/lets-get-started/')]
    assert snapshot['sections'][0][0] == 'HEADER'
    snapshot['sections'].insert(1, ['NAV', '', 'Helix GTM Consulting', None])


def check_home_palette(page):
    gradient, dots, fills = page.evaluate("""() => {
      const hero = document.querySelector('.hero.hx-apphome');
      const dots = ['::before', '::after'].map(pseudo => {
        const style = getComputedStyle(hero, pseudo);
        return [style.backgroundImage, style.opacity];
      });
      const labels = document.querySelectorAll('.hx-viz-tag, .chip');
      return [getComputedStyle(hero).backgroundImage, dots,
              [...labels].map(el => getComputedStyle(el).backgroundColor)];
    }""")
    stops = ['rgb(242, 198, 191)', 'rgb(248, 225, 218)', 'rgb(243, 240, 235)', 'rgb(216, 232, 238)']
    positions = [gradient.index(stop) for stop in stops]
    assert positions == sorted(positions), gradient
    assert 'rgb(100, 18, 32)' in dots[0][0] and dots[0][1] == '0.42', dots
    assert 'rgb(29, 20, 22)' in dots[1][0] and dots[1][1] == '0.22', dots
    assert fills == ['rgb(243, 234, 223)'] * 4, fills


def check_parts(page, panel, width):
    marks = page.locator('.hx9-mark').evaluate_all("""els => els.map(el => {
        const s = getComputedStyle(el);
        return [el.innerText, el.getAttribute('aria-hidden'), s.width, s.height, s.borderRadius,
                s.color, s.backgroundColor, s.fontFamily, s.fontStyle, s.fontWeight, s.fontSize];
    })""")
    size, font = ('34px', '26px') if width <= 900 else ('40px', '30px')
    expected = ['h', 'true', size, size, '9px', 'rgb(255, 255, 255)', 'rgb(193, 18, 31)',
                'Georgia, "DejaVu Serif", serif', 'italic', '700', font]
    assert marks == [expected] * (1 if panel else 2), marks
    if panel:
        style = page.evaluate("""() => {
          const get = selector => getComputedStyle(document.querySelector(selector));
          const footer = get('footer'), contact = get('header .contact');
          return [footer.color, footer.backgroundColor, contact.color, contact.backgroundColor,
                  [...document.querySelectorAll('thead th')].every(el => {
                    const s = getComputedStyle(el);
                    return s.color === footer.color && s.backgroundColor === footer.backgroundColor;
                  })];
        }""")
        assert style == ['rgb(29, 20, 22)', 'rgb(243, 234, 223)', 'rgb(255, 253, 249)',
                         'rgb(100, 18, 32)', True], style


def capture(page, root, name, url, panel, width, filename):
    directory = root / 'public'
    headers = (directory / '_headers').read_text().split('Content-Security-Policy: ')[1].splitlines()[0]
    errors = []

    def local(route):
        req = route.request
        parsed = urlsplit(req.url)
        if panel and req.is_navigation_request():
            return route.fulfill(body=panel['html'], content_type='text/html; charset=utf-8')
        file = (directory / unquote(parsed.path.lstrip('/'))).resolve()
        if file.is_dir():
            file /= 'index.html'
        if not file.is_relative_to(directory) or not file.is_file():
            errors.append('Missing asset ' + parsed.path)
            return route.abort()
        extra = {'Content-Security-Policy': headers} if file.suffix == '.html' else {}
        return route.fulfill(path=file, headers=extra)

    page.set_viewport_size({'width': width, 'height': 844 if width == 375 else 960})

    def on_error(error):
        errors.append(str(error))

    def on_console(msg):
        if 'Content Security Policy' not in msg.text:
            return
        # Both builds block this optional image. Report it without its tracking parameters.
        if msg.text.startswith(("Loading the image 'https://www.googletagmanager.com/a?v=3&t=l&",
                                "Loading the image 'https://www.googletagmanager.com/td?")):
            print(name, width, 'The image policy blocked the tag manager beacon.')
        else:
            errors.append(msg.text.split('?', 1)[0][:160])

    try:
        page.route(ORIGIN + '/**', local)
        page.on('pageerror', on_error)
        page.on('console', on_console)
        page.goto(ORIGIN + url, wait_until='load')
        if panel:
            page.wait_for_selector('#sections section, #result section', timeout=60000)
        # Compare consent text, then decline before the full page captures.
        before = page.evaluate(DOM)
        page.evaluate("() => document.querySelector('#hx-consent .hx-d')?.click()")
        page.evaluate('''async () => {
          await document.fonts.ready;
          for(const img of document.images) {
            img.loading='eager';
            await img.decode();
          }
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        }''')
        after = page.evaluate(DOM)
        layout = page.evaluate("() => document.documentElement.scrollWidth")
        if filename:
            check_parts(page, panel, width)
            if name == 'home':
                check_home_palette(page)
            filename.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=filename, full_page=True, animations='disabled', timeout=300000)
        if errors or (filename and layout > width):
            raise RuntimeError(f'{name} at {width} px, scroll width {layout}, browser errors {errors}')
        return before, after
    finally:
        page.unroute(ORIGIN + '/**', local)
        page.remove_listener('pageerror', on_error)
        page.remove_listener('console', on_console)


def digest(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False).encode()).hexdigest()


def routes(root):
    pages = {}
    for file in sorted((root / 'public').rglob('*.html')):
        path = file.relative_to(root / 'public').as_posix().removesuffix('index.html')
        key = path.strip('/').replace('/', '-').removesuffix('.html') or 'home'
        pages[key] = '/' + path
    return pages


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('base', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    roots = [args.base.resolve(), ROOT]
    views = [widgets(root) for root in roots]
    pages = routes(ROOT)
    if pages != routes(roots[0]) or views[0].keys() != views[1].keys():
        raise RuntimeError('Page or widget inventory changed')
    for key, panel in views[1].items():
        if views[0][key]['uri'] != panel['uri']:
            raise RuntimeError('Widget address changed for ' + key)
        pages[key] = '/__widget/' + key + '.html'
    reports = {'pages': {}, 'widgets': {}}
    failed = False
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path='/usr/bin/chromium')
        print('Chromium', browser.version)
        tabs = []
        for panels in views:
            page = browser.new_page(reduced_motion='reduce', service_workers='block')
            data = {pages[key]: view['globals'] for key, view in panels.items()}
            page.add_init_script("localStorage.removeItem('helix-consent'); window.openai=(" +
                                 json.dumps(data) + ")[location.pathname];")
            page.set_default_timeout(120000)
            page.context.route('**/*', lambda route: route.abort())
            tabs.append(page)
        for name, url in sorted(pages.items(), key=lambda item: item[0] not in ("home", "wave-event-portfolio-plan", "results-pmf-scorecard")):
            group = 'widgets' if name in views[1] else 'pages'
            for width in WIDTHS:
                case = f'{name}-{width}'
                output = args.output / group / f'{case}.png'
                before, after = [
                    capture(tabs[i], roots[i], name, url, views[i].get(name), width, output if i else None)
                    for i in range(2)
                ]
                if group == 'widgets':
                    for snapshot in before:
                        expected_header(snapshot)
                changed = {k for i in [0, 1] for k, v in before[i].items() if after[i][k] != v}
                if changed:
                    failed = True
                print(case, 'changes', sorted(changed), flush=True)
                reports[group][case] = {
                    'page': views[1].get(name, {}).get('uri', url),
                    'width': width,
                    'changed': sorted(changed),
                    'counts': {k: len(v) for k, v in after[1].items()},
                    'digests': {key: digest([after[0][key], after[1][key]]) for key in after[1]},
                }
        browser.close()
    for group, data in reports.items():
        (args.output / group / 'dom.json').write_text(json.dumps(data, indent=2) + '\n')
    if failed:
        raise SystemExit('DOM differences detected')


if __name__ == '__main__':
    main()
