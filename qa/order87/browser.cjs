// Offline Chromium fixtures. Run from the repository root with Playwright available.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sizes = [[360,800],[390,844],[768,1024],[844,390],[667,375]];
const tool = '/tools/competitive-intel/';
const booking = 'a[href^="https://calendly.com/"],a[href="https://gtmhelix.com/book/"]';
const launch = () => chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
  args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
const frame = p => p.bare ? p.waitForTimeout(100) : p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function visit(browser, url, [width,height], {root='public', double=false, consent='open', bare=false, patch}={}) {
  const page = await browser.newPage({viewport:{width,height}, isMobile:width<1000, hasTouch:width<1000,
    reducedMotion:'reduce', serviceWorkers:'block', javaScriptEnabled:!bare, locale:'en-GB', timezoneId:'Asia/Kolkata'});
  page.setDefaultTimeout(5000);
  page.navigations = [];
  page.bare = bare;
  await page.route('**/*', route => {
    const req = route.request(), u = new URL(req.url());
    if (u.origin !== 'http://localhost') {
      if (!req.isNavigationRequest()) return route.abort();
      page.navigations.push(u.pathname);
      return route.fulfill({status:204});
    }
    if (req.method() === 'POST') return route.fulfill({json:{ok:true,text:'Local result'}});
    const file = path.join(root,u.pathname,u.pathname.endsWith('/')?'index.html':'');
    if (patch && u.pathname === patch.file) {
      const body = fs.readFileSync(file,'utf8').replace(patch.from,patch.to);
      assert.notEqual(body,fs.readFileSync(file,'utf8'));
      return route.fulfill({body,contentType:file.endsWith('.css')?'text/css':'text/javascript'});
    }
    if (!fs.existsSync(file)) return route.abort();
    return route.fulfill({path:file});
  });
  await page.goto('http://localhost'+url);
  if (!bare && consent !== 'open') await page.locator('#hx-consent .hx-'+consent).tap();
  if (double) await page.evaluate(() => {
    const fonts = [...document.querySelectorAll('body,body *')].map(el=>[el,parseFloat(getComputedStyle(el).fontSize)]);
    for (const [el,size] of fonts) el.style.setProperty('font-size',2*size+'px','important');
  });
  if (!bare) await page.evaluate(() => document.fonts.ready);
  await frame(page);
  return page;
}
async function center(el) {
  return el.evaluate(a=>{
    const r=a.getBoundingClientRect(), x=r.x+r.width/2, y=r.y+r.height/2, hit=document.elementFromPoint(x,y);
    return {x,y,ok:a.contains(hit),receiver:hit?.localName+'.'+hit?.className};
  });
}
async function swipe(p,x,y,dy) {
  const c=await p.context().newCDPSession(p);
  for(let i=0;i<=6;i++) {
    await c.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y:y-dy*i/6}]});
    await p.waitForTimeout(17);
  }
  await p.waitForTimeout(95);
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await c.detach();
  await frame(p);
}
async function pool(jobs, run, n=4) {
  await Promise.all(Array.from({length:n},async()=>{while(jobs.length) await run(jobs.shift())}));
}
module.exports={launch,visit,tool,sizes,booking,frame,center,swipe,pool,assert};
