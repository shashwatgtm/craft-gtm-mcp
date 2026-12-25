import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, list, interview, paid, segment } from './helpers/numbers.mjs';

const retention = { business_model: 'usage_based', customer_segment: 'Operations teams', current_churn_rate: '4% monthly' };

test('F4 usage takes the article a', async () => {
  const { text } = await answer('retention_playbook', retention);
  assert.match(text, /on a usage based model/);
});

for (const [name, args, amount] of [['scale_paid_check', paid, '1,300'], ['segment_and_seat_cut_check', segment, '6,000']]) {
  test('F5 ' + name + ' keeps mixed symbols, abbreviations and currency names', async () => {
    for (const currency of ['US$', 'Rs.', 'dollars', 'د.إ', 'New Zealand dollars']) {
      const { text, data } = await answer(name, { ...args, currency });
      assert.equal(data.currency, currency);
      assert.ok(text.includes(currency + ' ' + amount));
      assert.doesNotMatch(text, /currency not supplied/);
    }
  });
}

test('F6 a comma list stays one hypothesis and punctuation is not a claim', async () => {
  for (const key_hypotheses of ['route planning, ETA, vehicle tracking', 'Teams review delays; +; #; ...']) {
    const { text } = await answer('customer_interview_kit', { ...interview, key_hypotheses });
    assert.equal(text.match(/### Hypothesis \d+:/g)?.length, 1);
  }
});

test('F7 retention ignores punctuation between real reasons and preserves a quantity', async () => {
  const { text } = await answer('retention_playbook', { ...retention, churn_reasons: 'Late at 1,250 orders, -, +, #, slow refunds' });
  assert.equal(text.match(/### Reason \d+:/g)?.length, 2);
  assert.match(text, /Reason 1: .*1,250 orders/);
  assert.match(text, /Reason 2: .*slow refunds/);
});

test('F7 the paid check passes only substantive reasons to both nested tools', async () => {
  const { text, data } = await answer('scale_paid_check', { ...paid, churn_reasons: 'Late alerts, -, +, #, missed updates' });
  assert.equal(data.handoff.retention_playbook.churn_reasons, 'Late alerts\nmissed updates');
  assert.equal(text.match(/### Hypothesis \d+:/g)?.length, 2);
  assert.equal(text.match(/### Reason \d+:/g)?.length, 2);
});

test('F8 metric values describe the supported fields without implying a unit field', async () => {
  const tool = (await list()).find(t => t.name === 'scale_paid_check');
  const hint = tool.inputSchema.properties.metrics.items.properties.value.description;
  assert.doesNotMatch(hint, /stated unit/);
  assert.match(hint, /percentages/);
});

test('F9 the nested draft says churn only once in the annual loss sentence', async () => {
  const { text } = await answer('scale_paid_check', paid);
  assert.match(text, /You report 20% annual customer churn\./);
  assert.doesNotMatch(text, /churn of 20% annual customer churn/);
});
