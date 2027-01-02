"""Run with Python Playwright and Chromium from the repository root.
python qa/order73/landscape.py public OUTPUT_DIRECTORY [menus|centres]
The first argument can also be a public directory extracted from another commit.
"""
import asyncio
import functools
import json
import shutil
import sys
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.async_api import async_playwright

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'order63'))
from phone import MEASURE, Quiet, restrict

SIZES = [(844, 390), (667, 375), (740, 360), (360, 800), (390, 844), (768, 1024)]
CENTRES = [SIZES[0], *SIZES[3:], (1366, 768)]


async def swipe(page, x, bottom, distance):
    # Real Chromium touch input, with a pause at the end to limit momentum.
    session = await page.context.new_cdp_session(page)
    for i in range(7):
        await session.send('Input.dispatchTouchEvent', {
            'type': 'touchMove' if i else 'touchStart',
            'touchPoints': [{'x': x, 'y': bottom - distance * i / 6}],
        })
        await page.wait_for_timeout(20)
    await page.wait_for_timeout(100)
    await session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await session.detach()
    await page.evaluate('new Promise(requestAnimationFrame)')


async def visit_links(page, method, pictures):
    menu = page.locator('.hx9-menu')
    summary = menu.locator('summary')
    await page.evaluate("""() => {
        scrollTo({top:0,behavior:'instant'});
        document.querySelector('.hx9-menu').open=false;
        window.hits=[];
    }""")
    await page.evaluate('new Promise(requestAnimationFrame)')
    if method == 'touch':
        await summary.tap()
    else:
        await summary.press('Enter')
    assert await menu.evaluate('m=>m.open')
    if pictures and method == 'touch':
        await page.screenshot(path=pictures/'opened.png')
    point = """a => {
        const r=a.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
        return a.contains(document.elementFromPoint(x,y)) ? [x,y] : null;
    }"""
    # On tall screens all items already fit. Swipe inside the panel once, too.
    if method == 'touch' and await menu.locator('nav').evaluate('n=>n.scrollHeight<=n.clientHeight'):
        box = await menu.locator('nav').bounding_box()
        await swipe(page, box['x']+90, box['y']+220, 105)
    links = menu.locator('nav a')
    count = await links.count()
    assert count
    for i in range(count):
        link = links.nth(i)
        if method == 'keyboard':
            await page.keyboard.press('Tab')
            await page.evaluate('new Promise(requestAnimationFrame)')
            if not await link.evaluate('a=>a===document.activeElement') or not await link.evaluate(point):
                break
            await page.keyboard.press('Enter')
        else:
            xy = await link.evaluate(point)
            if not xy:
                # Drag the visible part of the panel. For an offscreen panel, scroll toward it.
                x, y, distance = await menu.locator('nav').evaluate("""nav => {
                    const r=nav.getBoundingClientRect();
                    const floor=document.querySelector('#hx-consent')?.getBoundingClientRect().top ?? innerHeight;
                    const end=Math.min(r.bottom,floor)-12;
                    return [r.right-70,end,Math.min(128,Math.max(80,end-r.top-16))];
                }""")
                await swipe(page, x, y, distance)
                xy = await link.evaluate(point)
            if not xy:
                break
            await page.touchscreen.tap(*xy)
    if pictures:
        await page.screenshot(path=pictures/(method+'.png'))
    hits = await page.evaluate('hits')
    return {'expected':count, 'hits':hits, 'open':await menu.evaluate('m=>m.open')}


async def menu_case(page, pictures):
    # Retain native click dispatch, suppress navigation to external destinations.
    await page.evaluate("""() => {
        const nav=document.querySelector('.hx9-menu nav');
        const links=[...nav.querySelectorAll('a')];
        nav.addEventListener('click',e=>{
            e.preventDefault();
            if(e.isTrusted) hits.push(links.indexOf(e.target.closest('a')));
        });
    }""")
    return {m:await visit_links(page,m,pictures) for m in ['touch','keyboard']}


async def controls(page, width):
    for how in ['tap','key']:
        for cls, value in [('.hx-a','granted'),('.hx-d','denied')]:
            await page.evaluate('window.helixCookieChoice()')
            button = page.locator('#hx-consent '+cls)
            if how == 'tap':
                await button.tap()
            else:
                await button.press('Enter')
            assert await page.evaluate("localStorage.getItem('helix-consent')") == value
            assert not await page.locator('#hx-consent').count()
    await page.evaluate("""() => {
        window.events=[];
        window.gtag=(kind,event,data)=>{
          if(kind==='event' && event==='generate_lead') events.push(data.method);
        };
        window.AhrefsAnalytics={sendEvent:name=>events.push(name)};
        document.querySelector('a[href*="calendly.com/"]').scrollIntoView({block:'center',behavior:'instant'});
    }""")
    await page.evaluate('new Promise(requestAnimationFrame)')
    r = await page.locator('a[href*="calendly.com/"]').bounding_box()
    device = page.touchscreen.tap if width <= 900 else page.mouse.click
    await device(r['x']+r['width']/2, r['y']+r['height']/2)
    assert await page.evaluate('events') == ['calendly','lead_calendly']


async def check(browser, base, paths, out, mode, width, height):
    ctx = await browser.new_context(viewport={'width':width,'height':height},
        has_touch=True, is_mobile=width<=900, reduced_motion='reduce', service_workers='block')
    await restrict(ctx,base)
    page = await ctx.new_page()
    rows = []
    for path in paths:
        for state in (['open'] if mode=='menus' else ['open','accepted','declined']):
            await page.goto(base+'/'+path.removesuffix('index.html'))
            await page.evaluate('document.fonts.ready')
            if state != 'open':
                await page.locator('#hx-consent '+('.hx-a' if state=='accepted' else '.hx-d')).click()
            assert await page.locator('#hx-consent').count() == int(state=='open')
            if mode == 'menus':
                assert await page.locator('details nav').count() == 1
                data = await menu_case(page, out if width==844 and path=='index.html' else None)
            else:
                data = await page.evaluate(MEASURE)
                assert data['mobile'] == (width<=900) and data['results']
            rows.append(dict(page=path,width=width,height=height,cookie=state,**data))
            await page.evaluate("localStorage.removeItem('helix-consent')")
    await page.goto(base+'/')
    await page.evaluate('document.fonts.ready')
    await controls(page,width)
    await ctx.close()
    print(width,mode,'cookie and booking checks passed',flush=True)
    return rows


async def main(root, out, mode):
    paths = sorted(p.relative_to(root).as_posix() for p in root.rglob('*.html'))
    assert paths and mode in ('menus','centres')
    out.mkdir(exist_ok=True, parents=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(server.server_port)
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=shutil.which('chromium'),
                                        args=['--disable-background-networking'])
        sizes = SIZES if mode=='menus' else CENTRES
        groups=await asyncio.gather(*(check(browser,base,paths,out,mode,*size) for size in sizes))
        await browser.close()
    server.shutdown()
    rows=sum(groups,[])
    (out/(mode+'.json')).write_text(json.dumps(rows))
    if mode=='menus':
        failures=[(row['page'],row['width'],m) for row in rows for m in ('touch','keyboard')
                  if row[m]['hits']!=list(range(row[m]['expected'])) or not row[m]['open']]
    else:
        failures=[(row['page'],row['width'],t['label'],m) for row in rows for t in row['results']
                  for m in ('closed','opened') if t[m]['blocker'] or t[m]['open']]
    print(mode,len(rows),'cases,',len(failures),'failures')
    assert not failures, failures[:4]


if __name__=='__main__':
    asyncio.run(main(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]))
