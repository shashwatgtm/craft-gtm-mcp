import assert from 'node:assert/strict';
import test from 'node:test';
import { generatePMFScorecard } from '../dist/pmf-scorecard.js';
import { default as web } from '../netlify/functions/api.mjs';
import { default as mcp } from '../netlify/functions/mcp.mjs';

const base = { product: 'Subscription billing software', target_market: 'enterprise_saas' };
const cases = {
  'C3 T1a': '120 paying customers; NPS 58; NRR 104%; mid-market GRR 91%, SMB 64%',
  'C3 T1b': '120 paying customers; 2% annual churn; NRR 104%; Mid market: gross retention 91% vs SMB: GRR 64%',
  'C3 T2': 'GRR 81%, NRR 96%, NPS 62, CAC payback 26 months, 70% of new ARR from paid search, growth 19%',
  'C3 T3': 'NPS 60',
  'C3 T4': 'Monthly churn 2%, annual retention 95%',
  'C3 T5': '120 paying customers; GRR 91%; NRR 121%; monthly churn 0.5%; NPS 64; activation 80%; LTV:CAC 5x',
  'C3 T6': 'NPS 70; monthly churn 6%; LTV:CAC 3.2x; 110 paying customers',
  'C3 T7': '30 paying customers; GRR 85%; NRR 100%; NPS 50; CAC payback 24 months',
  'S3 T2': 'NRR 112%',
  'S3 T3': 'annual churn 2.5%',
  'S3 T5': '$180k ARR; 14 customers; NRR 111%; GRR 95%; NPS 60',
  'S3 T6': 'Nine cybersecurity customers; GRR 95%; NRR 111%; NPS 65',
  'S4 T2': '3% a month with 90% yearly retention',
  'S4 T3': 'pre-launch with ARR $1.2M',
  'S4 T4': 'GRR 81%, NRR 96%',
  'S4 T5': 'NRR 92%',
  'S4 T6': 'Telecom, 1.9% a month',
  'S4 T7': 'Marketplace seller churn 4% a month',
  'S4 T8a': 'NRR 104%, GRR 88%',
  'S4 T8b': 'net revenue retention is 104%, gross retention is 88%',
};
const result = (metrics, more = {}) => generatePMFScorecard({ ...base, current_metrics: metrics, ...more });
const call = answer => answer.match(/^## (.+)\n\n\*\*Rule that fired:\*\* (.+)$/m)?.slice(1);
const compare = (text, verdict) => {
  const outcome = call(text);
  assert.ok(outcome, text);
  assert.equal(outcome[0], verdict);
  assert.ok(outcome[1]);
};
const scaleEvidence = cases['C3 T5'];

test('C3 T1: compare and score both retention segments', () => {
  for (const key of ['C3 T1a', 'C3 T1b']) {
    const answer = result(cases[key]);
    compare(answer, 'Narrow to the stronger segment');
    assert.match(answer, /mid[ -]market.*91%.*27 percentage points.*SMB.*64%/i);
    assert.match(answer, /\| mid[ -]market \| 91% \| \d\/10 \|/i);
    assert.match(answer, /\| SMB \| 64% \| \d\/10 \|/);
  }
});

test('C3 T2: weak retention leads and all supplied acquisition risks are visible', () => {
  const answer = result(cases['C3 T2']);
  compare(answer, 'Fix retention first');
  assert.doesNotMatch(answer, /Unread figures.*(?:payback|paid search)/);
  assert.match(answer, /payback 26 months \(risk above 18 months\).*Growth 19%.*Paid channel share of new ARR 70% \(risk above 50%\)/);
  assert.match(answer, /## Priority Actions\s+1\. RETENTION:/);
});

test('C3 T3 and S3 T1: one favourable NPS is too early', () => {
  compare(result(cases['C3 T3']), 'Too early to call');
});

test('C3 T4 and S4 T1: the past year cannot retain 95% at 2% monthly logo churn', () => {
  const answer = result(cases['C3 T4']);
  compare(answer, 'These two facts disagree');
  assert.match(answer, /78\.5% yearly customer retention.*95%/);
  assert.match(answer, /21\.5% of customers lost in a year.*\^12/);
});

test('C3 T5 and S3 T7 to T9: no survey cliff anywhere in the borderline band', () => {
  const expected = call(result(scaleEvidence + '; 37% very disappointed'));
  assert.equal(expected[0], 'Scale');
  for (const value of [30, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46]) {
    const answer = result(scaleEvidence + `; ${value}% very disappointed`);
    if (value >= 35 && value <= 45) {
      assert.deepEqual(call(answer), expected);
      assert.match(answer, new RegExp(`${value}% very disappointed[^\\n]+borderline`));
    } else {
      compare(answer, value < 35 ? 'Do not scale yet' : 'Scale');
    }
  }
});

test('C3 T6: churn loss drives the action with enough observations to decide', () => {
  const answer = result(cases['C3 T6']);
  compare(answer, 'Fix retention first');
  assert.match(answer, /52\.4%.*above 20%/);
  assert.match(answer, /52\.4% of customers lost in a year/);
});

test('C3 T7 and S3 determinism: both entry points return the same decision and rule three times', async () => {
  const args = {...base, current_metrics: cases['C3 T7']};
  const method = 'POST';
  const json = { 'content-type': 'application/json' };
  const protocolHeaders = { ...json, accept: 'application/json, text/event-stream' };
  const answers = [];
  for (let i = 0; i < 3; i++) {
    const response = await mcp(new Request('https://local.invalid/mcp', {
      method, headers: protocolHeaders,
      body: JSON.stringify({jsonrpc:'2.0', id:1, method:'tools/call', params:{name:'pmf_scorecard', arguments:args}}),
    }));
    const answer = (await response.json()).result.content[0].text;
    compare(answer, 'Scale');
    answers.push(answer);
  }
  assert.equal(answers[0], answers[1]);
  assert.equal(answers[1], answers[2]);
  const response = await web(new Request('https://local.invalid/api/tools/pmf_scorecard', {
    method, headers: json, body: JSON.stringify({input: args}),
  }), { params: { tool: 'pmf_scorecard' } });
  assert.equal(response.status, 200);
  const content = await response.json();
  assert.deepEqual(call(content.text), call(answers[0]));
});

for (const [key, metrics] of [
  ['S3 T2', cases['S3 T2']], ['S3 T3', cases['S3 T3']],
  ...['NRR 118%', 'NRR 92%', 'annual churn 4%', 'NPS 65', '52% very disappointed', 'NPS 35'].map((value) => ['S3 T4', value]),
  ['S3 T5',cases['S3 T5']], ['S3 T6',cases['S3 T6']],
]) test(`${key}: ${metrics}`, () => {
  const answer = result(metrics, key === 'S3 T6' ? { target_market: 'cybersecurity' } : {});
  compare(answer, 'Too early to call');
  assert.doesNotMatch(answer, /Strong PMF|\| Yes \|/);
});

test('S4 T2 and T3: compounded churn and positive recurring revenue before launch expose impossible pairs', () => {
  const churnAnswer = result(cases['S4 T2']);
  compare(churnAnswer, 'These two facts disagree');
  assert.match(churnAnswer, /69\.4% yearly customer retention/);
  compare(result(cases['S4 T3']), 'These two facts disagree');
});

test('S4 T4 and T5: gross retention is scored and shrinking NRR never looks excellent', () => {
  const answer = result(cases['S4 T4']);
  assert.match(answer, /\| Gross Revenue Retention \| 81% \| \d\/10 \|/);
  assert.match(answer, /\| Net Revenue Retention \| 96%[^\n]+BELOW 100%/);
  assert.match(result(cases['S4 T5']), /\| Net Revenue Retention \| 92%[^\n]+BELOW 100%/);
});

test('S4 T6 and T7: compounded telecom and marketplace churn are visible without an Excellent row', () => {
  for (const [key, market, yearly] of [['S4 T6', 'telecom', '20.6%'], ['S4 T7', 'marketplace', '38.7%']]) {
    const answer = result(cases[key], { target_market: market });
    const row = answer.match(/^\| Monthly Churn .*$/m)?.[0];
    assert.ok(row?.includes(yearly));
    assert.doesNotMatch(row, /EXCELLENT/);
    if (market === 'telecom') assert.match(answer, /Activation[^\n]*not applicable/i);
  }
});

test('S4 T8: the abbreviation and long names score identically', () => {
  const a = result(cases['S4 T8a']);
  const b = result(cases['S4 T8b']);
  assert.deepEqual(call(a), call(b));
  const retention = answer => answer.match(/^\| (?:Net|Gross) Revenue Retention .*$/gm);
  assert.equal(retention(a).length, 2);
  assert.deepEqual(retention(a), retention(b));
});

test('P6 and P7: currencies, abbreviations, supported ratios and unread notation', () => {
  const answer = result('ARR ₹4.5 crore; MRR S$1.2 million; ACV Rs 80 lakh; CAC INR 4 L; LTV INR 1 Cr; QRS 123');
  for (const row of ['ARR | INR 45,000,000', 'MRR | SGD 1,200,000', 'ACV | INR 8,000,000', 'CAC | INR 400,000', 'LTV | INR 10,000,000', 'LTV:CAC Ratio | 25.0x']) {
    assert.ok(answer.includes(row), row);
  }
  assert.match(answer, /Unread figures \(not scored\): "QRS 123"/);
  for (const [wording, ratio] of [['3.6 LTV/CAC','3.6x'], ['LTV:CAC = 3.2','3.2x'], ['3.2x LTV to CAC','3.2x'], ['LTV 1.5M; CAC 420k','3.6x']]) {
    assert.ok(result(wording).includes('LTV:CAC Ratio | ' + ratio));
  }
});

test('PMF risk thresholds do not change the call, and comparable inputs calculate payback', () => {
  for (const payback of [18, 19, 24]) {
    const answer = result(scaleEvidence + `; CAC payback ${payback} months; paid channel share 51%`);
    compare(answer, 'Scale');
    assert.match(answer, /51% \(risk above 50%\)/);
    assert.equal(answer.includes('risk above 18 months'), payback > 18);
  }
  compare(result(scaleEvidence + '; CAC payback 24.1 months'), 'Do not scale yet');
  const calculated = result(scaleEvidence + '; CAC $18,000; ARR $1.44M');
  assert.match(calculated, /CAC payback 18 months \(CAC divided by monthly recurring revenue per paying customer\)/);
});

test('PMF negative evidence and activation applicability remain visible', () => {
  const weak = result('36 paying customers; monthly churn 10%; NPS 25; GRR 65%; NRR 90%; LTV:CAC 1.1x; activation 40%', { target_market: 'fintech' });
  compare(weak, 'Fix retention first');
  assert.match(weak, /Scale supported by the supplied figures: No/);
  assert.match(result('Activation 80%; NPS 50', { target_market: 'ites' }), /Not applicable to this business model/);
});

test('Measured blockers are separate from missing evidence and use example thresholds', () => {
  for (const signal of ['CAC payback 30 months', '30% very disappointed']) {
    const answer = result(scaleEvidence + '; ' + signal);
    compare(answer, 'Do not scale yet');
    assert.match(answer, /thresholds are example defaults/);
    assert.match(answer, /## Priority Actions\s+1\. (?:PAYBACK|SURVEY):/);
    assert.doesNotMatch(answer, /No priority action was triggered/);
  }
  const early = result('NPS 65');
  assert.match(early, /Supplied figures \| Withheld/);
  assert.match(early, /CAC payback not given\. Growth not given\. Paid channel share/);
  assert.match(early, /MISSING: retention rate/);
  assert.doesNotMatch(early, /NOT PROVIDED \| 0\/10/);
});

test('Scale requires confirmed paying customers and comparable payback evidence', () => {
  for (const count of ['120 customers on free trials', '120 customers is our target',
    '120 paying customers is our goal', '120 customers', '120 customers of whom 12 pay']) {
    compare(result(scaleEvidence.replace('120 paying customers', count)), 'Too early to call');
  }
  for (const metrics of ['CAC payback 30', 'CAC 30000; ARR 1000000', 'CAC INR 30000; ARR USD 1000000']) {
    const text = result(scaleEvidence + '; ' + metrics);
    assert.match(text, /^# Too early to call/);
    assert.match(text, /Supply CAC/);
    assert.doesNotMatch(text, /43\.2 months/);
  }
});

test('Customer labels, paid status and conflicting totals retain separate meanings', () => {
  const evidence = '; GRR 94%; NRR 103%; NPS 58';
  for (const label of ['Customers: 12', 'No. of customers - 12', 'Logos: 12', 'twelve clients']) {
    const answer = result(label + evidence);
    compare(answer, 'Too early to call');
    assert.match(answer, /Customer count read: 12\./);
    assert.doesNotMatch(answer, /Unread figures.*12/);
  }
  compare(result('Paying customers: 30' + evidence), 'Scale');
  compare(result('Paying customers: 29' + evidence), 'Too early to call');
  compare(result('Paying customers: 1,200' + evidence), 'Scale');
  compare(result('30 paid accounts' + evidence), 'Scale');
  compare(result('Paid customers: 120; 29 paying customers' + evidence), 'These two facts disagree');
  for (const invalid of ['Target: 100 paying customers', 'Customers: 60%', '100 trial customers',
    '100 paying customers next year', '100 paying customers surveyed', 'Paying customers: 60 months', '100 customers and 19 paying customers', '30.50 paying customers']) {
    compare(result(invalid + evidence), 'Too early to call');
  }
  const product = result('NPS 58' + evidence, {product:'A billing tool with 12 customers'});
  assert.match(product, /Customer count read: 12\./);
});

test('A critical dimension still blocks scale despite strong retention and a paid cohort', () => {
  const answer = result('120 paying customers; NPS -70; GRR 94%; NRR 105%');
  compare(answer, 'Do not scale yet');
  assert.match(answer, /\| NPS Score \| -70%? \| .+CRITICAL/);
  assert.match(answer, /NPS: Read the detractors/);
});

test('Missing figures and churn periods use the live display statuses', () => {
  const text = result('Churn: 2%; NPS 50');
  assert.match(text, /\| Churn \(period not supplied\) \| 2% \| Not scored \| [^\n]+Not scored: period needed \|/);
  assert.match(text, /\| Activation Rate \| NOT PROVIDED \| Not scored \| [^\n]+Not given \|/);
  assert.doesNotMatch(text, /NOT PROVIDED \| 0\/10|\| MISSING \|/);
});
