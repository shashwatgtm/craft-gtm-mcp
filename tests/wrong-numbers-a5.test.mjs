import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid } from './helpers/numbers.mjs';

test('QA33 paid retention receives billing separately from churn without a product override', async () => {
  for (const billing_term of ['annual','monthly']) {
    const {text,data} = await answer('scale_paid_check',{...paid,billing_term});
    const args = data.handoff.retention_playbook;
    assert.equal(args.billing_term,billing_term);
    assert.ok(!Object.hasOwn(args,'product'));
    assert.ok(text.includes('Billing cadence: ' + billing_term));
    assert.doesNotMatch(text,/Billing cadence: not supplied/);
    // One of five lost over the year, irrespective of invoice frequency.
    assert.equal(args.server_loss_share_pct,20);
    assert.equal(args.playbook_yearly_loss_pct,20);
  }
});
test('QA33 no completed window means missing churn, never zero', async () => {
  const {data} = await answer('scale_paid_check',{...paid,customers:[{...paid.customers[1],signed:'2026-09-01'}]});
  const args = data.handoff.retention_playbook;
  assert.match(args.current_churn_rate,/MISSING/);
  assert.equal(args.server_loss_share_pct,null);
  assert.equal(args.playbook_yearly_loss_pct,null);
});
