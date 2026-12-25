import test from 'node:test';
import assert from 'node:assert/strict';
import { list } from './helpers/numbers.mjs';

test('QA26 metric rows and company names describe the required input', async () => {
  const tools = await list();
  for (const tool of tools.filter(t => ['crisis_planner','partner_architect'].includes(t.name)))
    assert.doesNotMatch(tool.inputSchema.properties.company.description, /invoice review/);
  const metrics = tools.find(t => t.name === 'scale_paid_check').inputSchema.properties.metrics;
  assert.doesNotMatch(JSON.stringify(metrics), /anonymous manufacturer/);
  assert.match(metrics.items.properties.value.description, /unit|percent/i);
});
test('QA26 numeric hints and composite examples contain no invented amounts, dates or counts', async () => {
  function check(schema) {
    const hint = schema.description ?? '';
    if (schema.type === 'number') assert.match(hint, /JSON number/);
    assert.doesNotMatch(hint, /(?:for example|example:|e\.g\.)[^.]*\d|default 0.80|default 12|\$36,000/i);
    Object.values(schema.properties ?? {}).forEach(check);
    if (schema.items) check(schema.items);
  }
  for (const tool of (await list()).slice(0,10)) check(tool.inputSchema);
});
