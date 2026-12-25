import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, pmf } from './helpers/numbers.mjs';

test('QA10 shows all four bands and the actual monthly cap', async () => {
  // 1.9 exceeds 1.5, 42 meets 40, 2.7 is below 3, 90 meets 85, 71 meets 70.
  const current_metrics = 'Monthly churn 1.9%, GRR 90%, NPS 42 from 36 responses, activation 71%, LTV:CAC 2.7x';
  const {text} = await answer('pmf_scorecard', {...pmf, current_metrics});
  assert.match(text, /Monthly Churn .*7\/10 .*9 up to 1.5%, 7 up to 5%, 5 up to 8%, 3 above 8%/);
  assert.match(text, /NPS Score .*7\/10 .*9 from 60, 7 from 40, 5 from 25, 3 below 25.*30 responses/);
  assert.match(text, /LTV:CAC Ratio .*5\/10 .*9 from 4x, 7 from 3x, 5 from 2x, 3 below 2x/);
  assert.match(text, /Gross Revenue Retention .*7\/10 .*9 from 92%, 7 from 85%, 5 from 75%, 3 below 75%/);
  assert.match(text, /Activation Rate .*9\/10 .*9 from 70%, 7 from 50%, 5 from 30%, 3 below 30%/);
});
test('QA10 net retention skips the good band when the cap applies', async () => {
  for (const [value, score] of [[74,3],[75,5],[96,5],[100,9]]) {
    const {text} = await answer('pmf_scorecard', {...pmf, current_metrics:'NRR ' + value + '%'});
    assert.ok(text.includes('Net Revenue Retention | ' + value + '% | ' + score + '/10 | 9 from 100%, 5 from 75% to below 100%, 3 below 75%'));
    assert.doesNotMatch(text, /excellent mark of 92%/);
  }
});
