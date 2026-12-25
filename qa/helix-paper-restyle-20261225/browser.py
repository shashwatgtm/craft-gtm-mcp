"""Run from the project root with Python Playwright and system Chromium.
Pass a local release checkout with dist and dependencies, then a new output folder.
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


def capture(page, root, name, url, panel, width, filename):
    directory = root / 'public'
    headers = (directory / '_headers').read_text().split('Content-Security-Policy: ')[1].splitlines()[0]
    errors = []

    def local(route):
        req = route.request
        parsed = urlsplit(req.url)
        if parsed.hostname != urlsplit(ORIGIN).hostname:
            return route.abort()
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
        if msg.text.startswith("Loading the image 'https://www.googletagmanager.com/a?v=3&t=l&"):
            print(name, width, 'The image policy blocked the tag manager beacon.')
        else:
            errors.append(msg.text.split('?', 1)[0][:160])

    try:
        page.route('**/*', local)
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
            filename.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=filename, full_page=True, animations='disabled', timeout=300000)
        if errors or (filename and layout > width):
            raise RuntimeError(f'{name} at {width} px, scroll width {layout}, browser errors {errors}')
        return before, after
    finally:
        page.unroute('**/*', local)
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
        for name, url in pages.items():
            group = 'widgets' if name in views[1] else 'pages'
            for width in WIDTHS:
                case = f'{name}-{width}'
                output = args.output / group / f'{case}.png'
                before, after = [
                    capture(tabs[i], roots[i], name, url, views[i].get(name), width, output if i else None)
                    for i in range(2)
                ]
                changed = {k for i in [0, 1] for k, v in before[i].items() if after[i][k] != v}
                if changed - {'notices'}:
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
