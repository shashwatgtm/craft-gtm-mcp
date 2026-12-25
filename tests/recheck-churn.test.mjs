import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid } from './helpers/numbers.mjs';

// Monthly percentage = 100 * (1 - (1 - lost / base) ** (1 / 12)).
// Severity uses strict monthly thresholds, even when the display rounds to one.
for (const [lost, base, annual, monthly, severity] of [
  [19, 62, '30.6', '3', 'MODERATE'], // 3.00343%
  [74, 161, '46', '5', 'MODERATE'],  // 4.99982%
  [43, 68, '63.2', '8', 'CRITICAL'], // 8.00040%
  [2, 3, '66.7', '8.7', 'CRITICAL'], // 8.74852%
]) {
  test(`R1 retention uses the measured loss of ${lost} in ${base} before rounding`, async () => {
    const customers = Array.from({ length: base }, (_, i) => ({
      ...paid.customers[1], id: 'C' + i, ...(i < lost ? { stopped: '2026-01-01' } : {}),
    }));
    for (const billing_term of ['annual', 'monthly']) {
      const { text, data } = await answer('scale_paid_check', { ...paid, customers, billing_term });
      const draft = data.handoff.retention_playbook;
      assert.equal(draft.current_churn_rate, annual + '% annual customer churn');
      assert.equal(draft.server_loss_share_pct, (lost / base) * 100);
      assert.equal(draft.playbook_yearly_loss_pct, (lost / base) * 100);
      assert.ok(text.includes(`You report ${annual}% annual customer churn.`));
      assert.equal(text.match(/That is about ([\d.]+)% a month, compounded/)?.[1], monthly);
      assert.equal(text.match(/It reads (\w+) against the example thresholds/)?.[1], severity);
    }
  });
}
