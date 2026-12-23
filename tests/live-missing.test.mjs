import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePMFScorecard } from '../dist/pmf-scorecard.js';
import { readPMFMetrics } from '../dist/pmf-metrics.js';
import { readerLabel } from '../dist/text-signals.js';
import { call } from './overnight-reader-helper.mjs';

const args = {product:'Invoice software', target_market:'enterprise_saas', time_in_market:'1_2_years'};
test('Blank product names the missing field', async () => {
  const result = await call('pmf_scorecard', {...args, product:'  ', current_metrics:'NPS 60'});
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /^MISSING: product$/m);
});

test('Contract value asks for the amount with its currency', async () => {
  assert.equal(readerLabel('average_contract_value'), 'annual contract value');
  const {missingInput} = await import('../dist/missing-input.js');
  assert.equal(missingInput('average_contract_value'), 'MISSING: annual contract value\nSupply the annual contract value and its currency.');
});

for (const code of ['INR','GBP','EUR','SGD','AED']) {
  test('Contract value keeps ' + code, () => {
    const reading = readPMFMetrics('Average contract value ' + code + ' 25000');
    assert.deepEqual(reading.issues, []);
    assert.equal(reading.values.acv, 25000);
    assert.equal(reading.currencies.acv, code);
  });
}

// Literal lines captured from the live e8a691d3 build.
test('Complete PMF inputs preserve live churn, customer and retention lines byte for byte', () => {
  const common = 'Assessment date: 2026-11-16; 40 paying customers, monthly churn 1%, NPS 60, activation 75%, LTV USD 5000, CAC USD 1000, ';
  for (const gross of [true,false]) {
    const text = generatePMFScorecard({...args, current_metrics: common + (gross ? 'GRR 90%, ' : '') + 'NRR 96%'});
    const lines = text.split('\n').filter(line => /Churn \||Retention \||retention you gave|Customer count read|compounds/.test(line));
    assert.deepEqual(lines, [
      '| Monthly Churn | 1% (about 11.4% a year) | 9/10 | Monthly example: healthy up to 3%, excellent up to 1% | EXCELLENT |',
      '**Analysis:** 1% is exactly at the excellent mark of 1% (Example figure: replace with your own) A monthly churn of 1% compounds to about 11.4% of customers lost in a year (1 − (1 − 1 / 100)^12).',
      ...(gross ? [
        '| Gross Revenue Retention | 90% | 7/10 | healthy from 90%, excellent from 95% | GOOD |',
        'Net revenue retention you gave: 96%. It is shown, not scored: gross retention is scored because it shows the loss before expansion. Net revenue retention under 100% means revenue from existing customers is shrinking.',
      ] : ['| Net Revenue Retention | 96% | 5/10 | healthy from 90%, excellent from 95% | BELOW 100% |']),
      'Customer count read: 40. It is 30 or more, so the 30-customer cut-off does not hold back the verdict. It is not scored.',
    ]);
  }
});

test('Absent PMF measures keep the live unscored display', () => {
  const text = generatePMFScorecard({...args, current_metrics:'NPS 60'});
  assert.match(text, /\| Churn \(period not supplied\) \| NOT PROVIDED \| Not scored \| Period needed before comparison \| Not given \|/);
});
