import test from 'node:test';
import assert from 'node:assert/strict';
import { answerText, call } from './helpers/field-evals.mjs';

async function answer(tool, args) {
  const result = await call(tool, args);
  assert.ok(!result.isError, tool);
  return answerText(result);
}

const billing = [
  'Go to market plan for our SaaS billing platform. It automates billing, dunning and collections for software vendors. We target CFOs. Channels: LinkedIn, partners. Target: 15 demos a month.',
  'Our SaaS billing software links proration and dunning. We will show finance teams how it works in a webinar.',
  'We sell a SaaS platform for billing, invoicing and collections. We will reach controllers through partners.',
  'Our SaaS product handles quote-to-cash workflows, billing and revenue recognition. We want more finance pilots.',
  'Our SaaS billing system manages recurring invoices and payment reminders. Our team will run demos for CFOs.',
  'We will launch our SaaS platform for billing and dunning to software companies. It tracks payments for each plan.',
];
const controls = [
  'Our SaaS platform compares supplier invoices with orders. Teams check invoices and release payments.',
  'Our SaaS software for accounts payable checks invoices before payment and flags duplicate invoices.',
  'We sell SaaS for invoice matching. Teams compare invoices to receipts before making payments.',
  'We will promote our SaaS project planner to remote teams through webinars.',
  'Our SaaS platform helps managers plan shifts. Our team will invite retailers to a demo.',
  'We sell SaaS for scheduling workshops. We will reach training managers through partners.',
];
const payables = ['Invoice matching software for distributors', 'Software that routes invoices for approval', 'Software that matches incoming invoices to orders'];
const others = ['SaaS billing platform', 'SaaS subscription billing and dunning software', 'SaaS for billing and proration',
  'SaaS project planner', 'SaaS collaboration software', 'SaaS scheduling platform'];
const launch = product_feature => ({product_feature, launch_type: 'major_release', target_segments: 'distributors', goals: 'Win pilots'});
const plan = (document_content, industry) => ({document_type: 'gtm_strategy', document_content, ...(industry ? {industry} : {})});
const retention = product => ({product, business_model: 'usage_based', customer_segment: 'distributors', current_churn_rate: '2% monthly'});

const billingSector = 'SaaS, billing and revenue operations';
const payablesSector = 'SaaS, accounts payable and invoice matching';
for (const industry of [undefined, 'saas']) {
  const sector = industry || 'inferred sector';
  for (const [index, text] of billing.entries()) {
    test(`Unlabelled billing plan ${index + 1} with ${sector} uses finance buyers, measures and proof`, async () => {
      const result = await answer('craft_gtm_analyzer', plan(text, industry));
      for (const phrase of [billingSector, 'the CFO or VP Finance signs',
        'invoice accuracy, billing errors per cycle, revenue leakage',
        'billing errors, failed-payment recovery or time to close before and after for one product line or entity'])
        assert.ok(result.includes(phrase), phrase);
    });
  }
  for (const [index, text] of controls.entries()) {
    test(`Supplier or unrelated plan ${index + 1} with ${sector} keeps its sector`, async () => {
      const result = await answer('craft_gtm_analyzer', plan(text, industry));
      const expected = ['fintech', 'fintech', 'fintech', 'ITeS', 'SaaS', null][index];
      if (industry) assert.ok(result.includes('Sector: SaaS (from your choice)'));
      else if (expected) assert.ok(result.includes(`Sector: read from your inputs as ${expected}.`));
      else assert.doesNotMatch(result, /\*Sector:/);
      assert.ok(!result.includes(billingSector));
    });
  }
}

test('Only the unlabelled plan contributes to the three billing terms', async () => {
  for (const text of ['Our SaaS product supports billing and dunning.',
    'Product: SaaS scheduling software\nGoal: Improve billing, dunning and collections.']) {
    const result = await answer('craft_gtm_analyzer', {
      ...plan(text, 'saas'), desired_outcome: 'Improve billing, payments and collections',
    });
    assert.ok(!result.includes(billingSector));
  }
});

for (const product of payables) {
  test(`Named account channels for ${product}`, async () => {
    const result = await answer('launch_commander', launch(product));
    assert.ok(result.includes(payablesSector));
    assert.doesNotMatch(result, /waitlist|influencer|product hunt/i);
    for (const task of ['Early-access list of named accounts', 'Customer and peer advocate outreach',
      'LinkedIn posts from your experts and customers', 'Analyst and trade-press briefings'])
      assert.ok(result.includes('**' + task + '**'), task);
    assert.ok(result.includes('At a moderate budget, prioritise account-based outreach to named accounts, a small executive roundtable, posts from customers and your own experts and targeted ads to named accounts.'));
  });
}
for (const product of others) {
  test(`Standard launch channels for ${product}`, async () => {
    const result = await answer('launch_commander', launch(product));
    assert.ok(!result.includes(payablesSector));
    for (const task of ['Waitlist campaign', 'Influencer outreach', 'Social campaign', 'Product Hunt (if applicable)'])
      assert.ok(result.includes('**' + task + '**'), task);
    assert.ok(result.includes('At a moderate budget, prioritise targeted paid ads, a small event or webinar, retargeting and content syndication.'));
  });
}

test('Usage volume tracks both supplier invoice shares each month', async () => {
  const result = await answer('retention_playbook', retention(payables[0]));
  assert.ok(result.includes('| usage volume | 40% | to add: you did not name a matching data signal | Each month, record what share of supplier invoices were checked against purchase orders and goods receipts and what share needed review. |'));
});

const billingWithInvoiceWork = [
  ['We sell a SaaS billing platform. It raises customer invoices, matches payments to invoices and runs dunning. We target finance leaders at software companies with webinars and email.', billingSector],
  ['Our SaaS billing platform offers invoice automation, dunning and payment retries for subscription companies.', 'fintech'],
  ['SaaS billing software for usage based pricing. Finance can set invoice approval before an invoice goes to the customer.', 'fintech'],
  ['Our SaaS platform covers billing, invoice processing and collections for software vendors.', 'fintech'],
  ['We sell SaaS for subscription billing, dunning and revenue recognition. It is not an accounts payable tool: it bills your customers.', 'fintech'],
];

for (const [index, [text, inferred]] of billingWithInvoiceWork.entries()) {
  for (const industry of [undefined, 'saas']) {
    test(`Billing and invoice work plan ${index + 1} with ${industry || 'inferred sector'}`, async () => {
      const result = await answer('craft_gtm_analyzer', plan(text, industry));
      const expected = industry ? `${billingSector} (from your choice)` : `read from your inputs as ${inferred}`;
      assert.ok(result.includes(`*Sector: ${expected}. This is not part of the score.*`), expected);
    });
  }
}
