import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid } from './helpers/numbers.mjs';

test('F3 two losses among six customers show 33.3% in both the input echo and handoff', async () => {
  const customers = [...paid.customers, { ...paid.customers[0], id: 'R5' }];
  const { text, data } = await answer('scale_paid_check', { ...paid, customers });
  const args = data.handoff.retention_playbook;
  assert.equal(args.current_churn_rate, '33.3% annual customer churn');
  assert.match(text, /Current churn rate: "33\.3% annual customer churn"/);
  assert.doesNotMatch(text, /33\.333/);
  // The calculated loss share remains a third, independent of display precision.
  assert.equal(args.server_loss_share_pct, 100 * (2 / 6));
});
