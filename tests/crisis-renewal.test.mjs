import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { rpc, blockNetwork } from './helpers/field-evals.mjs';
const restore = blockNetwork();
after(restore);
const missing = 'MISSING';
function assertPauses(result, order) {
  assert.deepEqual(result.structuredContent.steps.map(s => s.tool), order);
  const text = result.content[0].text;
  for (const s of result.structuredContent.steps) {
    assert.ok(s.how_to_read.length > 60, s.tool);
    assert.ok(text.includes(s.how_to_read), s.tool);
  }
  assert.doesNotMatch(text, /[‐‑‒–—―]|\s-\s|(?:^|\n)- |<script>|undefined|NaN|Infinity/);
}
async function inventory(names) {
  const first = await rpc('tools/list');
  const listed = await rpc('tools/list', {_meta:{'gtmhelix.com/workflows':true}});
  assert.deepEqual(listed.tools.slice(0,first.tools.length),first.tools);
  const added = listed.tools.slice(first.tools.length);
  assert.deepEqual(added.map(t => t.name), names);
  for (const t of added) {
    assert.equal(t.annotations.readOnlyHint, true);
    assert.equal(t.annotations.openWorldHint, false);
    assert.equal(t.inputSchema.additionalProperties, false);
    assert.ok(!first.tools.some(old => old.name === t.name));
  }
}
const sectors = [
  ['logistics_tech', 'dispatch teams', 'late loads', 'EUR'],
  ['fintech', 'payments teams', 'failed transfers', 'INR'],
  ['saas', 'support teams', 'unassigned tickets', 'GBP'],
  ['vertical_saas', 'practice managers', 'missed bookings', 'SGD'],
  ['ai_native', 'model reviewers', 'flagged replies', 'AED'],
  ['ites', 'delivery leads', 'missed handovers', 'INR'],
  ['telecom', 'network operators', 'dropped calls', 'GBP'],
  ['software', 'release teams', 'blocked builds', 'USD'],
  ['cybersecurity', 'security analysts', 'untriaged alerts', 'EUR'],
];
import { reviewRenewal } from '../dist/crisis-renewal.js';
const name = 'crisis_renewal_review';
const call = args => rpc('tools/call', {name, arguments:args});
const order = ['crisis_planner', 'retention_playbook'];
const results = r => r.structuredContent.steps.map(s => s.output);
function healthy([industry, customer_segment, work, currency]){
  return {company:'case review service', industry, customer_base:'b2b_enterprise', company_size:'startup_under_50',
    data_sensitivity:'medium_business_data', incident_type:'service_outage', incident_status:'confirmed',
    impact_status:'affected', recovery_status:'disrupted', incident_owner:'operations',
    affected_work:'review of '+work, update_status:'approved', business_model:'saas',
    customer_segment, retention_playbook_industry:industry, retention_playbook_business_model:'saas_subscription',
    churn_percent:2, churn_period:'monthly', churn_reasons:'service delays', churn_reason_status:'reported',
    available_data_signals:'incident logs', renewal_owner:'account_owner', renewal_status:'open',
    as_of:'2028-02-28', renewal_date:'2028-03-01', renewal_amount:7800, currency};
}

test('MCP discovery returns the read only workflow on request',()=>inventory([name]));
test('empty call withholds all dependent results and keeps both reading notes',async()=>{
  const r=await call({});
  assertPauses(r,order);
  const [first,second]=results(r);
  assert.equal(first.proposed_lead,missing);
  assert.equal(first.communication,'Held');
  assert.ok(Object.values(second).every(v=>v===missing));
  assert.doesNotMatch(r.content[0].text,/\d|USD|EUR|monthly|scaleup/);
  assert.ok(r.structuredContent.steps.every(s=>s.needs.length));
});

for (const row of sectors){
  test(row[0]+' confirmed impact with the actual churn period and renewal amount',async()=>{
    const r=await call(healthy(row));
    assertPauses(r,order);
    const [first,second]=results(r);
    assert.equal(first.proposed_lead,'CEO or founder');
    assert.equal(first.communication,'Ready for internal review');
    assert.equal(second.incident_to_check,'review of '+row[2]);
    assert.equal(second.customer_segment,row[1]);
    assert.equal(second.current_churn_rate,'2% monthly');
    assert.equal(second.renewal_amount,row[3]+' 7800');
    // The interval includes 29 February in a leap year.
    assert.equal(second.days_to_renewal,2);
    assert.match(second.next_action,/workaround/);
    assert.match(second.investigation,/validate/);
  });
  test(row[0]+' uncertainty withholds affected fields only',async()=>{
    const r=await call({...healthy(row),company:'T.B.D.',affected_work:'Example only, data loss',
      churn_period:'conflicting', renewal_owner:'unknown',churn_reasons:'not sure'});
    const [first,second]=results(r);
    assert.equal(first.proposed_lead,missing);
    assert.equal(first.affected_work,missing);
    assert.equal(first.communication,'Held');
    assert.equal(second.renewal_owner,missing);
    assert.equal(second.current_churn_rate,missing);
    assert.equal(second.investigation,missing);
    assert.equal(second.reported_reason,missing);
    assert.equal(second.next_action,missing);
    assert.equal(second.renewal_amount,row[3]+' 7800');
    assert.doesNotMatch(r.content[0].text,/data loss|T\.B\.D|not sure/i);
  });
}

test('typed rate and a reported rate must agree on value and period independently',()=>{
  const run=overrides=>results(reviewRenewal({...healthy(sectors[1]),...overrides}))[1];
  assert.equal(run({current_churn_rate:'2% monthly'}).current_churn_rate,'2% monthly');
  assert.equal(run({current_churn_rate:'2% annual'}).churn_period,missing);
  assert.equal(run({current_churn_rate:'2% annual'}).churn_percent,2);
  assert.equal(run({current_churn_rate:'4% monthly'}).churn_percent,missing);
  assert.equal(run({current_churn_rate:'4% monthly'}).churn_period,'monthly');
  assert.equal(run({churn_percent:undefined,churn_period:undefined,current_churn_rate:'7% quarterly'}).current_churn_rate,'7% quarterly');
  for(const current_churn_rate of ['2%','around 2%','example 2% monthly','2% monthly or annual','no churn']){
    assert.equal(run({current_churn_rate}).current_churn_rate,missing);
  }
  for(const churn_percent of [-1,101,'5',null,NaN,Infinity]) assert.equal(run({churn_percent}).current_churn_rate,missing);
  assert.equal(run({churn_percent:0}).current_churn_rate,'0% monthly');
  assert.equal(run({churn_percent:100,churn_period:'annual'}).current_churn_rate,'100% annual');
});

test('confirmed recovery changes the action. Missing reasons use discovery without assigning blame',()=>{
  const [,r]=results(reviewRenewal({...healthy(sectors[2]),recovery_status:'restored',churn_reason_status:'suspected',
    renewal_amount:0,renewal_date:'2028-02-28'}));
  assert.equal(r.reported_reason,missing);
  assert.match(r.investigation,/reconstruct/);
  assert.equal(r.days_to_renewal,0);
  assert.equal(r.renewal_amount,'GBP 0');
  assert.match(r.next_action,/verify recovery/);
});

for(const [key,value] of Object.entries({incident_status:'ruled_out',impact_status:'unaffected',recovery_status:'unknown',
  update_status:'held',incident_owner:'conflicting',incident_type:undefined,company_size:undefined,company:'<script>bad</script>',
  customer_base:'unknown',data_sensitivity:'unknown',industry:'unknown'})){
  test(key+' cannot authorise customer communication',()=>{
    const r=reviewRenewal({...healthy(sectors[4]),[key]:value});
    const [first,second]=results(r);
    assert.equal(first.communication,'Held');
    assert.notEqual(second.investigation,missing);
    assert.equal(second.next_action,missing);
    assert.doesNotMatch(r.content[0].text,/<script>/);
  });
}
for(const [key,value] of Object.entries({customer_segment:'everyone',renewal_status:'cancelled',renewal_owner:'unknown',
  renewal_date:'2027-02-29',as_of:'2028-03-02',churn_period:undefined,retention_playbook_business_model:'conflicting'})){
  test(key+' pauses renewal work without losing the incident plan',()=>{
    const r=reviewRenewal({...healthy(sectors[8]),[key]:value});
    const [first,second]=results(r);
    assert.equal(first.communication,'Ready for internal review');
    assert.equal(second.next_action,missing);
    if(key==='renewal_date'||key==='as_of')assert.equal(second.days_to_renewal,missing);
  });
}
test('no default currency, amount or team. An unresolved incident cannot establish a cause',()=>{
  for(const patch of [{currency:'unknown'},{currency:undefined},{renewal_amount:undefined},{renewal_amount:-1}]){
    const [first,second]=results(reviewRenewal({...healthy(sectors[1]),...patch,company_size:undefined,
      incident_status:'suspected',churn_reasons:undefined}));
    assert.equal(first.proposed_lead,missing);
    assert.equal(second.renewal_amount,missing);
    assert.equal(second.incident_to_check,missing);
    assert.equal(second.reported_reason,missing);
  }
});


test('example and disputed numeric fields hold only the marked values',()=>{
  const [first,second]=results(reviewRenewal({...healthy(sectors[1]),
    field_status:{renewal_amount:'example',churn_percent:'conflicting',renewal_date:'observed'}}));
  assert.notEqual(first.response_to_check,missing);
  assert.equal(second.renewal_amount,missing);
  assert.equal(second.churn_percent,missing);
  assert.equal(second.churn_period,'monthly');
  assert.equal(second.days_to_renewal,2);
});
test('response steps follow the selected incident with no invented time or exposure',()=>{
  for(const incident_type of ['service_outage','data_breach','security_vulnerability','regulatory_action','payment_failure','sla_breach']){
    const [first]=results(reviewRenewal({...healthy(sectors[2]),incident_type}));
    assert.notEqual(first.response_to_check,missing,incident_type);
    assert.doesNotMatch(first.response_to_check,/\d|minutes|hours|tomorrow|"/);
  }
});


test('compiled MCP client can discover and call the workflows without a network',async()=>{
  const {Client}=await import('@modelcontextprotocol/sdk/client/index.js');
  const {InMemoryTransport}=await import('@modelcontextprotocol/sdk/inMemory.js');
  const {createServer}=await import('../dist/server.js');
  const server=createServer();
  const client=new Client({name:'workflow-review',version:'1'});
  const [left,right]=InMemoryTransport.createLinkedPair();
  try {
    await Promise.all([server.connect(left),client.connect(right)]);
    const first=await client.listTools();
    const extension=client.getServerCapabilities().experimental['gtmhelix.com/workflows'];
    const added=await client.listTools(extension.listTools);
    const last={tools:added.tools.slice(first.tools.length)};
    assert.deepEqual(extension.tools,last.tools.map(t=>t.name));
    assert.deepEqual(last.tools.map(t=>t.name),[name]);
    for(const tool of last.tools){
      const empty=await client.callTool({name:tool.name,arguments:{}});
      assert.ok(empty.structuredContent.steps.every(step=>step.needs.length));
      assert.deepEqual(empty,await rpc('tools/call',{name:tool.name,arguments:{}}));
    }
  } finally {
    await client.close();
    await server.close();
  }
});
