import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid, segment } from './helpers/numbers.mjs';

test('F1 four paying at 325.40 show 1,302 while retaining 1,301.60 for calculations', async () => {
  const customers = paid.customers.map(c => ({ ...c, monthly_fee: 325.4 }));
  for (const currency of ['AED', undefined]) {
    const { text, data } = await answer('scale_paid_check', { ...paid, customers, currency });
    assert.equal(data.echo.mrr_on_as_of, 1301.6);
    assert.ok(text.includes(currency ? 'AED 1,302 across' : '1,302 (currency not supplied) across'));
    assert.doesNotMatch(text, /1,301\.6/);
  }
});

test('F1 segment amount rounds 40,000 divided by 12 to 3,333', async () => {
  const segments = [{ ...segment.segments[0], acv: 40000 }];
  const { text } = await answer('segment_and_seat_cut_check', { ...segment, segments, currency: 'CAD' });
  assert.match(text, /CAD 3,333 of contract revenue a month/);
});

test('F1 unit prices keep eight significant figures and at least two decimals', async () => {
  const { text } = await answer('segment_and_seat_cut_check', {
    product: paid.product, currency: 'GBP', gross_margin_percent: 70,
    confirmed: { segment_split: true, seat_cut: true },
    segments: [{ name: 'Distribution', acv: 60, pricing_unit: 'seat', seats_per_account: 2,
      seat_cut_percent: 50, work_units_per_seat_per_year: 10, usage_price_per_unit: 0.123456789 }],
  });
  // One seat worth 30 across ten units at 70% margin gives a floor of 2.10.
  assert.match(text, /GBP 0\.12345679 a unit/);
  assert.match(text, /GBP 2\.10 plus your run cost/);
});

test('F1 the sizing handoff keeps its original precision when labelled', async () => {
  const segments = [{ ...segment.segments[0], acv: 6000.12345 }];
  const { text } = await answer('segment_and_seat_cut_check', { ...segment, segments, currency: 'CAD' });
  assert.match(text, /average contract value: CAD 6,000\.123;/);
});
