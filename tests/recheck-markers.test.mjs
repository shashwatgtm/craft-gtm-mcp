import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid, interview } from './helpers/numbers.mjs';
import { hasListContent } from '../dist/utils.js';

test('R2 bare and escaped numbered markers have no content, but amounts and numbered claims do', () => {
  for (const item of ['1.', '2)', '12\\.', '3\\)']) assert.equal(hasListContent(item), false, item);
  for (const item of ['1,250', '2.5%', '1. Setup took weeks', '2) Slow updates', '2025'])
    assert.equal(hasListContent(item), true, item);
});

const lists = [
  ['alpha,-,+,#,##,1.,1),beta', 'alpha', 'beta'],
  ['Late alerts; 1.; 2); Slow updates', 'Late alerts', 'Slow updates'],
  ['Late alerts,1.,2),1,250 unprocessed orders', 'Late alerts', '1,250 unprocessed orders'],
];

test('R2 standalone retention skips empty numbered items between real causes', async () => {
  for (const [churn_reasons, first, second] of lists) {
    const { text } = await answer('retention_playbook', {
      customer_segment: 'Operations teams', business_model: paid.business_model,
      current_churn_rate: '2% monthly', churn_reasons,
    });
    const headings = text.match(/^### Reason \d+:.*$/gm);
    assert.equal(headings?.length, 2);
    assert.ok(headings[0].includes(first));
    assert.ok(headings[1].includes(second));
  }
});

test('R2 paid checks keep the same two reasons and hypotheses through both handoffs', async () => {
  for (const [churn_reasons, first, second] of lists) {
    const { text, data } = await answer('scale_paid_check', { ...paid, churn_reasons });
    const { retention_playbook, customer_interview_kit } = data.handoff;
    assert.equal(retention_playbook.churn_reasons, first + '\n' + second);
    assert.deepEqual(customer_interview_kit.hypotheses_list,
      ['Customers leave because ' + first, 'Customers leave because ' + second]);
    assert.equal(text.match(/^### Reason \d+:/gm)?.length, 2);
    assert.equal(text.match(/^### Hypothesis \d+:/gm)?.length, 2);
  }
});

test('R2 interview lists skip numbered markers while keeping numbered statements', async () => {
  const { text } = await answer('customer_interview_kit', {
    ...interview, key_hypotheses: '1. Teams review reports; 2); 3.; 4) Teams approve orders',
  });
  assert.equal(text.match(/^### Hypothesis \d+:/gm)?.length, 2);
  assert.ok(text.includes('Teams review reports') && text.includes('Teams approve orders'));
});
