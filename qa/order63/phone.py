"""From the repository root with Python Playwright and Chromium installed:

python qa/order63/phone.py centres.json
python qa/order63/phone.py controls

The matrix writes the measurements before asserting so misses remain inspectable.
The controls check uses touch, keyboard and a simulated drop in viewport height.
"""
import asyncio
import functools
import json
import shutil
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.async_api import async_playwright

SIZES = [(360, 740), (390, 844), (768, 1024), (1366, 768)]
PAGES = sorted(p.relative_to("public").as_posix() for p in Path("public").rglob("*.html"))
MEASURE = """async () => {
  const frame = () => new Promise(requestAnimationFrame);
  await document.fonts.ready;
  const menu = document.querySelector('.hx9-menu');
  const summary = menu.querySelector('summary');
  const mobile = !!summary.getClientRects().length;
  const targets = [...document.querySelectorAll(
    'a[href*="calendly.com/"], a.hx-btn, a.btn, a.trow, button, [role="button"], input[type="submit"], input[type="button"]'
  )].filter(el => !el.closest('#hx-consent'));
  const results = [];
  // Test initially visible controls first. Reveal conditional controls locally without a form submission.
  const conditional = el => el.closest('#result[hidden],details:not([open])');
  const ordered = targets.map((el, i) => ({el,i,extra:!!conditional(el)})).sort((a,b)=>a.extra-b.extra);
  for (const {el,i,extra} of ordered) {
    if (extra) {
      const section = el.closest('#result');
      if (section) section.hidden = false;
      const details = el.closest('details');
      if (details) details.open = true;
    }
    const fixed = el.closest('.hx9-gh');
    const label = el.innerText.trim().slice(0,48);
    if (!el.getClientRects().length) throw Error('Hidden target: '+label);
    const row = {i, label, extra, booking: el.matches('a[href*="calendly.com/"]')};
    for (const mode of ['closed','opened']) {
      menu.open = false;
      // Start away from the destination even for a button already near the top.
      const initial = el.getBoundingClientRect();
      const goal = fixed ? 120 : initial.top + scrollY + initial.height/2 - innerHeight/2;
      scrollTo({top:goal < 80 ? 160 : 0, behavior:'instant'});
      await frame();
      const y = scrollY;
      if (mode === 'opened') {
        if (mobile) summary.click();
        else menu.open = true; // Desktop CSS keeps the mobile menu hidden.
      }
      scrollTo({top:goal,behavior:'instant'});
      await frame();
      if (scrollY === y && document.documentElement.scrollHeight > innerHeight)
        throw Error('No scroll: '+label);
      const moved = scrollY !== y;
      // A short header scrolls off screen. Verify dismissal before returning to its action.
      if (fixed && getComputedStyle(fixed).position !== 'sticky') {
        if (mobile && menu.open) throw Error('Menu stayed open on page scroll');
        scrollTo({top:0,behavior:'instant'});
        await frame();
      }
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      const blocker = el.contains(hit) ? '' : hit?.closest('.hx9-menu') ? '.hx9-menu'
        : hit?.closest('#hx-consent') ? '#hx-consent' : hit ? hit.tagName+'.'+hit.className : 'outside';
      row[mode] = {blocker, open: mobile && menu.open, moved,
                   lines:el.getClientRects().length};
    }
    results.push(row);
  }
  menu.open=false;
  return {mobile,results};
}"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

async def restrict(context, origin):
    async def local(route):
        url = route.request.url
        if url.startswith(origin + '/') and '/assets/ga/' not in url:
            await route.continue_()
        else:
            await route.abort()
    await context.route("**/*", local)

async def interactions(browser, origin, width, height):
    """Exercise native controls and measure emitted events without allowing delivery."""
    context = await browser.new_context(viewport=dict(width=width,height=height),
        has_touch=True, is_mobile=width<1000, reduced_motion="reduce", service_workers="block")
    await restrict(context, origin)
    page = await context.new_page()
    page.set_default_timeout(5000)
    await page.goto(origin+'/')
    await page.evaluate("document.fonts.ready")
    menu = page.locator('.hx9-menu')
    summary = menu.locator('summary')
    nav = menu.locator('nav')
    async def opened(value):
        assert await menu.evaluate('m=>m.open') == value, (width, value)
    async def swipe(x, y):
        session = await context.new_cdp_session(page)
        async def touch(kind, points):
            await session.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
        await touch('touchStart',[dict(x=x,y=y)])
        for step in range(1,9):
            await touch('touchMove',[dict(x=x,y=y-step*14)])
            await page.wait_for_timeout(24)
        await page.wait_for_timeout(100)
        await touch('touchEnd',[])
        await session.detach()

    if width <= 768:
        await summary.tap()
        await opened(True)
        await summary.tap()
        await opened(False)
        await summary.focus()
        await page.keyboard.press('Enter')
        await opened(True)
        await page.keyboard.press('Tab')
        assert await nav.evaluate('n=>n.contains(document.activeElement)')
        await opened(True)
        await page.keyboard.press('Shift+Tab')
        await page.keyboard.press('Shift+Tab')
        await opened(False)
        assert await page.evaluate("document.activeElement.matches('.hx9-cta')")
        await summary.press('Space')
        await opened(True)
        await page.locator('#hx-consent a').focus()
        await opened(False)

    for method in ['touch','keyboard']:
        for cls, value in [('.hx-a','granted'),('.hx-d','denied')]:
            await page.evaluate('window.helixCookieChoice()')
            control = page.locator('#hx-consent '+cls)
            if method == 'touch':
                await control.tap()
            else:
                await control.press('Enter')
            assert await page.evaluate("localStorage.getItem('helix-consent')") == value
            assert not await page.locator('#hx-consent').count()

    if width <= 768:
        await page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
        await summary.tap()
        await opened(True)
        # Simulate loss of viewport height, then drag inside the shorter menu.
        await page.set_viewport_size(dict(width=width,height=520))
        await page.evaluate('new Promise(requestAnimationFrame)')
        await opened(True)
        await swipe(width-100,380)
        await page.wait_for_function("document.querySelector('.hx9-menu-nav').scrollTop > 0")
        await opened(True)
        assert await page.evaluate('scrollY') == 0
        await page.set_viewport_size(dict(width=width,height=height))
        await opened(True)
        await swipe(12,400)
        await page.wait_for_function("scrollY > 0 && !document.querySelector('.hx9-menu').open")

    # Count events at the site boundary, never send to a collector or booking destination.
    await page.evaluate("""() => {
        window.leads = [];
        window.gtag = (cmd,name,data) => {
          if (cmd==='event' && name==='generate_lead') leads.push(data.method);
        };
        window.ahrefsEvents = [];
        window.AhrefsAnalytics = {sendEvent: name=>ahrefsEvents.push(name)};
        document.querySelector('a[href*="calendly.com/"]').scrollIntoView({block:'center',behavior:'instant'});
    }""")
    await page.evaluate('new Promise(requestAnimationFrame)')
    rect = await page.locator('a[href*="calendly.com/"]').bounding_box()
    x,y = rect['x']+rect['width']/2,rect['y']+rect['height']/2
    if width <= 768:
        await page.touchscreen.tap(x,y)
    else:
        await page.mouse.click(x,y)
    assert await page.evaluate('[leads,ahrefsEvents]') == [['calendly'],['lead_calendly']], width
    await context.close()
    print('Controls and single booking event passed at',width,flush=True)

async def matrix(browser, origin, width, height):
    context = await browser.new_context(viewport=dict(width=width,height=height),
        has_touch=True, is_mobile=width<1000, reduced_motion="reduce", service_workers="block")
    missing = set()
    await restrict(context,origin)
    page = await context.new_page()
    page.on("response",lambda r: missing.add(r.url) if r.status >= 400 else None)
    rows = []
    for path in PAGES:
        for choice in ('open','accepted','declined'):
            await page.goto(origin+'/'+path.removesuffix('index.html'))
            if choice != 'open':
                await page.locator('#hx-consent '+('.hx-a' if choice=='accepted' else '.hx-d')).click()
            assert await page.locator('#hx-consent').count() == int(choice=='open')
            data = await page.evaluate(MEASURE)
            assert data['mobile'] == (width <= 768) and data['results'], (path, width)
            rows.append(dict(page=path,width=width,cookie=choice,**data))
            await page.evaluate("localStorage.removeItem('helix-consent')")
    await context.close()
    assert not missing, missing
    return rows

async def main(dest):
    assert PAGES, 'Run from the repository root'
    server = ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='public'))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    origin = 'http://127.0.0.1:'+str(server.server_port)
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-background-networking'])

        if dest == 'controls':
            await asyncio.gather(*(interactions(browser,origin,*size) for size in SIZES))
            await browser.close()
            server.shutdown()
            return
        groups = await asyncio.gather(*(matrix(browser,origin,*size) for size in SIZES))
        await browser.close()
    server.shutdown()
    rows = sum(groups,[])
    Path(dest).write_text(json.dumps(rows))
    blocked = [(r['page'],r['width'],r['cookie'],t['label'],m,t[m]['blocker'])
               for r in rows for t in r['results'] for m in ('closed','opened') if t[m]['blocker']]
    print(len(rows),'page states,',sum(len(r['results'])*2 for r in rows),'centres,',len(blocked),'blocked')
    assert not blocked, blocked[:3]
    assert all(not t['opened']['open'] for r in rows for t in r['results'] if t['opened']['moved'])

if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    asyncio.run(main(sys.argv[1]))
