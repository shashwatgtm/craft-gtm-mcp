import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { parseHTML } from 'linkedom';
import { call } from './overnight-reader-helper.mjs';
import { callReserveTool } from '../dist/reserve-tools.js';
import { createServer } from '../dist/server.js';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/wave2-widgets.json', import.meta.url)));
const launch = fixtures.launch_commander.normal;
const pmf = { product: 'Workflow software', target_market: 'enterprise_saas' };
const scale = JSON.parse(readFileSync(new URL('./fixtures/scale-paid-site/sample.json', import.meta.url)));

async function answer(name, args) {
  const result = await call(name, args);
  assert.ok(!result.isError, result.content[0].text);
  return result.content.map(c => c.text).join('\n');
}

const dates = [
  '2027-02-30', '2027-02-31', '2027-02-29', '2027-04-31', '2027-01-32',
  '30 Feb 2027', '31 April 2027', '32 January 2027',
];

for (const date of dates) {
  const assessment = 'Assessment date: ' + date;

  test('L01-009 launch_commander.launch_date ' + date, async () => {
    const text = await answer('launch_commander', { ...launch, launch_date: date });
    assert.ok(text.includes(date + ' is not a real date'));
    assert.match(text, /weeks before launch/i);
    assert.doesNotMatch(text.replace(date, ''), /2027-\d\d-\d\d/, 'Check the schedule for rolled dates');
  });

  test('L01-009 launch_commander.goals assessment date ' + date, async () => {
    const goals = launch.goals + '\n' + assessment + '\nConfirmed capacity: 2 tasks per day';
    const text = await answer('launch_commander', { ...launch, goals });
    assert.match(text, /assessment date not confirmed.*real calendar date/i);
    assert.doesNotMatch(text, /Overdue if unfinished|proposed remaining date:/);
  });

  test('L01-009 pmf_scorecard.current_metrics assessment date ' + date, async () => {
    const text = await answer('pmf_scorecard', { ...pmf, current_metrics: 'NPS: 60; ' + assessment });
    assert.match(text, /assessment date not confirmed.*real calendar date/i);
    assert.doesNotMatch(text, /Analysis Date:\*\* 2027/);
  });

  test('L01-009 craft_gtm_analyzer.document_content ' + date, async () => {
    const document_content = 'Owner: Sales lead\nPlan start: ' + date;
    const text = await answer('craft_gtm_analyzer', { document_content, document_type: 'launch_plan' });
    assert.ok(text.includes(date + ' is not a real date'));
    assert.match(text, /\*\*T\*\*imeline \(when\) \| 0\/10/);
  });

  for (const [field, label] of [['as_of', 'Plan'], ['types', 'Event'], ['timeline', 'Task']]) {
    test('L01-009 event_portfolio_plan.' + (field === 'as_of' ? field : field + '[].date') + ' ' + date, () => {
      const args = structuredClone(fixtures.event_portfolio_plan.normal);
      if (field === 'as_of') args.as_of = date;
      if (field === 'types') args.types[0].date = date;
      if (field === 'timeline') args.timeline = [{ task: 'Review', owner: 'Lead', date }];
      const result = callReserveTool('event_portfolio_plan', args);
      assert.equal(result.isError, true);
      assert.ok(result.content[0].text.includes(label + ' date must be a real'));
    });
  }

  for (const field of ['as_of', 'signed', 'stopped', 'resumed']) {
    test('L01-009 scale_paid_check.' + (field === 'as_of' ? field : 'customers[].' + field) + ' ' + date, async () => {
      const args = structuredClone(scale);
      if (field === 'as_of') args.as_of = date;
      else args.customers[0][field] = date;
      const result = await createServer()._requestHandlers.get('tools/call')({
        method: 'tools/call', params: { name: 'scale_paid_check', arguments: args },
      });
      if (field === 'as_of') {
        assert.equal(result.isError, true);
        assert.match(result.content[0].text, /check date as a real date/);
      } else {
        const [row] = result.structuredContent.rejected_rows;
        assert.equal(row.index, 0);
        assert.ok(row.reason.includes(field + ' (' + date + ') is not a real'));
      }
    });
  }
}

const amounts = [
  ['EUR 10.000', '10,000', '€100,000'],
  ['EUR 20.000', '20,000', '€200,000'],
  ['EUR 10.000,50', '10,000.50', '€100,005'],
  ['EUR 1.000.000', '1,000,000', '€10,000,000'],
  ['EUR 10000', '10,000', '€100,000'],
];
const page = readFileSync(new URL('../public/tools/scale-paid-check/index.html', import.meta.url), 'utf8');
const calculator = readFileSync(new URL('../public/assets/scale-paid-check.js', import.meta.url), 'utf8');

function payback(cac, arr) {
  const { window, document } = parseHTML(page);
  runInNewContext(calculator, { window, document });
  const cost = document.getElementById('sp-cac');
  cost.value = cac;
  document.getElementById('sp-arr').value = arr;
  cost.dispatchEvent(new window.Event('input'));
  return document.querySelector('#sp-out .sp-big')?.textContent;
}

for (const [input, amount, total] of amounts) {
  // Use a fixed counterpart in euros so a parsing error cannot cancel out in the ratio.
  const value = Number(amount.replaceAll(',', ''));
  test('L01-013 Scale Paid Check page CAC ' + input, () => {
    assert.equal(payback(input, 'EUR 12'), 'Payback: ' + value.toFixed(1) + ' months');
  });
  test('L01-013 Scale Paid Check page ARR ' + input, () => {
    assert.equal(payback('EUR 1000000', input), 'Payback: ' + (12000000 / value).toFixed(1) + ' months');
  });

  for (const metric of ['LTV', 'CAC', 'MRR', 'ARR', 'ACV']) {
    test('L01-013 pmf_scorecard.current_metrics ' + metric + ' ' + input, async () => {
      const current_metrics = 'NPS: 60; ' + metric + ': ' + input;
      const text = await answer('pmf_scorecard', { ...pmf, current_metrics });
      const row = text.split('\n').find(line => line.startsWith('| ' + metric + ' |'));
      assert.equal(row?.split('|')[2].trim(), 'EUR ' + amount);
    });
  }

  test('L01-013 partner_architect.your_deal_size ' + input, async () => {
    const text = await answer('partner_architect', { ...fixtures.partner_architect.normal, your_deal_size: input });
    assert.equal(text.match(/10 closed partner-sourced deals are (.+?) in /)?.[1], total);
  });
}

test('L01-009 one impossible date does not hide a valid leap day in the plan', async () => {
  const document_content = 'Start: 2027-02-29\nReview: 2028-02-29';
  const text = await answer('craft_gtm_analyzer', { document_content, document_type: 'launch_plan' });
  assert.ok(text.includes('2027-02-29 is not a real date'));
  assert.match(text, /\*\*T\*\*imeline \(when\) \| 6\/10/);
});

test('L01-013 the ratio uses the full euro amount and preserves ordinary decimals', async () => {
  const current_metrics = 'LTV: EUR 10.000,50; CAC: EUR 2000.10; MRR: USD 10.125';
  const text = await answer('pmf_scorecard', { ...pmf, current_metrics });
  assert.match(text, /LTV:CAC Ratio \| 5\.0x/);
  assert.ok(text.includes('| MRR | USD 10.125 |'));
});
