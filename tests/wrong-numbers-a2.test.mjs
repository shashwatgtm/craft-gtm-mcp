import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid, segment, list } from './helpers/numbers.mjs';

for (const [tool, args, amount] of [
  ['scale_paid_check', paid, '1,300'], // four paying at 325
  ['segment_and_seat_cut_check', segment, '6,000'],
]) test('QA23 ' + tool + ' keeps the entered unit or marks it missing', async () => {
  for (const currency of ['AED', 'CAD', undefined]) {
    const {text, data} = await answer(tool, {...args,currency});
    assert.ok(text.includes(currency ? currency + ' ' + amount : amount + ' (currency not supplied)'));
    assert.doesNotMatch(text, /\$|dollar/i);
    if (args === segment) {
      assert.equal(data.handoffs[0].motion_inputs.acv_usd, null);
      assert.equal(data.handoffs[0].sizing_inputs.average_contract_value, 6000);
    } else assert.equal(data.echo.mrr_on_as_of, 1300);
  }
  const schema = (await list()).find(t => t.name === tool).inputSchema;
  assert.equal(schema.properties.currency.type, 'string');
  assert.ok(!schema.required.includes('currency'));
  assert.doesNotMatch(JSON.stringify(schema), /in dollars/);
});

test('QA23 currency symbols are units even when they contain no letters', async () => {
  for (const currency of ['€', '$', '₹']) {
    const {text,data} = await answer('scale_paid_check',{...paid,currency});
    assert.equal(data.currency,currency);
    assert.ok(text.includes(currency + ' 1,300'));
    assert.doesNotMatch(text,/currency not supplied|Missing input: currency/);
  }
});

test('QA23 preserve small prices and round calculation noise only for display', async () => {
  // Half of two seats at 30 each moves 10 units. 30 / 10 = 3, at 70% margin the floor is 2.10.
  const {text,data} = await answer('segment_and_seat_cut_check', {
    product: paid.product, currency:'USD', gross_margin_percent:70,
    confirmed:{segment_split:true, seat_cut:true},
    segments:[{name:'Distribution',acv:60,pricing_unit:'seat',seats_per_account:2,
      seat_cut_percent:50,work_units_per_seat_per_year:10,usage_price_per_unit:0.000024}],
  });
  assert.equal(data.handoffs[0].motion_inputs.acv_usd,60);
  assert.match(text,/USD 2\.10 plus your run cost/);
  assert.match(text,/USD 0\.000024 a unit/);
});
