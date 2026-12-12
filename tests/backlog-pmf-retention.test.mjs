import assert from 'node:assert/strict';
import test from 'node:test';
import { text } from './run22-cg-w1-helpers.mjs';

const seller = {
  product: 'Invoice approval software for enterprise finance teams',
  target_market: 'enterprise_saas',
  business_model: 'saas',
};

const healthyMetrics = 'Monthly churn: 0.5%, NPS: 80, LTV: $300K, CAC: $30K, annual logo retention: 98%, activation: 90%';

for (const { retention, metrics, competingAction } of [
  { retention: '82%', metrics: healthyMetrics.replace('churn: 0.5%', 'churn: 7%'), competingAction: 'CHURN' },
  { retention: '88%', metrics: healthyMetrics.replace('NPS: 80', 'NPS: 20'), competingAction: 'NPS' },
]) {
  test(`weak retention at ${retention} leads the PMF priority actions`, async () => {
    const output = await text('pmf_scorecard', {
      ...seller,
      current_metrics: metrics.replace('retention: 98%', `retention: ${retention}`),
    });
    const actions = output.split('## Priority Actions\n\n')[1].split('\n\n---')[0];
    assert.match(actions, /^1\. RETENTION: Check the cohort and period,/);
    assert.match(actions, new RegExp(`^2\\. ${competingAction}:`, 'm'));
    assert.doesNotMatch(actions, /No priority action was triggered/);
  });
}

test('healthy retention and otherwise healthy figures use the existing fallback', async () => {
  const output = await text('pmf_scorecard', { ...seller, current_metrics: healthyMetrics });
  assert.match(output, /## Priority Actions\n\nNo priority action was triggered by the supplied figures\./);
});

test('gross retention takes priority even when expansion hides the loss', async () => {
  const current_metrics = healthyMetrics
    .replace('0.5%', '1.5%')
    .replace('annual logo retention: 98%', 'annual gross revenue retention: 82%, net revenue retention: 115%');
  const output = await text('pmf_scorecard', { ...seller, current_metrics });
  assert.match(output, /Gross Revenue Retention \| 82% .* CRITICAL/);
  assert.match(output, /Net revenue retention you gave: 115%\. It is shown, not scored/);
  assert.match(output, /## Priority Actions\n\n1\. RETENTION:/);
});

test('net revenue contraction takes priority above the usual healthy range', async () => {
  const current_metrics = healthyMetrics.replace('annual logo retention', 'annual net revenue retention');
  const output = await text('pmf_scorecard', { ...seller, current_metrics });
  assert.match(output, /Net Revenue Retention \| 98% .* BELOW 100%/);
  assert.match(output, /## Priority Actions\n\n1\. RETENTION:/);
});

test('healthy retention does not override a small customer count', async () => {
  const output = await text('pmf_scorecard', { ...seller, current_metrics: healthyMetrics + ', Customers: 12' });
  assert.match(output, /Customer count read: 12\./);
  assert.match(output, /\| \*\*Too early to call\*\* .* \| Too early to call \|/);
});
