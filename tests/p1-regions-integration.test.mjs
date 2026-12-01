import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import handler from '../netlify/functions/mcp.mjs';
import {regionNotes,NO_REGION_SUFFIX} from '../dist/region-reader.js';
import {explainSector} from '../dist/verticals.js';
import {seedCases,verticalCases,regionCases,rpc,caseArgs,sellerFields} from './p1-regions-cases.mjs';
const baseline=JSON.parse(readFileSync(new URL('./fixtures/p1-regions-no-region-baseline.json',import.meta.url),'utf8'));
const liveToolList = JSON.parse(readFileSync(new URL('../docs/live-tools-list-20261201.json', import.meta.url), 'utf8')).result;
const newWidgetTools = new Set(['launch_commander', 'competitive_intel']);
const uri = 'ui://helix/results/v1.html';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const text=r=>r.content.filter(x=>x.type==='text').map(x=>x.text).join('\n');
const stripSuffix=v=>typeof v==='string'?(v.endsWith(NO_REGION_SUFFIX)?v.slice(0,-NO_REGION_SUFFIX.length):v):Array.isArray(v)?v.map(stripSuffix):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,stripSuffix(x)])):v;
const removeQuestion=r=>stripSuffix({...r,content:r.content});
const suffix=t=>t.includes('## Region and industry context')?t.slice(t.indexOf('## Region and industry context')):'';
test('Tool definitions match live with the added results view links', async () => {
 const tools = liveToolList.tools.map(tool => newWidgetTools.has(tool.name) ? {
  ...tool, _meta: { ...tool._meta, ui: { ...tool._meta?.ui, resourceUri: uri }, 'openai/outputTemplate': uri },
 } : tool);
 assert.deepEqual(await rpc(handler, 'tools/list'), { ...liveToolList, tools });
});
for(const row of baseline.rows)test('No region byte parity and three runs: '+row.tool+' '+row.vertical,async()=>{
 for (let i = 0; i < 3; i++) {
  let result = await rpc(handler, 'tools/call', {name: row.tool, arguments: row.args});
  assert.ok(text(result).endsWith(NO_REGION_SUFFIX));
  if (newWidgetTools.has(row.tool)) {
   const { _meta: { helixResults, ...otherMetadata }, ...response } = result;
   assert.equal(helixResults.text, text(result));
   result = Object.keys(otherMetadata).length ? { ...response, _meta: otherMetadata } : response;
  }
  assert.equal(hash(removeQuestion(result)), row.sha256);
 }
});
for(const [vertical,product]of verticalCases)for(const [region,alias]of regionCases)test('Regional exact same meaning opposite and three runs: '+vertical+' '+region,async()=>{
 assert.equal(explainSector({seller:[product]}).vertical?.id,vertical);
 for(const c of seedCases){
  let first;
  for(const phrase of [`We sell in ${region}.`,`We sell in ${alias}.`]){
   const args=caseArgs(c,vertical,product+'. '+phrase);
   const result=await rpc(handler,'tools/call',{name:c.tool,arguments:args});assert.ok(!result.isError,c.tool);
   const notes=suffix(text(result));if(c.tool==='scale_paid_check')assert.doesNotMatch(text(result),/Which region applies|## Region and industry context/);else assert.ok(notes,c.tool+' has notes');
   if(first)assert.equal(notes,first,c.tool+' equivalent region notes');else first=notes;
   for(let run=1;run<3;run++)assert.deepEqual(await rpc(handler,'tools/call',{name:c.tool,arguments:args}),result);
   first=notes;
  }
  const opposite=caseArgs(c,vertical,product+`. We do not sell in ${region}.`);
  const result=await rpc(handler,'tools/call',{name:c.tool,arguments:opposite});assert.ok(!result.isError,c.tool);assert.equal(suffix(text(result)),'',c.tool+' opposite');
  // Scope equality is only within a tool. Other tools can have different supplied context.
  first=undefined;
 }
});

test('India and Germany fintech notes stay separate',async()=>{for(const c of seedCases){const outputs={};for(const country of ['India','Germany']){const args=caseArgs(c,'fintech','Fintech payment reconciliation software sold in '+country);outputs[country]=text(await rpc(handler,'tools/call',{name:c.tool,arguments:args}));}if(c.tool==='scale_paid_check'){for(const output of Object.values(outputs))assert.doesNotMatch(output,/Which region applies|## Region and industry context/);}else{assert.match(suffix(outputs.India),/Reserve Bank of India/);assert.doesNotMatch(suffix(outputs.Germany),/Reserve Bank of India/);assert.match(suffix(outputs.Germany),/Germany/);assert.notEqual(suffix(outputs.India),suffix(outputs.Germany));}}});
