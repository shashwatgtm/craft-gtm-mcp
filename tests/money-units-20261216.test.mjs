import test from 'node:test';
import assert from 'node:assert/strict';
import { call } from './overnight-reader-helper.mjs';

const partner = {
  company: 'Kestrel Route Desk',
  product: 'dock slot booking for regional 3PL warehouses',
  partner_model: 'referral',
  partner_goals: 'ten referred deals in two quarters',
};
const launch = {
  product_feature: 'Kestrel Route Desk gate queue alerts',
  launch_type: 'feature_launch',
  target_segments: 'regional 3PL warehouses',
  goals: '30 warehouses switch on alerts in the first month',
  launch_date: '30 Feb 2027',
};

async function answer(name, args) {
  const result = await call(name, args);
  assert.ok(!result.isError, result.content[0].text);
  return result.content.map(c => c.text).join('\n').replaceAll('\\$', '$');
}

const cases = [
  ['12 cr', 'INR 1,200,000,000'],
  ['Rs 12 cr', 'INR 1,200,000,000'],
  ['12cr', 'INR 1,200,000,000'],
  ['1.2 cr', 'INR 120,000,000'],
  ['120 L', 'INR 120,000,000'],
  ['8L', 'INR 8,000,000'],
  ['1.5cr', 'INR 150,000,000'],
  ['$42k', '$420,000'],
  ['£750k', '£7,500,000'],
  ['€10.000', '€100,000'],
  ['AED 2.2m', 'AED 22,000,000'],
  ['S$400,000', 'SGD 4,000,000'],
  ['twelve hundred', null],
  ['₹18 lakh', 'INR 18,000,000'],
  ['18 lac', 'INR 18,000,000'],
  ['1,20,00,000', '120,000,000'],
];

for (const [index, [your_deal_size, total]] of cases.entries()) {
  test(`U-partner_architect.your_deal_size.${String(index).padStart(2, '0')} ${your_deal_size}`, async () => {
    const text = await answer('partner_architect', { ...partner, your_deal_size });
    if (!your_deal_size.startsWith('$')) assert.doesNotMatch(text.replaceAll('S$', 'SGD'), /\$|\bUSD\b/);
    assert.doesNotMatch(text, /\$5,000|\$50,000|every figure below assumes/);
    if (total === null) {
      assert.ok(text.includes(your_deal_size));
      assert.match(text, /deal size could not be read/i);
      assert.doesNotMatch(text, /worked example|10 closed partner|A typical deal is/);
      return;
    }
    assert.ok(text.includes(`A typical deal is ${your_deal_size}.`));
    assert.equal(text.match(/10 closed partner-sourced deals are (.+?) in /)?.[1], total);
    if (/^\d/.test(total)) {
      assert.match(text, /currency was not given/i);
      assert.doesNotMatch(text, /[₹£€]|\b(?:INR|GBP|EUR|AED|SGD)\b/);
    } else assert.doesNotMatch(text, /currency was not given/i);
  });
}

test('X-launch_commander.launch_date.00 30 Feb 2027', async () => {
  const text = await answer('launch_commander', launch);
  assert.match(text, /30 Feb 2027 is not a real date/i);
  assert.match(text, /what launch date did you intend\?/i);
  assert.equal(text.split(launch.launch_date).length, 2, 'Only the correction may mention the invalid date');
  assert.doesNotMatch(text, /\| 30 Feb 2027|2027-03-02/);
  assert.match(text, /weeks before launch/i);
});

test('Partner totals preserve currency codes, fractions and billing periods across partner models', async () => {
  for (const [partner_model, your_deal_size, result] of [
    ['affiliate', 'INR 0.25 crore', 'INR 25,000,000'],
    ['reseller', 'SGD 2.5k', 'SGD 25,000'],
    ['agency_si', 'USD 10.25 monthly', '$102.50 in monthly contract value'],
    ['integration_tech', '€1.234,56', '€12,345.60'],
    ['oem_white_label', 'GBP 1.05m', '£10,500,000'],
    ['referral', '2 lakh AED', 'AED 2,000,000'],
  ]) {
    const text = await answer('partner_architect', { ...partner, partner_model, your_deal_size });
    assert.ok(text.includes('10 closed partner-sourced deals are ' + result), your_deal_size);
    if (!result.startsWith('$')) assert.doesNotMatch(text, /\$/);
  }
});

test('Malformed amounts do not yield partial numbers or defaults', async () => {
  for (const your_deal_size of ['1.2.3 cr', '12,34', '3 widgets', 'EUR 5 USD']) {
    const text = await answer('partner_architect', { ...partner, your_deal_size });
    assert.match(text, /deal size could not be read/i);
    assert.doesNotMatch(text, /worked example|\$5,000|\$50,000/);
  }
});

test('Launch dates respect leap years and a pause in acquisition', async () => {
  const valid = await answer('launch_commander', { ...launch, launch_date: '29 February 2028' });
  assert.match(valid, /The launch date is 29 February 2028/);
  for (const launch_date of ['29 February 2027', '2027-04-31', 'April 31, 2027']) {
    const text = await answer('launch_commander', { ...launch, launch_date, goals: 'Pause acquisition until delivery is ready' });
    assert.match(text, /Launch acquisition on hold/);
    assert.ok(text.includes(launch_date + ' is not a real date'));
    assert.equal(text.split(launch_date).length, 2);
  }
});
