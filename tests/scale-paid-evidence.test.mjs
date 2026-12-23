import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateScalePaidSite, ROLE_TEXT } from '../dist/scale-paid-site.js';
import { generateScalePaidCheck } from '../dist/scale-paid-check.js';
import { createServer } from '../dist/server.js';
import handler, { MAX_BYTES } from '../netlify/functions/scale-paid-site.mjs';
const sample=JSON.parse(readFileSync(new URL('./fixtures/scale-paid-site/sample.json',import.meta.url)));
const run=(measure,changes={})=>calculateScalePaidSite({measure,input:{...structuredClone(sample),paid_cac_verified:false,average_arr:36000,...changes}});
const request=(body,method='POST',type='application/json')=>new Request('https://review.invalid/api/scale-paid-check',{method,headers:{'Content-Type':type},...(method==='GET'?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});

test('Evidence form: payback hand calculations: sample, same direction, opposite side of the chosen line',()=>{
  for(const [cac,arr,margin,before,after,pass] of [[35000,36000,.7,35/3,50/3,false],[6000,24000,.75,3,4,true],[48000,24000,.5,24,48,false]]){
    const r=run('payback',{paid_cac:cac,average_arr:arr,gross_margin:margin,payback_line_months:12,customers:undefined});
    assert.ok(Math.abs(r.payback.before_margin_months-before)<1e-10);assert.ok(Math.abs(r.payback.after_margin_months-after)<1e-10);assert.equal(r.line_pass,pass);assert.notEqual(r.verdict,'SCALE');
  }
  const beforeOnly=run('payback',{gross_margin:undefined});
  assert.equal(beforeOnly.payback.before_margin_months.toFixed(1),'11.7');
  assert.equal(beforeOnly.line_pass,null);
  assert.equal(beforeOnly.verdict,'NO_VERDICT');
  assert.equal(run('payback',{paid_cac:6000,average_arr:24000,gross_margin:.75,payback_line_months:12}).verdict,'NO_VERDICT');
});
test('Evidence form: route preserves connector evidence and applies distinct Site decision rules',async()=>{
  const input={...sample,paid_cac_verified:false,stop_line:.8,payback_line_months:12};
  const direct=generateScalePaidCheck(input).structuredContent;
  const connector=await createServer()._requestHandlers.get('tools/call')({method:'tools/call',params:{name:'scale_paid_check',arguments:input}});
  const response=await handler(request({measure:'stay',input:{...input,average_arr:36000}}));assert.equal(response.status,200);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  const {result:r}=await response.json();
  for(const key of ['echo','rejected_rows','pending_customers','paused_customers','cohorts','stop_rule','window']){
    assert.deepEqual(r[key],direct[key],key);assert.deepEqual(r[key],connector.structuredContent[key],key);
  }
  // 39 of 50 kept falls below the 80% minimum. A failed keep test
  // holds every Site group and removes both spending targets everywhere.
  assert.equal(direct.window.kept,39);
  assert.equal(direct.window.base,50);
  assert.equal(direct.stop_rule.base_verdict,'HOLD');
  assert.deepEqual(connector.structuredContent.groups,direct.groups);
  assert.deepEqual(connector.structuredContent.money,direct.money);
  assert.deepEqual(r.groups,direct.groups.map(group=>({
    ...group,verdict:'HOLD',verdict_note:'The customer keep check fails.',
  })));
  const held=money=>({...money,go_count:null,stop_count:null});
  const byGroup=Object.fromEntries(Object.entries(direct.money.by_group).map(([name,money])=>[name,held(money)]));
  assert.deepEqual(r.money,{...direct.money,whole_base:held(direct.money.whole_base),by_group:byGroup});
  assert.deepEqual(r.group_money,direct.groups.map(group=>byGroup[group.name]));
  assert.equal(JSON.stringify(r),JSON.stringify(run('stay',input)));
});
test('Evidence form: the same row checks reject bad rows and leave them out of expansion too',()=>{
  const input={customers:[...sample.customers,{id:'bad',signed:'2024-01-01',segment:'New group',monthly_fee:0,current_monthly_fee:9000}]};
  const r=run('value',{...input,required_ratio:2});assert.equal(r.echo.rows_rejected,1);assert.equal(r.echo.rows_used,56);assert.equal(r.value.find(g=>g.name==='New group'),undefined);
});
test('Evidence form: two hand worked rows: current recurring fees, one time fees, and a fee reduction',()=>{
  const r=run('value',{as_of:'2025-04-15',customers:[{id:'A1',signed:'2024-01-15',segment:'Group A',monthly_fee:100,current_monthly_fee:150,one_time_fee:200},{id:'A2',signed:'2024-04-15',segment:'Group B',monthly_fee:200,current_monthly_fee:180,one_time_fee:100}],paid_cac:500,gross_margin:.5,required_ratio:2});
  const a=r.value.find(v=>v.name==='Group A'),b=r.value.find(v=>v.name==='Group B');
  assert.equal(a.starting_capped_value,750);assert.equal(a.expansion_value,375);assert.equal(a.one_time_fee_margin,100);assert.equal(a.total_value,1225);assert.equal(a.ratio,2.45);
  assert.equal(b.starting_capped_value,1500);assert.equal(b.expansion_value,-150);assert.equal(b.one_time_fee_margin,50);assert.equal(b.total_value,1400);assert.equal(b.ratio,2.8);
  assert.equal(r.value[0].total_value,1312.5);assert.equal(r.value[0].verdict,'NO_VERDICT');
});
test('Evidence form: value ratio has no default, accepts own ratio, and refuses zero or negative optional amounts',()=>{
  for(const required_ratio of [undefined,0,-2,NaN])assert.throws(()=>run('value',{required_ratio}));
  assert.equal(run('value',{required_ratio:1.2}).value[0].required_ratio,1.2);
  for(const row of [{one_time_fee:-1},{current_monthly_fee:0},{current_monthly_fee:-1}])assert.throws(()=>run('value',{required_ratio:2,customers:[{...sample.customers[0],...row}]}));
});
test('Evidence form: payback checkpoint uses whole billing months and excludes unreached customers',()=>{
  const r=run('stay',{paid_cac:35000,average_arr:36000,gross_margin:undefined});
  assert.equal(r.payback_checkpoints[0].months,12);assert.equal(r.payback_checkpoints[0].reached,56);
  const s=run('stay',{paid_cac:75000,average_arr:36000,gross_margin:undefined});assert.equal(s.payback_checkpoints[0].months,25);assert.equal(s.payback_checkpoints[0].reached,0);assert.equal(s.payback_checkpoints[0].share,null);
});
test('Evidence form: missing money never yields Scale and missing lines stay explicit',()=>{
  const r=run('stay',{gross_margin:undefined,paid_cac:undefined,average_arr:undefined});assert.equal(r.money.enabled,false);assert.ok(r.groups.every(g=>g.verdict!=='SCALE'));
  assert.equal(r.notes.length,2);
  assert.match(r.notes[0],/^MISSING: payback line/);
  assert.match(r.notes[1],/^MISSING: keep line/);
  assert.equal(run('stay',{stop_line:.75,payback_line_months:18}).notes.length,0);
});
test('Evidence form: exactly four fixed role lines for every verdict; no model or user prose in role text',()=>{
  for(const roles of Object.values(ROLE_TEXT)){
    assert.deepEqual(Object.keys(roles),['founder','cmo','performance','finance']);
    for(const text of Object.values(roles))assert.doesNotMatch(text,/[\u2013\u2014!]|\bCRO\b|demand generation|customer success|_/i);
  }
});
test('Evidence form: HTTP boundary handles exact JSON, equivalent content type and opposite malformed input',async()=>{
  assert.equal((await handler(request({measure:'payback',input:{paid_cac:1000,average_arr:12000}}))).status,200);
  assert.equal((await handler(request({measure:'payback',input:{paid_cac:1000,average_arr:12000}},'POST','application/json; charset=utf-8'))).status,200);
  for(const body of ['{',null,[],{measure:'other'}, {measure:'stay',input:{...sample,as_of:'2025-02-30'}}])assert.equal((await handler(request(body))).status,422);
  assert.equal((await handler(request({},'GET'))).status,405);assert.equal((await handler(request({},'POST','text/plain'))).status,415);
  assert.equal((await handler(request(' '.repeat(MAX_BYTES+1)))).status,413);
});

const cohortRows=(segment,fee,channel='Paid')=>Array.from({length:24},(_,i)=>({
  id:`${segment}${i+1}`,signed:i<12?'2025-01-10':'2025-04-10',segment,monthly_fee:fee,acquisition_channel:channel,
}));
const paidExample={as_of:'2026-10-01',billing_term:'annual',customers:cohortRows('Paid cohort',1000),
  paid_cac:4000,gross_margin:.5,payback_line_months:12,stop_line:.8,paid_cac_verified:true,gross_margin_verified:true,
  test_cap:1000,win_rate_floor:.25,win_rate_target:.5,worksheet_count:1};

test('Evidence form: omitted decision lines preserve measured results without substituting examples', () => {
  // With 24 retained of 24 and 4000 / (1000 × .5) = 8 months, both metrics
  // are known. Each blank line prevents its corresponding comparison.
  for (const [stop_line, payback_line_months] of [[undefined, 12], [.8, undefined], [undefined, undefined]]) {
    const r = run('stay', { ...paidExample, stop_line, payback_line_months });
    assert.equal(r.keep_line, stop_line ?? null);
    assert.equal(r.payback.line_months, payback_line_months ?? null);
    assert.equal(r.groups[0].kept, 24);
    assert.equal(r.group_money[0].payback_months, 8);
    assert.equal(r.groups[0].line_pass, stop_line === undefined ? null : true);
    assert.equal(r.group_money[0].required_paid_cac, payback_line_months === undefined ? null : 6000);
    assert.equal(r.verdict, 'NO_VERDICT');
    assert.ok(r.groups.every(group => group.verdict === 'NO_VERDICT'));
    assert.ok(r.notes.every(note => note.startsWith('MISSING:')));
    assert.equal(r.notes.length, Number(stop_line === undefined) + Number(payback_line_months === undefined));
  }
  // 12000 annual revenue yields 1000 monthly. At half margin a 4000 cost
  // takes 8 months to recover, but a blank payback line gives no comparison.
  const quick = run('payback', { paid_cac: 4000, average_arr: 12000, gross_margin: .5, payback_line_months: undefined });
  assert.equal(quick.payback.after_margin_months, 8);
  assert.equal(quick.payback.line_months, null);
  assert.equal(quick.line_pass, null);
  assert.match(quick.notes[0], /^MISSING: payback line/);
});

test('Evidence form: HTTP rejects multiple worksheets and directs raw workbooks to the upload form',async()=>{
  for(const worksheet_count of [2,0,'1',null]){
    const response=await handler(request({measure:'stay',input:{...sample,...paidExample,worksheet_count}}));
    assert.equal(response.status,422);
    assert.match((await response.json()).error,/one worksheet/);
  }
  const upload=await handler(request('workbook','POST','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));
  assert.equal(upload.status,415);
  assert.match((await upload.json()).error,/upload form.*one worksheet/);
  const valid=await handler(request({measure:'stay',input:{...sample,...paidExample}}));
  assert.equal(valid.status,200);
  assert.equal((await valid.json()).result.groups[0].verdict,'SCALE');
});

test('Evidence form: Scale requires separately verified CAC and margin and a complete paid channel column',()=>{
  assert.equal(run('stay',paidExample).groups[0].verdict,'SCALE');
  for(const flags of [{paid_cac_verified:undefined},{gross_margin_verified:false},{paid_cac_verified:'true'}]){
    assert.equal(run('stay',{...paidExample,...flags}).groups[0].verdict,'NO_VERDICT');
  }
  for(const row of [{acquisition_channel:undefined},{acquisition_channel:' '},{acquisition_channel:'Partner'}]){
    const r=run('stay',{...paidExample,customers:paidExample.customers.map((customer,index)=>index===0?{...customer,...row}:customer)});
    assert.equal(r.groups[0].verdict,'NO_VERDICT');
    assert.equal(r.group_money[0].go_count,null);
  }
  const dropped=run('stay',{...paidExample,customers:paidExample.customers.map(({acquisition_channel,...row})=>row)});
  assert.equal(dropped.channel.missing_rows,24);
  assert.equal(dropped.groups[0].verdict,'NO_VERDICT');
  const mixed=run('stay',{...paidExample,customers:[...paidExample.customers,...cohortRows('Partners',1000,'Partner')]});
  assert.equal(mixed.verdict,'NO_VERDICT');
  assert.ok(mixed.groups.every(g=>g.verdict==='NO_VERDICT'));
});

test('Evidence form: rejected rows with paid labels block spend through the Site route', async t => {
  const customers = paidExample.customers.map(row => ({ ...row, one_time_fee: 0 }));
  const additionalRow = { ...customers[0], id: 'additional' };
  const cases = [
    // 24 retained of 24 accepted and 4000 / (1000 × .5) = 8 months both pass.
    // The zero fee rejects row 25, so the paid list is incomplete.
    { name: 'zero starting fee', measure: 'stay', row: { ...additionalRow, monthly_fee: 0 }, changes: {}, completeVerdict: 'SCALE' },
    // February has no day 30. The 24 accepted rows give 20 months × 500 = 10000
    // at starting fees and no churn. 10000 / 4000 = 2.5 clears a ratio of 2.
    // Paid search is a paid channel. The rejected date still blocks spending.
    { name: 'paid search row with impossible date', measure: 'value', row: { ...additionalRow, signed: '2025-02-30', acquisition_channel: 'Paid search' }, changes: { required_ratio: 2 }, completeVerdict: 'SCALE' },
    // Repeating the first ID adds no accepted customer. 24 / 24 clears 98%,
    // but one loss gives 23 / 24 ≈ 95.8%. Even a capped test needs the complete list.
    { name: 'duplicate paid ID and one loss of headroom', measure: 'stay', row: customers[0], changes: { stop_line: .98 }, completeVerdict: 'CAPPED_TEST' },
  ];
  for (const { name, measure, row, changes, completeVerdict } of cases) {
    await t.test(name, async () => {
      const input = { ...sample, ...paidExample, ...changes, customers };
      const complete = calculateScalePaidSite({ measure, input });
      assert.equal(complete.groups[0].verdict, completeVerdict);
      const response = await handler(request({ measure, input: { ...input, customers: [...customers, row] } }));
      assert.equal(response.status, 200);
      const { result } = await response.json();
      assert.equal(result.echo.rows_used, 24);
      assert.deepEqual(result.rejected_rows.map(rejected => rejected.index), [24]);
      assert.equal(result.verdict, 'NO_VERDICT');
      assert.match(result.verdict_note, /Correct the rejected rows/);
      assert.ok(result.groups.every(group => group.verdict === 'NO_VERDICT'));
      assert.ok(result.group_money.every(money => money.go_count === null && money.stop_count === null));
      assert.deepEqual(Object.keys(result.roles), ['NO_VERDICT']);
      if (measure === 'value') assert.ok(result.value.every(value => value.verdict === 'NO_VERDICT'));
    });
  }
});

test('Evidence form: unknown or failing payback and failing current retention suppress spending steps',()=>{
  for(const [changes,verdict] of [[{gross_margin:undefined},'NO_VERDICT'],[{paid_cac:8000},'HOLD']]){
    const r=run('stay',{...paidExample,...changes});
    assert.equal(r.verdict,verdict);
    assert.equal(r.groups[0].verdict,verdict);
    for(const money of [r.money.whole_base,r.group_money[0]]) assert.equal(money?.go_count??null,null);
    assert.doesNotMatch(JSON.stringify(r.roles),/approve|budget|capped test/i);
  }
  const stopped=paidExample.customers.map((row,i)=>({...row,stopped:i<12?'2026-02-20':'2026-05-20'}));
  const r=run('stay',{...paidExample,customers:stopped});
  assert.equal(r.stop_rule.base_verdict,'PASS');
  assert.equal(r.window.kept,0);
  assert.equal(r.verdict,'HOLD');
  assert.equal(r.groups[0].verdict,'HOLD');
});

test('Evidence form: positive or negative expansion cannot reverse the starting value decision',()=>{
  const input={...paidExample,required_ratio:3,paid_cac:4000,
    customers:cohortRows('Services',1000).map(row=>({...row,one_time_fee:1000,current_monthly_fee:2000}))};
  const projection=run('value',input).value[1];
  assert.ok(projection.ratio>3);
  assert.ok(projection.decision_ratio<3);
  assert.equal(projection.verdict,'HOLD');
  const passing=run('value',{...input,required_ratio:2,customers:input.customers.map(row=>({...row,current_monthly_fee:100}))}).value[1];
  assert.ok(passing.ratio<2);
  assert.ok(passing.decision_ratio>2);
  assert.equal(passing.verdict,'SCALE');
});

test('Evidence form: only recorded fees support value and spending guidance through the Site route', async t => {
  const customers = cohortRows('Paid cohort', 800).slice(0, 18);
  const input = { ...sample, ...paidExample, as_of: '2027-07-10', paid_cac: 3000,
    payback_line_months: 9, required_ratio: 3 };
  const cases = [
    {
      name: 'all fees omitted',
      // 18 of 18 stay. Starting margin is 800 × .5 = 400 per month, so 30 months
      // gives 12000 and CAC recovers in 7.5 months. Neither fee amount is known.
      customers,
      feeMargin: null, decisionValue: null, decisionRatio: null,
      expansionValue: null, totalValue: null, scenarioRatio: null, verdict: 'NO_VERDICT',
    },
    {
      name: 'nine recorded fees and nine missing fees',
      // Nine recorded fees contribute 9 × 2000 × .5 = 9000. The other nine
      // fees are unknown, so dividing by 18 would wrongly imply a 500 margin.
      // Current fees are all 1000. The 30 × (1000 − 800) × .5 expansion
      // is 3000, but the scenario total still needs the missing one time fees.
      customers: customers.map((row, index) => ({
        ...row, one_time_fee: index < 9 ? 2000 : null, current_monthly_fee: 1000,
      })),
      feeMargin: null, decisionValue: null, decisionRatio: null,
      expansionValue: 3000, totalValue: null, scenarioRatio: null, verdict: 'NO_VERDICT',
    },
    {
      name: 'explicit zero fees with one missing current fee',
      // All 18 report zero one time fees, so 12000 / 3000 = 4 qualifies.
      // One absent current fee prevents a full current scenario.
      customers: customers.map((row, index) => ({ ...row, one_time_fee: 0, current_monthly_fee: index ? 1000 : undefined })),
      feeMargin: 0, decisionValue: 12000, decisionRatio: 4,
      expansionValue: null, totalValue: null, scenarioRatio: null, verdict: 'SCALE',
    },
    {
      name: 'complete decision window with a newer customer missing both fees',
      // The newer row signed after the 12 month window opened. Across the 18
      // eligible rows, 9 × 2000 / 18 × .5 = 500 in fee margin. The decision
      // is 12500 and the scenario is 30 × 1000 × .5 + 500 = 15500.
      customers: [
        ...customers.map((row, index) => ({ ...row, one_time_fee: index < 9 ? 2000 : 0, current_monthly_fee: 1000 })),
        { ...customers[0], id: 'new customer', signed: '2027-07-01' },
      ],
      feeMargin: 500, decisionValue: 12500, decisionRatio: 12500 / 3000,
      expansionValue: 3000, totalValue: 15500, scenarioRatio: 15500 / 3000, verdict: 'SCALE',
    },
  ];
  for (const example of cases) {
    await t.test(example.name, async () => {
      const response = await handler(request({ measure: 'value', input: { ...input, customers: example.customers } }));
      assert.equal(response.status, 200);
      const { result } = await response.json();
      assert.equal(result.group_money[0].payback_months, 7.5);
      for (const value of result.value) {
        assert.equal(value.base, 18);
        assert.equal(value.starting_capped_value, 12000);
        assert.equal(value.one_time_fee_margin, example.feeMargin);
        assert.equal(value.decision_value, example.decisionValue);
        assert.equal(value.decision_ratio, example.decisionRatio);
        assert.equal(value.expansion_value, example.expansionValue);
        assert.equal(value.total_value, example.totalValue);
        assert.equal(value.ratio, example.scenarioRatio);
      }
      assert.equal(result.groups[0].verdict, example.verdict);
      assert.equal(result.verdict, example.verdict === 'SCALE' ? 'CAPPED_TEST' : 'NO_VERDICT');
      if (example.verdict === 'NO_VERDICT') {
        assert.match(result.verdict_note, /^MISSING: value/);
        assert.ok(result.group_money.every(money => money.go_count === null && money.stop_count === null));
        assert.deepEqual(Object.keys(result.roles), ['NO_VERDICT']);
      }
      assert.equal(result.notes.some(note => note.startsWith('MISSING: one time fees')), example.feeMargin === null);
      assert.equal(result.notes.some(note => note.startsWith('MISSING: current monthly fees')), example.expansionValue === null);
    });
  }
});

test('Evidence form: each group uses its own after margin checkpoint, including a segment with the name of an activity tag',()=>{
  const customers=[...cohortRows('steady',1000).map(row=>({...row,monthly_starts:[1,10]})),
    ...cohortRows('Larger',2000).map(row=>({...row,monthly_starts:[10,10]})),
    {id:'new',signed:'2026-09-10',segment:'Larger',monthly_fee:2000,monthly_starts:[10,10],acquisition_channel:'Paid'}];
  const r=run('stay',{...paidExample,customers,average_arr:4800});
  const find=(name,kind)=>r.payback_checkpoints.find(row=>row.name===name&&row.kind===kind);
  assert.equal(r.payback.after_margin_months,20);
  assert.equal(find('steady','segment').months,8);
  assert.equal(find('steady','tag').months,4);
  assert.equal(find('steady','tag').reached,24);
  assert.equal(find('steady','tag').censored,1);
  assert.equal(find('steady','tag').kept,24);
  const unknown=run('stay',{...paidExample,average_arr:4800,gross_margin:undefined});
  assert.equal(unknown.payback_checkpoints[1].months,null);
});

// The nine seller verticals used by the existing owner suite. Text is evidence,
// not a source of guessed customer counts, margin or payback.
const verticals=[
 ['logistics tech',['Shipment alerts for dispatch teams','Delivery exception alerts for dispatchers','We do not provide shipment alerts'],['Dispatchers leave because delivery alerts arrive late','Customers leave when shipment notices arrive too late','Customers stay because delivery alerts arrive on time']],
 ['fintech',['Recurring payment collection for lenders','Loan repayment collection for lenders','We do not collect loan payments'],['Borrowers leave because repayments are posted late','Customers leave when payment posting is delayed','Customers stay because repayments post on time']],
 ['SaaS',['Subscription reporting for finance teams','Recurring revenue reports for finance teams','We do not provide subscription reports'],['Finance teams leave because reports miss refunds','Customers leave when refund figures are missing','Customers stay because reports include refunds']],
 ['vertical SaaS',['Appointment scheduling for clinics','Clinic appointment booking for reception teams','We do not schedule clinic appointments'],['Clinics leave because reminders fail to reach patients','Customers leave when appointment notices are missed','Clinics stay because reminders reach patients']],
 ['AI native',['Document extraction agents for claims teams','Automated claim document extraction for reviewers','We do not extract claim documents'],['Reviewers leave because fields are extracted incorrectly','Customers leave when claim fields are read wrongly','Reviewers stay because extracted fields are accurate']],
 ['ITeS',['Managed payroll processing for employers','Payroll operations service for employers','We do not process payroll'],['Employers leave because payroll corrections take weeks','Customers leave when wage corrections are delayed','Employers stay because payroll corrections are prompt']],
 ['telecom',['Business connectivity for regional offices','Office connectivity service for business branches','We do not connect business offices'],['Offices leave because outages interrupt calls','Customers leave when network failures disrupt calls','Offices stay because calls are uninterrupted']],
 ['software',['Database monitoring for engineering teams','Database health monitoring for engineers','We do not monitor databases'],['Engineers leave because alerts miss slow queries','Customers leave when slow query notices are absent','Engineers stay because alerts catch slow queries']],
 ['cybersecurity',['Incident triage for security teams','Security incident review for analysts','We do not triage security incidents'],['Analysts leave because false alerts consume their shift','Customers leave when noisy alerts waste analyst time','Analysts stay because alerts are precise']],
];
for(const [vertical,products,reasons]of verticals)for(const field of ['product','churn_reasons'])test(`${vertical}: ${field} exact, same meaning and opposite sentences`,()=>{
  const inputs=field==='product'?products:reasons;
  const baseline=run('stay');
  for(const sentence of inputs){const r=run('stay',{[field]:sentence});for(const key of ['echo','groups','money','cohorts'])assert.deepEqual(r[key],baseline[key]);assert.equal(JSON.stringify(r),JSON.stringify(run('stay',{[field]:sentence})));}
});
