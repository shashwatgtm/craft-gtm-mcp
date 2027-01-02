// node qa/order87/targets.cjs [path to OLD public] [optional page filter]
const fs = require('node:fs');
const {launch,visit,sizes,booking,pool,assert}=require('./browser.cjs');
const pages=fs.readdirSync('public',{recursive:true}).filter(f=>f.endsWith('.html')).map(f=>'/'+f.replace(/index.html$/,''));
const selector=booking+', a.hx-btn,a.btn,a.trow,a.tlink,a.slink,a.sample,button,[role="button"],input[type="submit"],input[type="button"]';
async function check(b,{url,size,double}) {
  const p=await visit(b,url,size,{double});
  try {
    const items=await p.evaluate(({selector,booking})=>{
      window.clicked=[];
      window.addEventListener('click',e=>{
        if(e.isTrusted&&!e.target.closest('#hx-consent')){
          window.clicked.push(e.target.closest('[data-probe]')?.dataset.probe);
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },true);
      return [...document.querySelectorAll(selector)].filter(a=>!a.closest('#hx-consent')).map((a,i)=>{
        a.dataset.probe=String(i);
        return {i,book:a.matches(booking),extra:!!a.closest('#result,details:not([open])')};
      }).sort((a,b)=>a.extra-b.extra);
    },{selector,booking});
    for (const consent of ['open','a','d']) {
      if (consent==='d') await p.evaluate(()=>window.helixCookieChoice());
      if (consent!=='open') await p.locator('#hx-consent .hx-'+consent).tap();
      assert.equal(await p.locator('#hx-consent').count(),Number(consent==='open'));
      const misses=[];
      let moved=0;
      for (const item of items) {
        const point=await p.evaluate(async i=>{
          const el=document.querySelector('[data-probe="'+i+'"]'), menu=document.querySelector('.hx9-menu');
          const tick=()=>new Promise(requestAnimationFrame);
          const result=el.closest('#result'),details=el.closest('details');
          if(result) result.hidden=false;
          if(details) details.open=true;
          menu.open=false;
          const fixed=el.closest('header.hx9-gh');
          const r=el.getBoundingClientRect();
          if(!r.width || !r.height) throw Error('hidden action '+i);
          const top=document.querySelector('.hx9-gh');
          const sticky=getComputedStyle(top).position==='sticky';
          const available=(document.querySelector('#hx-consent')?.getBoundingClientRect().top??innerHeight);
          const aim=((sticky ? top.offsetHeight : 0)+available)/2;
          const goal=fixed ? 0 : r.y+scrollY+r.height/2-aim;
          scrollTo(0,goal<=81 ? 200 : 0);
          await tick();
          const start=scrollY;
          menu.querySelector('summary').click();
          await tick();
          if(!menu.open) throw Error('menu did not open');
          scrollTo(0,goal);
          await tick();await tick();
          const box=el.getBoundingClientRect(), x=box.x+box.width/2,y=box.y+box.height/2;
          const hit=document.elementFromPoint(x,y);
          window.clicked=[];
          return {x,y,dy:Math.abs(start-scrollY),open:menu.open,hit:hit?.localName+'.'+hit?.className,ok:el.contains(hit)};
        },item.i);
        await p.touchscreen.tap(point.x,point.y);
        const clicks=await p.evaluate(()=>window.clicked);
        if(point.dy>80) moved++;
        if(point.open || !point.ok || clicks.length!==1 || clicks[0]!==String(item.i)) misses.push({...item,...point,clicks});
      }
      const heights=async page=>page.locator(booking).evaluateAll(list=>list.map(a=>{
        if(a.closest('#result')) a.closest('#result').hidden=false;
          if(a.closest('details')) a.closest('details').open=true;
        return (a.closest('p')||a.parentElement).getBoundingClientRect().height;
      }));
      let growth=[];
      if(process.argv[2] && consent==='open' && items.some(a=>a.book)) {
        const old=await visit(b,url,size,{root:process.argv[2],double});
        const expected=await heights(old),actual=await heights(p);
        growth=actual.flatMap((h,i)=>h>expected[i]?[{i,h,old:expected[i]}]:[]);
        await old.close();
      }
      const row={url,w:size[0],double,consent,total:items.length,book:items.filter(a=>a.book).length,moved,misses,growth};
      console.log(JSON.stringify(row));
      if(misses.length||growth.length||moved!==items.length)process.exitCode=1;
    }
  } finally {await p.close()}
}
(async()=>{
  const b=await launch();
  try {
    const jobs=[];
    for(const url of pages) if(!process.argv[3]||url.includes(process.argv[3]))
      for(const size of sizes) for(const double of [false,true])
        jobs.push({url,size,double});
    await pool(jobs,job=>check(b,job).catch(e=>{console.error(job,e.message);process.exitCode=1}),5);
  } finally {await b.close()}
})();
