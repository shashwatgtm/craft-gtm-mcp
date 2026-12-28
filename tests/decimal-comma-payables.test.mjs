import test from 'node:test';
import assert from 'node:assert/strict';
import { answerText, call, fixture } from './helpers/field-evals.mjs';
import { readPMFMetrics } from '../dist/pmf-metrics.js';
import { readContext } from '../dist/context.js';

async function answer(tool, args) {
  const result = await call(tool, args);
  assert.ok(!result.isError, tool);
  return answerText(result);
}
const score = current_metrics => answer('pmf_scorecard', {
  product: 'Workflow software', target_market: 'enterprise_saas', current_metrics,
});
const retention = current_churn_rate => answer('retention_playbook', {
  customer_segment: 'distributors', business_model: 'saas_subscription', current_churn_rate,
});
const commas = 'MRR 84.000 €, monthly churn 2,1 %, NPS 38, activation 62 %, LTV:CAC 3,2';
const points = 'MRR 84.000 €, monthly churn 2.1 %, NPS 38, activation 62 %, LTV:CAC 3.2';

test('Decimal commas in churn and the lifetime value ratio keep the intended scores', async () => {
  const text = await score(commas);
  for (const row of ['MRR | EUR 84,000', 'Monthly Churn | 2.1% (about 22.5% a year) | 7/10',
    'NPS Score | 38 | 5/10', 'Activation Rate | 62% | 7/10', 'LTV:CAC Ratio | 3.2x | 7/10'])
    assert.ok(text.includes(row), row);
  assert.match(text, /## Fix retention first/);
  assert.equal(text.replaceAll('2,1', '2.1').replaceAll('3,2', '3.2'), await score(points));
});

test('Percentage first, compact euros and payback accept decimal commas', async () => {
  const text = await score('2,1 % monthly churn, 91,5 % annual retention, MRR 84,5k EUR, CAC payback 7,5 months');
  for (const row of ['Monthly Churn | 2.1%', 'Retention Rate | 91.5%', 'MRR | EUR 84,500', 'CAC payback 7.5 months'])
    assert.ok(text.includes(row), row);
});

test('Money, ratios, survey scores and shares use the same decimal rule', () => {
  assert.deepEqual(readPMFMetrics('3,25x LTV:CAC; NPS -4,5; activation 62,25%; payback 2,5 years; paid share 11,2%').values,
    { ltvCacRatio: 3.25, nps: -4.5, activationRate: 62.25, payback: 30, paidShare: 11.2 });
  assert.deepEqual(readPMFMetrics('€12345,67 in MRR; annual recurring revenue is USD 123456,7; ACV 12000,50').values,
    { mrr: 12345.67, arr: 123456.7, acv: 12000.5 });
  assert.deepEqual(readPMFMetrics('SMB GRR 90,5% vs Enterprise 96,25%').segments,
    [{ name: 'Enterprise', grr: 96.25 }, { name: 'SMB', grr: 90.5 }]);
});

test('Grouping, existing euro notation, counts and clause boundaries are preserved', () => {
  assert.deepEqual(readPMFMetrics('LTV 12,500 USD, CAC 2,500 USD, NPS 38,monthly churn 3%').values,
    { ltv: 12500, cac: 2500, ltvCacRatio: 5, nps: 38, churn: 3 });
  const reading = readPMFMetrics('ARR 1,50,000 INR, 1,234 customers');
  assert.equal(reading.customerCount, 1234);
  assert.equal(reading.values.arr, 150000);
  for (const [amount, value] of [['1.234,56 €', 1234.56], ['84.000 €', 84000], ['1,500,000', 1500000]])
    assert.equal(readPMFMetrics('MRR ' + amount).values.mrr, value);
  assert.equal(readPMFMetrics('payback 1234,5 months').values.payback, 12345);
  assert.equal(readPMFMetrics('LTV:CAC 1234,5').values.ltvCacRatio, 12345);
  assert.equal(readPMFMetrics('LTV:CAC 1,23,45').values.ltvCacRatio, 12345);
});

test('Monthly churn compounds from the whole decimal percentage', async () => {
  const text = await retention('2,5% monthly');
  assert.match(text, /2[.,]5% monthly/);
  assert.match(text, /about 26\.2% of customers lost in a year/);
  assert.equal((await retention('2,5% and 3% monthly')).replaceAll('2,5', '2.5'), await retention('2.5% and 3% monthly'));
  assert.match(await retention('2,5 per cent monthly'), /about 26\.2%/);
});

const product = 'Zorvane Match, invoice matching software for distributors';
const launch = (product_feature, extra = {}) => answer('launch_commander', {
  product_feature, launch_type: 'major_release', goals: 'Win pilots', target_segments: 'distributors', ...extra,
});
const forbidden = /subscription migration|live subscriptions|dunning|proration|failed payments|revenue recognition|usage metering|billing cycle|billing errors|billing operations|revenue operations/i;
const tasks = [
  'Write the integration guide for the ERP that holds the purchase orders and goods receipts of the first accounts',
  "Prepare a test on one month of the buyer's own supplier invoices: matched, exceptions and the reason for each",
  'Agree the approval rules and the limits with the finance controller before the first live invoices',
];
test('Invoice matching launch prepares the ERP, supplier invoices and approval rules', async () => {
  for (const extra of [{}, { industry: 'saas' }]) {
    const text = await launch(product, extra);
    for (const task of tasks) assert.ok(text.includes(task), task);
    assert.doesNotMatch(text, forbidden);
  }
});

test('Invoice matching keeps subscription advice out of other product tools', async () => {
  const cases = {
    pmf_scorecard: { product, target_market: 'enterprise_saas', current_metrics: 'NPS 38', your_sector: 'saas' },
    customer_interview_kit: { product_context: product, target_persona: 'Finance Controller', interview_type: 'discovery', industry: 'saas' },
    retention_playbook: { product, customer_segment: 'distributors', business_model: 'saas_subscription', current_churn_rate: '2% monthly', industry: 'saas' },
    partner_architect: { company: 'Example', product, partner_model: 'referral', partner_goals: 'Win pilots', your_deal_size: 'USD 20000', industry: 'saas' },
    competitive_intel: { your_product: product, competitors: 'Spreadsheets', industry: 'saas' },
    scale_paid_check: { ...fixture('scale-paid-site/sample.json'), product },
    segment_and_seat_cut_check: { ...fixture('segment-check/guide-29-inputs.json'), product, industry: 'saas' },
  };
  for (const [tool, args] of Object.entries(cases)) assert.doesNotMatch(await answer(tool, args), forbidden, tool);
});

test('Sending invoices alone keeps general software guidance', async () => {
  const text = await launch('field service software that also sends invoices', { industry: 'saas' });
  assert.doesNotMatch(text, forbidden);
  assert.doesNotMatch(text, /accounts payable|match exceptions|supplier invoices/i);
  assert.ok(text.includes('Show where the product sits in the tools the buyer already uses'));
});

test('Only seller language selects payables and an independent billing term takes priority', () => {
  const sector = (description, other = {}) => readContext({ vertical: 'saas' }, { seller: [description], ...other }).v.name;
  for (const words of ['supplier invoicing', 'vendor invoices', 'purchase invoice', 'invoice approvals', 'matches invoices',
    'invoice exceptions', 'invoice processing', 'invoice capture', 'invoice coding', 'two way match', 'three way match', 'payables', 'accounts payable'])
    assert.equal(sector(words + ' software'), 'SaaS, accounts payable and invoice matching', words);
  for (const description of ['subscription billing and dunning software', 'invoicing software for agencies',
    'billing platform that also matches supplier invoices', 'supplier invoicing and subscription management', 'recurring invoices'])
    assert.equal(sector(description), 'SaaS, billing and revenue operations');
  assert.equal(sector('Workflow software', { buyer: ['accounts payable'], context: ['billing invoices and payments'] }), 'SaaS');
  assert.equal(readContext({}, { seller: ['Invoice processing software'] }).v.subtype, 'spend-expense');
  assert.equal(readContext({}, { seller: ['Invoice capture software'] }).v.subtype, 'document-ai');
});
