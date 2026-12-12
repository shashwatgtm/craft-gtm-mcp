import assert from 'node:assert/strict';
import test from 'node:test';
import { text } from './run22-cg-w1-helpers.mjs';

const recruitmentEmail = output => output.split('## Recruitment email\n\n')[1].split('```')[1];

test('Partner Architect uses a finance software description as a sentence', async () => {
  const product = 'The vendor helps enterprise finance teams route invoice approvals';
  const output = await text('partner_architect', {
    company: 'The vendor',
    product,
    partner_model: 'referral',
    partner_goals: 'Find accounting consultancies that can introduce enterprise finance teams',
    your_deal_size: '$42,000 annual',
    business_model: 'saas',
  });
  assert.ok(output.includes(`partner program for The vendor. Your product description is "${product}".`));
  const email = recruitmentEmail(output);
  assert.ok(email.includes(`I am writing from The vendor about a possible partnership. ${product}.`));
  assert.match(email, /Our product works with billing and revenue/);
  assert.doesNotMatch(email, /our helps|[–—]/i);
});

test('Partner Architect states the service desk seller’s outreach and review steps once', async () => {
  const partner_goals = 'Find implementation partners who already sell to regional banks and retail chains, can demonstrate that they support incident handovers between teams, and will bring an account owner to the first customer meeting so that the buyer can describe the support gap before we agree to a pilot.';
  const output = await text('partner_architect', {
    company: 'The provider',
    product: 'The provider managed service desk for banks and retailers',
    partner_model: 'agency_si',
    partner_goals,
    your_deal_size: '$96,000 ACV',
    business_model: 'services',
    partner_support_capacity: 'high_touch',
  });
  const email = recruitmentEmail(output);
  assert.equal((email.match(/We are looking for partners/g) || []).length, 1);
  assert.match(email, /risk and compliance consultancies.*retail technology integrators/);
  assert.ok(output.includes(partner_goals.slice(0, -1)));
  assert.match(output, /Start the risk review and the security questionnaire early\./);
  assert.doesNotMatch(output, /started early comes first/);
});

test('Partner Architect preserves the identity software seller’s name and possessive', async () => {
  const product = "The seller's cloud identity software for enterprise IT teams";
  const output = await text('partner_architect', {
    company: 'The seller',
    product,
    partner_model: 'integration_tech',
    partner_goals: 'Build an integration with an IT service management platform',
    your_deal_size: '$36,000 annual',
    business_model: 'saas',
  });
  assert.ok(output.includes(`partner program for ${product}.`));
  assert.match(recruitmentEmail(output), /I am writing from The seller about our cloud identity software for enterprise IT teams\./);
  assert.doesNotMatch(output, /(?:The seller's|our) the seller's/i);
});

test('Crisis Planner writes one payments outage heading and a complete update channel', async () => {
  const output = await text('crisis_planner', {
    company: 'The provider, a payments API for treasury software teams',
    industry: 'fintech',
    customer_base: 'b2b_enterprise',
    data_sensitivity: 'high_pii_financial',
    potential_crises: 'Service outage during reconciliation',
    business_model: 'transactions',
  });
  assert.deepEqual(output.match(/^### .+$/gm), ['### Service outage during reconciliation']);
  assert.match(output, /\| 60 minutes \| Progress, or a revised time \| Status page and an email to affected customers \|/);
});

test('Crisis Planner writes the service desk seller’s SLA breach heading once', async () => {
  const output = await text('crisis_planner', {
    company: 'The provider, a managed service desk for regional banks',
    industry: 'ites',
    customer_base: 'b2b_enterprise',
    data_sensitivity: 'medium_business_data',
    potential_crises: 'SLA breach after a handover to the weekend support team',
    business_model: 'services',
  });
  assert.deepEqual(output.match(/^### .+$/gm), ['### SLA breach after a handover to the weekend support team']);
  assert.match(output, /Work out the service credits owed under each contract\./);
});

test('Crisis Planner keeps a software seller’s company description and outage detail intact', async () => {
  const description = 'Monitoring software for enterprise support teams. It routes incoming tickets to the on duty team and reconciles case status across the channels used by every service desk so account owners can tell which customer requests remain unanswered';
  const incident = 'Service outage at our invoice portal, in the eastern region';
  const output = await text('crisis_planner', {
    company: `The vendor: ${description}.`,
    industry: 'software',
    customer_base: 'b2b_enterprise',
    data_sensitivity: 'medium_business_data',
    potential_crises: incident,
    business_model: 'saas',
  });
  assert.ok(output.includes(`You describe the company as "${description}".`));
  assert.ok(output.includes(`It covers the 1 crisis you named: "${incident}".`));
  assert.deepEqual(output.match(/^### .+$/gm), [`### ${incident}`]);
});
