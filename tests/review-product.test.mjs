import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid } from './helpers/numbers.mjs';

test('F2 changing the product leaves the retention title, sector and drafts alone', async () => {
  const drafts = [];
  for (const product of ['Fleet dispatch software', 'Subscription tools for operations teams']) {
    const { text, data } = await answer('scale_paid_check', { ...paid, product });
    const args = data.handoff.retention_playbook;
    assert.equal(args.billing_term, 'annual');
    assert.ok(!Object.hasOwn(args, 'product'));
    assert.ok(text.includes('# Retention playbook: Distribution'));
    assert.ok(text.includes('Your account team'));
    const start = text.indexOf('# Retention playbook:');
    const end = text.indexOf('# Customer Interview Kit', start);
    assert.ok(end > start);
    drafts.push(text.slice(start, end));
  }
  assert.equal(drafts[0], drafts[1]);
});
