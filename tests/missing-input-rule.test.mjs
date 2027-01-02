import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, mock, test } from 'node:test';
import handle from '../netlify/functions/mcp.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const cases = read('./fixtures/missing-input-cases.json');
const live = read('../docs/live-tools-list-20261201.json');
const now = Date.UTC(2026, 10, 16, 12);
let requestId = 0;

async function rpc(method, params = {}) {
  const id = ++requestId;
  const response = await handle(new Request('https://offline.invalid/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  }));
  assert.equal(response.status, 200);
  const message = await response.json();
  assert.equal(message.id, id);
  assert.equal(message.error, undefined);
  return message.result;
}

const call = (name, args) => rpc('tools/call', { name, arguments: args });
const answer = result => result.content.filter(part => part.type === 'text').map(part => part.text).join('\n');
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const definitions = tools => tools.map(({ name, description, inputSchema, outputSchema }) => ({ name, description, inputSchema, outputSchema }));

before(() => mock.timers.enable({ apis: ['Date'], now }));
after(() => mock.timers.reset());

const baseline = read('./fixtures/missing-input-baseline.json');
test('the live tool inventory and schema bytes match the base', async () => {
  const { tools } = await rpc('tools/list');
  const expected = live.result.tools.map(tool => tool.name).sort();
  assert.deepEqual(tools.map(tool => tool.name).sort(), expected);
  assert.deepEqual(cases.map(testCase => testCase.tool).sort(), expected);
  assert.equal(digest(definitions(tools)), baseline.definitions);
  const initialize = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'regression', version: '1' } });
  assert.deepEqual(initialize.serverInfo, baseline.serverInfo);
});

for (const { tool, args, field, label, blank } of cases) {
  test(tool + ' preserves the bytes of a complete call', async () => {
    const result = await call(tool, args);
    assert.equal(result.isError, undefined, answer(result));
    // The 16 month LTV uses this power. V8 differs by one binary step
    // between Node 22.24 and 24.19. Select exactly one complete byte hash
    // from an independent probe, never from the response under test.
    let expected = baseline.answers[tool];
    if (tool === 'scale_paid_check' && Math.pow(0.9815765298737517, 16) === 0.7426542133780445) {
      assert.equal(expected, '6968cb24aae78d3755fcc29999ef5dc96244a16c38284d66c75a9a8c9353c05d');
      expected = 'cca37bf49bec747a63468e27696a40de8e006085238991959203550960357b79';
    }
    assert.equal(digest(result), expected, answer(result));
  });

  test(tool + ' names missing ' + field, async () => {
    const incomplete = structuredClone(args);
    const path = field.split('.');
    const holder = path.slice(0, -1).reduce((value, key) => value[key], incomplete);
    if (blank) holder[path.at(-1)] = '';
    else delete holder[path.at(-1)];
    const result = await call(tool, incomplete);
    assert.equal(result.isError, true, answer(result));
    assert.equal(result.structuredContent, undefined);
    const title = live.result.tools.find(t => t.name === tool).title;
    assert.equal(answer(result), `Missing required input for ${title}: ${label}. Provide it and call the tool again.`);
    assert.doesNotMatch(answer(result), /[\u2013\u2014]/u);
  });
}

test('the sweep PMF call has no score or stage when no measured dimension qualifies', async () => {
  const result = await call('pmf_scorecard', read('./fixtures/missing-input-sweep-case.json'));
  const text = answer(result);
  assert.match(text, /^MISSING: current metrics$/m);
  assert.doesNotMatch(text, /\b\d+(?:\.\d+)?\/10\b|Pre.PMF/);
});

test('weak observed retention comes first while unreported PMF metrics stay unscored', async () => {
  const result = await call('pmf_scorecard', {
    product: 'Invoice approval software for enterprise finance teams',
    target_market: 'enterprise_saas',
    business_model: 'saas',
    current_metrics: 'Annual logo retention: 82%',
  });
  const text = answer(result);
  assert.match(text, /## Priority Actions\n\n1\. RETENTION: Check the cohort and period,/);
  assert.match(text, /\| Logo Retention \| 82% \|/);
  assert.match(text, /^MISSING: churn rate$/m);
  assert.match(text, /^MISSING: NPS$/m);
  assert.match(text, /\| Churn \(period not supplied\) \| NOT PROVIDED \| Not scored \|/);
});

test('an omitted payback line does not decide whether to scale', async () => {
  const seed = cases.find(entry => entry.tool === 'scale_paid_check').args;
  const customers = Array.from({ length: 40 }, (_, index) => ({
    id: 'Customer' + index, signed: index % 2 ? '2025-04-01' : '2025-01-01',
    segment: 'subscription vendors', monthly_fee: 3000,
  }));
  const complete = { ...seed, customers };
  assert.ok((await call('scale_paid_check', complete)).structuredContent.groups.some(group => group.verdict === 'SCALE'));
  for (const field of ['payback_line_months', 'stop_line']) {
    const incomplete = { ...complete };
    delete incomplete[field];
    const result = await call('scale_paid_check', incomplete);
    assert.ok(answer(result).split('\n').includes('MISSING: ' + field.replace(/_/g, ' ')));
    assert.doesNotMatch(answer(result), /uses an example line/);
    assert.equal(result.structuredContent[field], null);
    assert.equal(result.structuredContent.echo.rows_used, customers.length);
    assert.ok(result.structuredContent.groups.every(group => group.verdict !== 'SCALE'));
  }
});

test('annual contract value asks for the amount and currency', async () => {
  const { missingInput } = await import('../dist/missing-input.js');
  assert.equal(missingInput('average_contract_value'), 'MISSING: annual contract value\nSupply the annual contract value and its currency.');
});

test('missing fields preserve the supplied gross and net retention and customer count', async () => {
  const text = answer(await call('pmf_scorecard', {
    product: 'Subscription software for invoice review',
    target_market: 'enterprise_saas',
    current_metrics: '15 paying customers, GRR 89%, NRR 96%',
  }));
  assert.match(text, /Customer count read: 15/);
  assert.match(text, /Gross Revenue Retention \| 89%/);
  assert.match(text, /Net Revenue Retention \| 96%[^\n]+BELOW 100%/);
  assert.doesNotMatch(text, /MISSING: retention rate/);
  assert.match(text, /MISSING: NPS/);
});

test('required fields in a list identify the exact entry and preserve zero as a supplied value', async () => {
  const seed = cases.find(entry => entry.tool === 'segment_and_seat_cut_check');
  const args = structuredClone(seed.args);
  args.segments[1].name = '   ';
  const result = await call(seed.tool, args);
  assert.equal(result.isError, true);
  assert.equal(answer(result), 'Missing required input. Supply the missing evidence before continuing.\n\n' +
    'Missing input: segments[1].name. These fields were not supplied. Provide the actual information before using the answer as fact.');
  assert.doesNotMatch(answer(result), /segments\[0\]/);
  const { requiredInputMessages } = await import('../dist/missing-input.js');
  const schema = { required: ['value', 'confirmed'], properties: { value: { type: 'number' }, confirmed: { type: 'boolean' } } };
  assert.deepEqual(requiredInputMessages({ value: 0, confirmed: false }, schema), []);
});

test('a count after its label blocks a fit verdict even with strong metrics', async () => {
  const result = await call('pmf_scorecard', {
    product: 'Invoice review software',
    target_market: 'enterprise_saas',
    current_metrics: 'Customers: 12. NRR 121%, monthly churn 0.5%, NPS 64, activation 80%, LTV:CAC 5x',
  });
  assert.match(answer(result), /Customer count read: 12\./);
  assert.match(answer(result), /^## Too early to call$/m);
  assert.match(answer(result), /\| Supplied figures \| Withheld \|/);
  assert.doesNotMatch(answer(result), /^## Scale$/m);
  assert.doesNotMatch(answer(result), /\| Yes \|/);
});
test('an incomplete spending decision cannot authorize a capped test for a small cohort', async () => {
  const seed = cases.find(entry => entry.tool === 'scale_paid_check');
  for (const omitted of [['stop_line'], ['payback_line_months'], ['stop_line', 'payback_line_months']]) {
    const args = structuredClone(seed.args);
    for (const field of omitted) delete args[field];
    const result = await call(seed.tool, args);
    const { groups, next_steps, money } = result.structuredContent;
    assert.equal(groups[0].kept, 4);
    assert.equal(groups[0].base, 5);
    assert.equal(groups[0].verdict, 'NO_VERDICT');
    assert.deepEqual(next_steps.capped_test_groups, []);
    assert.equal(money.whole_base.payback_months, 8);
    assert.doesNotMatch(answer(result), /start a capped test|uses example lines/);
  }
});
