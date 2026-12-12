import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
// TypeScript source keeps its emitted .js specifiers. Resolve only missing
// relative source imports to .ts, without changing production or built files.
registerHooks({resolve(specifier,context,nextResolve){
 try{return nextResolve(specifier,context);}
 catch(error){
  if(error.code==='ERR_MODULE_NOT_FOUND'&&specifier.startsWith('.')&&specifier.endsWith('.js')&&context.parentURL?.includes('/src/'))return nextResolve(specifier.slice(0,-3)+'.ts',context);
  throw error;
 }
}});
const alpha=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).name.includes('gtm-alpha');
const source=existsSync(new URL('../src/region-reader.ts',import.meta.url)) ? await import('../src/region-reader.ts') : null;
const {default:handler}=await import('../netlify/functions/mcp.mjs');
const {rpc}=await import('./p1-regions-cases.mjs');
const countries=[['SG'],['IN'],['IN'],['IN'],[],[],['IN','SG'],['SG'],['GB']];
const compiled=await import(alpha?'../netlify/lib/region-reader.js':'../dist/region-reader.js');
for(const [index,product_description] of [
 'We receive payments into our India bank account and sell lending software in Singapore.',
 'We sell lending software in India. We do not sell payment gateway software in India.',
 'We do not sell payment gateway software in India. We sell lending software in India.',
 'We sell lending software in India and we do not sell payment gateway software in India.',
 'We sell lending software in India. We do not sell lending software in India.',
 'We sell lending software in India. We cannot sell in India.',
 'We sell lending software in India and managed SOC services in Singapore.',
 'We sell lending software in Singapore under contracts denominated in INR.',
 'We sell lending software in the UK. The UK is not an EU member.',
].entries())test('region reader and function parity: '+product_description,async()=>{
 const args={product_description};
 const reading=compiled.readRegionContext(args);
 const notes=compiled.regionNotes(args);
 assert.deepEqual(reading.regions.flatMap(r=>r.countries),countries[index]);
 assert.deepEqual(reading,compiled.readRegionContext({product:product_description}));
 if(source){
  assert.deepEqual(reading,source.readRegionContext(args));
  assert.equal(notes,source.regionNotes(args));
 }
 const result=await rpc(handler,'tools/call',{name:'pmf_scorecard',arguments:{
  product:product_description, target_market:'enterprise_saas', current_metrics:'NPS 60'
 }});
 assert.ok(!result.isError);
 const answer=result.content.map(x=>x.text).join('\n');
 const start=answer.indexOf('\n\n## Region and industry context');
 assert.equal(start>=0,countries[index].length>0);
 assert.equal(start<0?'':answer.slice(start),notes);
});
