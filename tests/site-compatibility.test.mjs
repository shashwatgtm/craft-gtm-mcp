import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import handler from '../netlify/functions/scale-paid-site.mjs';

const sample = JSON.parse(readFileSync(new URL('./fixtures/scale-paid-site/sample.json', import.meta.url)));
const post = (measure, input) => handler(new Request('https://offline.invalid/api/scale-paid-check', {
  method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({measure,input}),
}));
const live = { ...sample, average_arr:36000, required_ratio:2 };
const paid = {
  ...live, paid_cac:4000, gross_margin:.5, stop_line:.8, payback_line_months:12,
  paid_cac_verified:true, gross_margin_verified:true, as_of:'2026-10-01', billing_term:'annual',
  customers:Array.from({length:24}, (_,i) => ({
    id:'Paid'+i, signed:i<12?'2025-01-10':'2025-04-10', segment:'Paid cohort',
    monthly_fee:1000, acquisition_channel:'Paid', current_monthly_fee:1000,
  })),
};

// Response body digests from the live e8a691d3 handler, including role copy and field order.
const expected = {payback:'72c6d4f1d1f5bf2a7847f405e39cb85de97af59a348ceef9bb3a170b6b6ac903',stay:'79ce947ad963a0912c7caa0c0bbdf52db7e577a3337b64460128d9410cfd043e',value:'71e38543b17cbde29c1630ab8eee30148bf5f1d765b1a492b114bb2b4d2ea7dd'};
for (const [measure, hash] of Object.entries(expected)) {
  test('Old form preserves every response byte for ' + measure, async () => {
    const response = await post(measure, live);
    assert.equal(response.status, 200);
    assert.equal(createHash('sha256').update(await response.bytes()).digest('hex'), hash);
  });
}

test('Unverified CAC withholds spend guidance even when retention and payback pass', async () => {
  for (const flags of [{paid_cac_verified:false}, {paid_cac_verified:undefined}, {gross_margin_verified:undefined}]) {
    const {result} = await (await post('stay', {...paid, ...flags})).json();
    assert.equal(result.groups[0].verdict, 'NO_VERDICT');
    assert.equal(result.group_money[0].go_count, null);
    assert.deepEqual(Object.keys(result.roles), ['NO_VERDICT']);
  }
  const {result} = await (await post('stay', paid)).json();
  assert.equal(result.groups[0].verdict, 'SCALE');
});

test('Multiple worksheets are refused even without verification flags', async () => {
  const res = await post('stay', {...live, worksheet_count:2});
  assert.equal(res.status, 422);
  assert.match((await res.json()).error, /one worksheet/);
});

test('An absent one time fee is unknown and an explicit zero is measured', async () => {
  const {result: missing} = await (await post('value', paid)).json();
  assert.equal(missing.value[0].one_time_fee_margin, null);
  assert.equal(missing.value[0].decision_ratio, null);
  const {result: zero} = await (await post('value', {...paid, customers:paid.customers.map(row=>({...row, one_time_fee:0}))})).json();
  assert.equal(zero.value[0].one_time_fee_margin, 0);
  assert.ok(zero.value[0].decision_ratio > 0);
});
