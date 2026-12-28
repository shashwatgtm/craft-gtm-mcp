import test from 'node:test';
import assert from 'node:assert/strict';
import { readPMFMetrics } from '../dist/pmf-metrics.js';
import { readContext } from '../dist/context.js';
import { answerText, call } from './helpers/field-evals.mjs';

const billing = 'SaaS, billing and revenue operations';
const payables = 'SaaS, accounts payable and invoice matching';
const sector = product => readContext({ vertical: 'saas' }, { seller: [product] }).v.name;
async function answer(tool, args) {
  const result = await call(tool, args);
  assert.ok(!result.isError, tool);
  return answerText(result);
}

const metricCases = [
  ['clients 57,4% monthly churn', { churn: 4 }],
  ['logos: 63,94% annual retention', { retentionRate: 94 }],
  ['users 121,73% activation', { activationRate: 73 }],
  ['days 28,2% monthly churn', { churn: 2 }],
  ['cycle: 37,81% activation', { activationRate: 81 }],
  ['team 19,6% quarterly churn', { churn: 6 }],
  ['survey of 52,71% activation', { activationRate: 71 }],
  ['n=75,8% annual churn', { churn: 8 }],
  ['NPS: 27,88% GRR', { nps: 27, grr: 88 }],
  ['NPS 39,99% NRR', { nps: 39, nrr: 99 }],
  ['NPS 50,92% yearly retention', { nps: 50, retentionRate: 92 }],
  ['paid customers 77,9% quarterly churn', { churn: 9 }],
  ['active accounts 52,67% activation', { activationRate: 67 }],
  ['seats: 99,4% monthly logo churn', { churn: 4 }],
  ['team of 23,91% annual logo retention', { retentionRate: 91 }],
  ['NPS 43,25', { nps: 43.25 }],
  ['NPS: -12,5', { nps: -12.5 }],
  ['monthly logo churn 0,85%', { churn: 0.85 }],
  ['3,75% quarterly churn', { churn: 3.75 }],
  ['annual retention 96,4%', { retentionRate: 96.4 }],
  ['72,15% activation rate', { activationRate: 72.15 }],
  ['104,5% NRR', { nrr: 104.5 }],
  ['GRR: 93,75%', { grr: 93.75 }],
  ['LTV/CAC was 4,65x', { ltvCacRatio: 4.65 }],
  ['2,85 times lifetime value to acquisition cost', { ltvCacRatio: 2.85 }],
  ['payback period 1,25 years', { payback: 15 }],
  ['CAC payback 9,75 months', { payback: 9.75 }],
  ['MRR 16200,25 USD', { mrr: 16200.25 }],
  ['€56,75k in ARR', { arr: 56750 }],
  ['ACV 1,25,000 INR', { acv: 125000 }],
];
for (const [text, expected] of metricCases)
  test('Metric boundaries in ' + text, () => assert.deepEqual(readPMFMetrics(text).values, expected));

const productCases = [
  ['Project management platform with annual billing', billing],
  ['Customer support software with client invoicing', billing],
  ['Subscription software for prorating upgrades', billing],
  ['SaaS that prorates seat charges', billing],
  ['Metered pricing software for data teams', billing],
  ['Pricing and packaging platform for app makers', billing],
  ['Monetization platform for digital products', billing],
  ['Dunning software with invoice matching', billing],
  ['Client billing platform with AP automation', billing],
  ['Customer invoices with invoice exception tracking', billing],
  ['Receivables platform for invoice coding', billing],
  ['Cash application and invoice processing platform', billing],
  ['Software matching invoices to incoming payments', billing],
  ['Outgoing invoices with invoice capture', billing],
  ['Invoice matching for accounts receivable teams', billing],
  ['Invoice approval for customer payments', billing],
  ['Accounts payable with invoice processing for receivables teams', payables],
  ['Vendor invoice matching and cash application', payables],
  ['Purchase invoices and outgoing invoices in one system', payables],
  ['Two way matching for warehouse teams', payables],
  ['Three way matching for procurement', payables],
  ['Software to match scanned invoices', payables],
  ['Software matching imported purchase invoices', payables],
  ['Software that matches disputed freight invoices', payables],
  ['A queue for approving invoices', payables],
  ['Software to route invoices for approval', payables],
  ['AP automation for manufacturers', payables],
  ['Invoice automation for warehouse teams', payables],
  ['Software to send invoices with dispatch notes', 'SaaS'],
  ['Workflow software with an invoice archive', 'SaaS'],
];
for (const [product, expected] of productCases)
  test('SaaS guidance for ' + product, () => assert.equal(sector(product), expected));

for (const [text, key, expected] of [
  ['customers: 40,3% monthly churn,NPS 41', 'churn', 3],
  ['accounts 85,2% monthly churn,NPS 41', 'churn', 2],
  ['sales cycle 45,3% monthly churn,NPS 41', 'churn', 3],
  ['team of 12,4% monthly churn,NPS 41', 'churn', 4],
  ['seats 250,92% annual retention,NPS 41', 'retentionRate', 92],
  ['paying customers 120,5% monthly churn, NPS 41', 'churn', 5],
  ['NPS 38,3% monthly churn', 'churn', 3],
  ['NPS 38,62% activation', 'activationRate', 62],
]) test('Separate whole number and percentage in ' + text, () => {
  assert.deepEqual(readPMFMetrics(text).values, { nps: text.startsWith('NPS') ? 38 : 41, [key]: expected });
});

test('A cohort size before a comma does not change the churn percentage', async () => {
  const playbook = current_churn_rate => answer('retention_playbook', {
    business_model: 'saas_subscription', customer_segment: 'Distributors', current_churn_rate,
  });
  assert.match(await playbook('customers 40,3% monthly'), /about 30\.6%/);
  assert.match(await playbook('survey of 40,45% very disappointed'), /about 99\.9%/);
});

const questions = [
  'How are plan and price changes turned into invoices today, and who checks them before they go out?',
  'Where do invoice disputes and failed payments get handled, and how long do they stay open?',
  'How long after month end is revenue closed, and what holds it up: reconciliation, usage data or approvals?',
  'Which systems must billing connect to: CRM, ERP, tax, payment gateway?',
];
async function checkQuestions(product_context, industry, key_hypotheses) {
  const text = await answer('customer_interview_kit', {
    product_context, industry, key_hypotheses, target_persona: 'Finance Controller', interview_type: 'discovery',
  });
  // The billing playbook supplies its own versions of the first and third
  // questions. The interview removes duplicates after combining the lists.
  const usesBilling = industry === 'saas' && !key_hypotheses ||
    !industry && product_context === 'subscription billing and dunning software';
  const expected = usesBilling ? [
    'How are plan and price changes turned into invoices today, and who checks them?',
    'Where are invoice disputes and failed payments handled, and by whom?',
    'How long after month end is revenue closed, and what holds it up?',
    questions[1], questions[3],
  ] : questions;
  for (const question of expected) assert.ok(text.includes(question), question);
}
for (const description of ['subscription billing and dunning software',
  'Construction management software with progress billing', 'Restaurant billing software and point of sale'])
  for (const industry of ['vertical_saas', 'software', 'saas', undefined])
    test('Billing discovery for ' + description + ' in ' + (industry ?? 'inferred sector'),
      () => checkQuestions(description, industry));
test('A billing hypothesis calls for billing questions', () => checkQuestions(
  'Workflow software for finance teams', 'saas', 'Billing disputes slow down the month end close'));

for (const [expected, descriptions] of [
  [billing, ['Work management platform with client invoicing and procurement',
    'Project management software with invoicing, payroll and expense tracking',
    'Customer support software with billing and travel booking']],
  [billing, ['Metered usage and monetization platform for software companies',
    'Pricing and packaging software for product teams', 'Software that prorates plan changes and invoices customers']],
  [billing, ['Cash application software: invoice matching against incoming bank payments',
    'Accounts receivable software with invoice matching for customer payments',
    'Outgoing invoice approval software for law firms']],
  [payables, ['Accounts payable and accounts receivable software with supplier invoice matching',
    'three way matching software', 'software that matches incoming invoices to orders',
    'software that routes invoices for approval', 'software for approving invoices',
    'invoice automation software', 'AP automation software']],
]) for (const product_feature of descriptions) test('Launch guidance for ' + product_feature, async () => {
  const text = await answer('launch_commander', {
    product_feature, industry: 'saas', launch_type: 'major_release', target_segments: 'distributors', goals: 'Win pilots',
  });
  assert.ok(text.includes(expected), expected);
  assert.ok(text.includes(expected === billing ? 'Plan the migration of live subscriptions' : 'Agree the approval rules and the limits'));
});

test('Payables software can name its work without specifying a sector', () => {
  for (const description of ['three way matching software', 'AP automation software', 'invoice automation software',
    'Accounts receivable software with supplier invoice matching', 'Incoming payments and purchase invoice matching software',
    'Accounts payable and accounts receivable software with supplier invoice matching'])
    assert.equal(readContext({}, { seller: [description] }).v?.name, payables, description);
});

test('An explicit sector or a separate spend or document product keeps its own guidance', () => {
  const seller = ['Invoice automation software'];
  assert.equal(readContext({ sector: 'other' }, { seller }).v, null);
  assert.equal(readContext({ vertical: 'fintech' }, { seller }).v.subtype, 'spend-expense');
  assert.equal(readContext({}, { seller: ['Expense management software with invoice automation'] }).v.subtype, 'spend-expense');
  assert.equal(readContext({}, { seller: ['Document processing software with invoice automation'] }).v.subtype, 'document-ai');
});

test('Prorating plan changes is more than an invoice mention in a software interview', async () => {
  for (const industry of ['software', 'vertical_saas'])
    await checkQuestions('Software that prorates plan changes and invoices customers', industry);
});
