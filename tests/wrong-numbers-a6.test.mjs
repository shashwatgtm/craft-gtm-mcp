import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid, segment, pmf, interview } from './helpers/numbers.mjs';

test('QA32 four of five kept meets 80 percent, one more loss fails', async () => {
  const {text} = await answer('scale_paid_check',paid);
  assert.match(text,/1 loss to fail/);
  assert.match(text,/1 month\./);
  assert.match(text,/1 customer lost/);
  assert.doesNotMatch(text,/\b1 (losses|months|customers|lost window accounts|churn and pause interviews)\b/);
});
test('QA32 one sale pays back in one month at 500 per month', async () => {
  const {text} = await answer('segment_and_seat_cut_check',segment);
  assert.match(text,/1 day\b/);
  assert.match(text,/1\.0 month\b/);
  assert.match(text,/1 customer at/);
});
test('QA29 interview times use words between limits', async () => {
  const {text} = await answer('customer_interview_kit', interview);
  for (const range of ['45 to 60 min','25 to 30 min','3 to 5 seconds']) assert.ok(text.includes(range));
});
test('QA29 individual costs are unscored, the ratio is four', async () => {
  const {text} = await answer('pmf_scorecard',{...pmf,current_metrics:'LTV EUR 2400, CAC EUR 600'});
  assert.doesNotMatch(text,/\| - \|/);
  assert.equal(text.split('| not scored | not scored | not scored |').length,3);
  assert.match(text,/4\.0x/);
});
