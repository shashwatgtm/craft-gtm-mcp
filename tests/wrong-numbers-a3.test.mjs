import test from 'node:test';
import assert from 'node:assert/strict';
import { list, answer, paid } from './helpers/numbers.mjs';

test('QA8 both partner hints leave commission terms for confirmation', async () => {
  const tool = (await list()).find(t => t.name === 'partner_architect');
  const {text} = await answer(tool.name, {company:'Our team',product:paid.product,
    partner_model:'referral',partner_goals:'Reach distributors',your_deal_size:'GBP 7200 a year'});
  assert.match(text, /await commercial confirmation/);
  for (const hint of [tool.description, tool.inputSchema.properties.your_deal_size.description]) {
    assert.match(hint, /commission terms are left for you to confirm/i);
    assert.doesNotMatch(hint, /example commission|fixed rates/i);
  }
});
