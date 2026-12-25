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
  assert.equal(result.content[0].text.split('\n')[0], 'Missing required input for PMF Scorecard: product. Provide it and call the tool again.');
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

// J20 shows net retention as a separate capped row and moves the cohort above the table.
test('Complete PMF inputs preserve live churn and show separate retention scores', () => {
  const common = 'Assessment date: 2026-11-16; 40 paying customers, monthly churn 1%, NPS 60, activation 75%, LTV USD 5000, CAC USD 1000, ';
  for (const gross of [true,false]) {
    const text = generatePMFScorecard({...args, current_metrics: common + (gross ? 'GRR 90%, ' : '') + 'NRR 96%'});
    const lines = text.split('\n').filter(line => /Churn \||Retention \||retention you gave|Customer count read|compounds/.test(line));
    assert.deepEqual(lines, [
      'Customer count read: 40. It is not scored.',
      '| Monthly Churn | 1% (about 11.4% a year) | 9/10 | Monthly example: 9 up to 1%, 7 up to 3%, 5 up to 5%, 3 above 5% | EXCELLENT |',
      '**Analysis:** 1% is exactly at the excellent mark of 1% (Example figure: replace with your own) A monthly churn of 1% compounds to about 11.4% of customers lost in a year (1 − (1 − 1 / 100)^12).',
      ...(gross ? ['| Gross Revenue Retention | 90% | 7/10 | 9 from 95%, 7 from 90%, 5 from 85%, 3 below 85% | GOOD |'] : []),
      '| Net Revenue Retention | 96% | 5/10 | 9 from 100%, 5 from 85% to below 100%, 3 below 85% | BELOW 100% |',
    ]);
  }
});

test('Absent PMF measures keep the live unscored display', () => {
  const text = generatePMFScorecard({...args, current_metrics:'NPS 60'});
  assert.match(text, /\| Churn \(period not supplied\) \| NOT PROVIDED \| Not scored \| Period needed before comparison \| Not given \|/);
});
