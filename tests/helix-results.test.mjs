// Helix results view: additive metadata only. The tool contract and the answer text stay as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { parseHTML } from 'linkedom';
import { BUILD_PROFILE } from '../dist/build-profile.js';
import { WIDGET_ORIGIN } from '../dist/widget-origin.js';
import { resultsViewUri as URI, withAdditionalResultsViews } from './results-view-contract.mjs';

const TOOL = 'pmf_scorecard';
const ARGS = {"product":"Sample product: a spend management platform for mid market finance teams","target_market":"fintech","current_metrics":"MRR: $45K, Churn: 2%, NPS: 34, CAC: $900, LTV: $6500, Retention: 81%, Activation: 56%","time_in_market":"6_12_months","customer_feedback":"Customers like the setup speed; they struggle with reporting exports","your_sector":"fintech"};
const BAD = {"product":"Sample product","target_market":"not_a_market","current_metrics":"MRR: $10K"};
const newTools = new Set(['competitive_intel', ...(BUILD_PROFILE.profile === 'wave' ? [] : ['launch_commander'])]);
const liveTools = JSON.parse(readFileSync(new URL('../docs/live-tools-list-20261201.json', import.meta.url), 'utf8')).result.tools;
const examples = JSON.parse(readFileSync(new URL('./fixtures/round5-reader-cases.json', import.meta.url), 'utf8'));
const { default: handler } = await import(new URL('../netlify/functions/mcp.mjs', import.meta.url));
let id = 0;
async function rpc(method, params) {
  const response = await handler(new Request('https://local.invalid/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) }));
  const message = await response.json();
  assert.ok(!message.error, JSON.stringify(message.error));
  return message.result;
}
const text = (result) => result.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');

test('the live inventory and the shared result view links follow the build profile', async () => {
  const { tools } = await rpc('tools/list');
  const expected = withAdditionalResultsViews(liveTools, BUILD_PROFILE.profile);
  if (BUILD_PROFILE.profile === 'wave') {
    // The wave contract test checks its additional views. Compare the complete shared definitions here.
    const shared = tool => [TOOL, ...newTools].includes(tool.name);
    assert.deepEqual(tools.filter(shared), expected.filter(shared));
  } else {
    assert.deepEqual(tools, expected);
  }
  assert.deepEqual(
    tools.filter(tool => tool._meta?.ui?.resourceUri === URI).map(tool => tool.name).sort(),
    [TOOL, ...newTools].sort(),
  );
});

test('the view resource is listed once with Helix host metadata and a strict CSP whose hashes match the inline code', async () => {
  const { resources } = await rpc('resources/list');
  const listed = resources.filter((r) => r.uri === URI);
  assert.equal(listed.length, 1);
  assert.equal(listed[0].name, 'helix-results');
  const domain = BUILD_PROFILE.domainEnabled && WIDGET_ORIGIN ? WIDGET_ORIGIN : undefined;
  const meta = {
    ui: { prefersBorder: true, ...(domain ? { domain } : {}), csp: { connectDomains: [], resourceDomains: [], frameDomains: [] } },
    'openai/widgetDescription': 'Helix results view: the complete server answer in sections, with a copy control. It calculates nothing.',
    'openai/widgetPrefersBorder': true,
    ...(domain ? { 'openai/widgetDomain': domain } : {}),
    'openai/widgetCSP': { connect_domains: [], resource_domains: [], frame_domains: [] },
    'openai/ui': { availableDisplayModes: ['inline', 'fullscreen'] },
  };
  assert.deepEqual(listed[0]._meta, meta);
  const { contents } = await rpc('resources/read', { uri: URI });
  assert.equal(contents.length, 1);
  assert.equal(contents[0].mimeType, 'text/html;profile=mcp-app');
  assert.deepEqual(contents[0]._meta, meta);
  const html = contents[0].text;
  assert.doesNotMatch(html, /lane.?f|draft/i);
  const hash = (s) => createHash('sha256').update(s, 'utf8').digest('base64');
  const script = /<script>([\s\S]*)<\/script>/.exec(html)[1], style = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
  assert.match(html, new RegExp(`default-src 'none'; script-src 'sha256-${hash(script).replace(/[+/]/g, '\\$&')}'; style-src 'sha256-${hash(style).replace(/[+/]/g, '\\$&')}'`));
});

test('resource discovery lists no templates and keeps the fixed results view available', async () => {
  // The view has a fixed URI and no variables, so template discovery has zero entries.
  assert.deepEqual(await rpc('resources/templates/list'), { resourceTemplates: [] });
  // An explicitly empty parameter object is the same request.
  assert.deepEqual(await rpc('resources/templates/list', {}), { resourceTemplates: [] });
  // Listing again after a fixed-resource read still exposes no template.
  const widget = await rpc('resources/read', { uri: URI });
  assert.equal(widget.contents[0].uri, URI);
  assert.deepEqual(await rpc('resources/templates/list'), { resourceTemplates: [] });
});

test('a successful answer keeps its text and gains a deterministic view that carries the text once', async () => {
  const first = await rpc('tools/call', { name: TOOL, arguments: ARGS });
  const second = await rpc('tools/call', { name: TOOL, arguments: ARGS });
  assert.ok(!first.isError);
  assert.deepEqual(Object.keys(first._meta), ['helixResults']);
  assert.equal(first._meta.helixResults.text, text(first));
  assert.equal(first._meta.helixResults.tool, TOOL);
  assert.equal(first._meta.helixResults.sections, undefined);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
});

test('an input error answer carries no view', async () => {
  const result = await rpc('tools/call', { name: TOOL, arguments: BAD });
  assert.equal(result.isError, true);
  assert.equal(result._meta?.helixResults, undefined);
});

for (const name of newTools) {
  test(`${name} advertises a view that renders the final server answer without input controls`, async () => {
    const { tools } = await rpc('tools/list');
    const tool = tools.find(tool => tool.name === name);
    assert.equal(tool._meta.ui.resourceUri, URI);
    assert.equal(tool._meta['openai/outputTemplate'], URI);

    const { args } = examples.find(example => example.tool === name);
    const answer = await rpc('tools/call', { name, arguments: args });
    assert.ok(!answer.isError);
    assert.equal(answer._meta.helixResults.tool, name);
    assert.equal(answer._meta.helixResults.text, text(answer));

    const { contents: [{ text: html }] } = await rpc('resources/read', { uri: URI });
    const { window, document } = parseHTML(html);
    window.parent = window;
    window.openai = { toolResponseMetadata: answer._meta };
    runInNewContext(/<script>([\s\S]+)<\/script>/.exec(html)[1], { window, document });
    assert.equal(document.getElementById('title').textContent, answer._meta.helixResults.title);
    assert.ok(document.querySelector('#result section h2'));
    assert.equal(document.getElementById('full').textContent, text(answer));
    assert.ok(document.getElementById('role-controls').hidden);
    assert.ok(!document.getElementById('controls').hidden);
    assert.equal(document.querySelectorAll('form, input, textarea').length, 0);

    const error = await rpc('tools/call', { name, arguments: {} });
    assert.equal(error.isError, true);
    assert.equal(error._meta?.helixResults, undefined);
  });
}

test('the December 12 inventory contains only the two approved additions to the December 1 inventory', async () => {
  const snapshot = JSON.parse(readFileSync(new URL('../docs/live-tools-list-20261212.json', import.meta.url), 'utf8'));
  assert.deepEqual(snapshot.result, { tools: withAdditionalResultsViews(liveTools) });
  if (BUILD_PROFILE.profile === 'current') assert.deepEqual(await rpc('tools/list'), snapshot.result);
});

test('the shared view replaces an earlier tool answer and copies only the current text', async () => {
  const { contents: [{ text: html }] } = await rpc('resources/read', { uri: URI });
  const { window, document } = parseHTML(html);
  window.parent = window;
  const copies = [];
  const navigator = { clipboard: { writeText: async value => copies.push(value) } };
  runInNewContext(/<script>([\s\S]+)<\/script>/.exec(html)[1], { window, document, navigator });
  const deliver = result => window.dispatchEvent(new window.CustomEvent('openai:set_globals', {
    detail: { globals: { toolOutput: result.structuredContent, toolResponseMetadata: result._meta } },
  }));
  for (const name of [TOOL, ...newTools]) {
    const { args } = examples.find(example => example.tool === name);
    const response = await rpc('tools/call', { name, arguments: args });
    assert.ok(!response.isError);
    deliver(response);
    assert.equal(document.getElementById('title').textContent, response._meta.helixResults.title);
    assert.equal(document.getElementById('full').textContent, text(response));
    document.getElementById('copy').click();
    assert.deepEqual(copies.splice(0), [text(response)]);
  }
  const error = await rpc('tools/call', { name: 'competitive_intel', arguments: {} });
  assert.equal(error.isError, true);
  deliver(error);
  assert.equal(document.getElementById('full').textContent, '');
  document.getElementById('copy').click();
  assert.deepEqual(copies, []);
});
