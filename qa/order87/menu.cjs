// node qa/order87/menu.cjs [mutate]
const {launch,visit,tool,sizes,frame,center,swipe,pool,assert}=require('./browser.cjs');
const opened = p=>p.locator('.hx9-menu').evaluate(m=>m.open);
const focused = el=>el.evaluate(a=>a===document.activeElement);
const scroll = async(p,y)=>{await p.evaluate(y=>scrollTo(0,y),y);await frame(p)};
async function run(p,rule,touch) {
  const t=p.locator('.hx9-menu summary'), n=p.locator('.hx9-menu-nav'), a=n.locator('a');
  const menu = p.locator('.hx9-menu');
  async function open() {
    if(touch) {
      const pt=await center(t);
      assert(pt.ok,'Menu covered '+JSON.stringify(pt));
      await p.touchscreen.tap(pt.x,pt.y);
    } else await t.press('Enter');
    await frame(p);
    assert(await opened(p),'failed to open');
  }
  await menu.evaluate(m=>m.open=false);
  await scroll(p,0);
  await open();
  switch(rule) {
    case 1: { // Swiping beyond the last item must not chain to the page.
      await n.evaluate(el=>el.scrollTop=el.scrollHeight);
      const r=await n.boundingBox();
      await swipe(p,r.x+80,r.y+r.height-10,Math.min(130,r.height-22));
      assert.equal(await p.evaluate(()=>scrollY),0,'document moved');
      assert(await opened(p),'swipe dismissed menu');
      break;
    }
    case 2: {
      for(const y of [1,40,80,81]) {
        await scroll(p,y);
        assert.equal(await opened(p),y<=80,'threshold at '+y);
      }
      // An earlier animation can still be running at the moment of opening.
      await scroll(p,0);
      await p.evaluate(async()=>{
        scrollTo({top:320,behavior:'smooth'});
        await new Promise(resolve=>document.addEventListener('scroll',resolve,{once:true}));
        document.querySelector('.hx9-menu').open=true;
        await new Promise(resolve=>document.addEventListener('scrollend',resolve,{once:true}));
      });
      assert(await opened(p),'counted previous scroll');
      await scroll(p,240);
      assert(await opened(p),'upward boundary');
      await scroll(p,239);
      assert(!await opened(p),'upward dismissal');
      break;
    }
    case 3: {
      await a.first().focus();
      await scroll(p,114);
      assert(!await opened(p));
      assert(await focused(t),'focus lost on close');
      assert.equal(await p.evaluate(()=>scrollY),114,'jump');
      await scroll(p,0);await open();
      const outside=p.locator('.hx9-cta');
      await outside.focus();await frame(p);
      assert(!await opened(p) && await focused(outside),'focus moved back inside');
      break;
    }
    case 4:
      await a.first().focus();
      await p.keyboard.press('Escape');
      assert(!await opened(p) && await focused(t),'Escape lost focus');
      break;
    case 5: {
      await n.evaluate(el=>{
        el.scrollTop=0;
        window.hits=[];
        el.addEventListener('click',e=>{
          e.preventDefault();
          if(e.isTrusted) window.hits.push([...el.querySelectorAll('a')].indexOf(e.target.closest('a')));
        });
      });
      const count=await a.count();
      assert(count>2);
      const rect=await n.boundingBox();
      const bottom=await p.evaluate(()=>document.querySelector('#hx-consent')?.getBoundingClientRect().top??innerHeight);
      assert(rect.y+rect.height<=bottom+1,'menu under cookie prompt');
      for(let i=0;i<count;i++){
        const link=a.nth(i);
        if (touch) {
          for(let k=0;k<8;k++) {
            const box=await link.boundingBox();
            if(box && box.y+box.height<=rect.y+rect.height+1)break;
            await swipe(p,rect.x+80,rect.y+rect.height-9,Math.min(90,rect.height*.55));
          }
        } else {
          await p.keyboard.press('Tab');await frame(p);
          assert(await focused(link),'Tab missed '+i);
        }
        const pt=await center(link);
        assert(pt.ok,'covered link '+i+' '+JSON.stringify(pt));
        if(touch)await p.touchscreen.tap(pt.x,pt.y);
        else await p.keyboard.press('Enter');
      }
      assert.deepEqual(await p.evaluate(()=>window.hits),Array.from({length:count},(_,i)=>i));
      assert.equal(await p.evaluate(()=>scrollY),0,'page jumped');
      break;
    }
    case 6: {
      await a.last().focus();await frame(p);
      const {width,height}=p.viewportSize();
      for (const v of [{width:height,height:width},{width,height}]) {
        await p.setViewportSize(v);await frame(p);
        assert(await p.evaluate(()=>{
          const m=document.querySelector('.hx9-menu'),el=document.activeElement;
          const r=el.getBoundingClientRect();
          return (!m.open || m.offsetWidth>0) && el!==document.body && r.width>0 &&
            el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }),'rotation hid menu or focus');
      }
      break;
    }
    case 7:
      await scroll(p,p.viewportSize().height+100);
      assert((await n.boundingBox()).y+(await n.boundingBox()).height<=0,'scriptless menu sticks');
      break;
    case 8: {
      await menu.evaluate(m=>m.open=false);
      const link=p.locator('.hx-notenough a:visible').first();
      await link.evaluate(el=>el.scrollIntoView({block:'center'}));await frame(p);
      const pt=await center(link);
      assert(pt.ok,'booking center blocked');
      await link.evaluate(a=>a.addEventListener('click',e=>{e.preventDefault();window.hit=e.isTrusted}));
      if(touch)await p.touchscreen.tap(pt.x,pt.y);else await link.press('Enter');
      assert(await p.evaluate(()=>window.hit),'booking was not activated');
      break;
    }
  }
}
// Each mutation is served in memory for just one test. No file is changed.
const css='/assets/helix.css',js='/assets/look.js';
const mutations=[
  [css,'overscroll-behavior: contain;',''],
  [js,'> 80', '> 0'],
  [js,'if (escape || inside)', 'if (false)'],
  [js,"event.key === 'Escape'","false"],
  [js,'bar ? bar.offsetHeight : 0','0'],
  [js,'if (!toggle.offsetWidth) return closeMenu();',''],
  [css,'(scripting: none)','(scripting: initial-only)'],
  ['/assets/helix-look.css','.hx-look .hx-notenough a { display: inline-block;', '.hx-look .hx-notenough a { display: inline;']
];
async function suite(b,{size,consent,double,touch,mutation}) {
  const label=[size[0],consent,double?200:100,touch?'touch':'keyboard'];
  for(const rules of mutation?[[mutation]]:[[1,2,3,4,5,6],[7],[8]]) {
    const [file,from,to]=mutations[rules[0]-1];
    const p=await visit(b,rules[0]===8?'/connect/':tool,size,{double,consent,bare:rules[0]===7,patch:mutation?{file,from,to}:null});
    try {
      for (const rule of rules) {
        let error;
        try {await run(p,rule,touch)}catch(e){error=e.message}
        const ok=mutation?!!error:!error;
        console.log(JSON.stringify({label,rule,ok,error}));
        if(!ok)process.exitCode=1;
      }
    }finally{await p.close()}
  }
}
(async()=>{
  const b=await launch();
  const jobs=[];
  if(process.argv[2]==='mutate') {
    for(let i=1;i<=8;i++)jobs.push({mutation:i,size:sizes[i===6?2:i===5?3:0],double:i===5,consent:'open',touch:true});
  }else{
    for(const size of sizes)for(const consent of ['open','d'])for(const double of [false,true])for(const touch of [true,false])
      jobs.push({size,consent,double,touch});
  }
  try{await pool(jobs,j=>suite(b,j),3)}finally{await b.close()}
})();
