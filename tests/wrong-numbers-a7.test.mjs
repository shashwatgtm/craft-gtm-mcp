import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, paid, interview } from './helpers/numbers.mjs';

test('QA1 three causes remain separate and the quantity stays intact', async () => {
  const {text} = await answer('retention_playbook',{business_model:paid.business_model,customer_segment:'Retail teams',
    current_churn_rate:'2% monthly',churn_reasons:'Queue stalls at 1,250 orders, late updates, cheaper supplier'});
  assert.equal(text.match(/### Reason \d+:/g)?.length,3);
  assert.match(text,/Reason 1: .*1,250 orders/);
});
test('QA7 three short claims yield three questions in both guides', async () => {
  const claims = ['Teams check 6 reports','Managers approve 2 budgets','Clerks review 8 orders'];
  for (const sep of ['; ','\n']) {
    const {text} = await answer('customer_interview_kit',{...interview,key_hypotheses:claims.join(sep)});
    assert.equal(text.match(/### Hypothesis \d+:/g)?.length,3);
  }
  const {text} = await answer('scale_paid_check',{...paid,churn_reasons:'late updates, unreliable alerts, poor support'});
  assert.equal(text.match(/### Hypothesis \d+:/g)?.length,3);
});
test('QA12 a labelled goal and its quantity count as two result groups', async () => {
  // Four base points plus two for each of the two groups.
  const {text} = await answer('craft_gtm_analyzer',{document_type:'gtm_strategy',document_content:'Owner: Operations lead.\nGoals: 17 demos, 3 paid contracts.\nChannel: direct outreach.'});
  assert.match(text,/esult \(what success is\) \| 8\/10/);
  assert.doesNotMatch(text,/Not found: a KPI, metric or goal/);
});
