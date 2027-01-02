// node qa/order87/compare.cjs OLD_PUBLIC OUTPUT_DIRECTORY
const {PNG}=require('pngjs');
const fs=require('node:fs');
const {launch,visit,tool,frame,center,assert}=require('./browser.cjs');
const [old,out]=process.argv.slice(2);
async function photo(b,url,size,root,name) {
  const p=await visit(b,url,size,{root});
  try {
    assert(!await p.locator('.hx9-menu').evaluate(m=>m.open));
    await p.waitForTimeout(400);
    const img=await p.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled',timeout:90000});
    return PNG.sync.read(img);
  }finally{await p.close()}
}
async function compare(b,url,size){
  const name=(url.split('/').filter(Boolean).at(-1)||'home')+'-'+size[0];
  const a=await photo(b,url,size,old,'old-'+name);
  const c=await photo(b,url,size,'public','head-'+name);
  assert.equal(a.width,c.width);
  const spans=[];
  let pixels=0;
  for(let i=0;i<Math.max(a.data.length,c.data.length);i+=4){
    if(a.data[i]===c.data[i]&&a.data[i+1]===c.data[i+1]&&a.data[i+2]===c.data[i+2]&&a.data[i+3]===c.data[i+3])continue;
    const y=Math.floor(i/4/a.width),x=i/4%a.width;
    if(!spans.length || spans.at(-1).bottom+10<y)spans.push({top:y,left:x,right:x,pixels:0});
    const span=spans.at(-1);
    span.bottom=y;
    span.left=Math.min(span.left,x);
    span.right=Math.max(span.right,x);
    span.pixels++;pixels++;
  }
  console.log(JSON.stringify({name,old:a.height,head:c.height,pixels,spans}));
}
async function event(b,url) {
  const p=await visit(b,url,[390,844],{consent:'a'});
  try{
    await p.evaluate(()=>{
      window.events=[];
      window.AhrefsAnalytics={sendEvent:name=>events.push(name)};
    });
    const a=p.locator('.hx-notenough a:visible').first();
    await a.evaluate(el=>el.scrollIntoView({block:'center'}));await frame(p);
    const pt=await center(a);
    assert(pt.ok);
    await p.touchscreen.tap(pt.x,pt.y);
    await p.waitForTimeout(1500);
    const counts=await p.evaluate(()=>({
      ga:dataLayer.filter(e=>e[0]==='event'&&e[1]==='generate_lead').map(e=>e[2].method),
      ahrefs:events
    }));
    console.log(JSON.stringify({url,nav:p.navigations.length,...counts}));
    assert.equal(p.navigations.length,1);
    assert.deepEqual(counts,{ga:['calendly'],ahrefs:['lead_calendly']});
  }finally{await p.close()}
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await launch();
  try{
    for(const url of [tool,'/connect/']) await event(b,url);
    for(const url of ['/','/connect/',tool])for(const size of [[390,844],[1366,768]])await compare(b,url,size);
  } finally{await b.close()}
})();
