import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/mcp.mjs';
import {generateCustomerInterviewKit} from '../dist/interview-kit.js';

test('Part 1d customer_interview_kit unstated model', async () => {
  const args = {
    interview_type: 'discovery',
    product_context: 'Invoice processing service for regional insurers; we think exception approvals are the bottleneck but have only two interviews.',
    target_persona: 'Accounts payable head',
  };
  // Check the underlying model inference separately from the public pricing rule.
  assert.match(generateCustomerInterviewKit(args), /Business model: not stated\. Tell us how you charge and the plan will adjust\./);
  const r = await handler(new Request('https://example.com/mcp', {
    method: 'POST',
    headers: {'content-type': 'application/json', accept: 'application/json, text/event-stream'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'customer_interview_kit', arguments: args}}),
  }));
  const data = await r.json();
  const text = data.result.content.filter(c => c.type === 'text').map(c => c.text).join('\n');
  assert.match(text, /Sector: read from your inputs as fintech/);
  assert.doesNotMatch(text, /Business model:|Tell us how you charge|Any priced offer below/);
  assert.doesNotMatch(text, /usual model in this sector|steps assume a software subscription/);
});
