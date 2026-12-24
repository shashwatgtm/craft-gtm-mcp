import {BUILD_PROFILE} from '../dist/build-profile.js';
import test from 'node:test';import assert from 'node:assert/strict';import {parseSections,splitRow,widgetPayload} from '../dist/widget-model.js';import {WIDGET_HTML} from '../dist/widget-document.js';import {WIDGETS} from '../dist/widget-registry.js';
import { LEGACY_PANEL_ADDRESSES } from '../dist/legacy-panel-addresses.js';
import { readFileSync } from 'node:fs';
const HELIX_RESULTS_URI='ui://helix/results/v1.html';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
const entry=process.env.WAVE_SERVER_ENTRY||'server';const mod=await import(`../dist/${entry}.js`);const createServer=mod.createServer??mod.default?.createServer;
test('presentation parser retains text, tables, empty values and escaped pipes without recalculating',()=>{const text='# Review\nEvidence incomplete\n\n| Measure | Value |\n| --- | --- |\n| Retention | 40% |\n| Unknown | |\n| A\\|B | not supplied |\n';const p=widgetPayload('test','Test result',text);assert.equal(p.plainText,text);assert.equal(p.sections[0].tables[0].rows[0][1],'40%');assert.equal(p.sections[0].tables[0].rows[1][1],'');assert.deepEqual(splitRow('| A\\|B | C |'),['A\\|B','C']);assert.doesNotMatch(JSON.stringify(p),/healthy|recommended|probability/);});
test('weak and hostile source results remain data with a visible complete fallback',()=>{const text='## Missing facts\nNo baseline supplied. <script>alert(1)</script>\n';const p=widgetPayload('x','Result',text);assert.equal(p.plainText,text);assert.match(p.sections[0].body,/<script>/);assert.doesNotMatch(WIDGET_HTML,/innerHTML|eval\(|localStorage|sessionStorage|document\.cookie|fetch\(/);assert.match(WIDGET_HTML,/textContent/);assert.match(WIDGET_HTML,/event\.source\s*!==\s*window\.parent/);assert.match(WIDGET_HTML,/ui\/notifications\/tool-result/);assert.match(WIDGET_HTML,/ui\/initialize/);assert.match(WIDGET_HTML,/word-break:\s*normal/);});
test('metadata and resources over local MCP preserve current and wave widgets', async () => {
  const server = createServer();
  const client = new Client({name: 'wave-widget-test', version: 'test'});
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  try {
    const { tools } = await client.listTools();
    const { resources } = await client.listResources();
    assert.deepEqual(await client.listResourceTemplates(), {resourceTemplates: []});
    const waveNames = BUILD_PROFILE.profile === 'wave' ? Object.keys(WIDGETS) : [];
    const sharedNames = ['pmf_scorecard', 'competitive_intel'];
    if (BUILD_PROFILE.profile !== 'wave') sharedNames.push('launch_commander');
    assert.deepEqual(
      tools.filter(tool => tool._meta?.ui?.resourceUri === HELIX_RESULTS_URI).map(tool => tool.name).sort(),
      sharedNames.sort(),
    );
    assert.equal(resources.filter(resource => resource.uri === HELIX_RESULTS_URI).length, 1);
    assert.equal(resources.length, waveNames.length + 1);
    const expected = new Map(sharedNames.map(name => [name, HELIX_RESULTS_URI]));
    for (const name of waveNames) expected.set(name, `ui://helix/${name}/v1.html`);
    assert.deepEqual(resources.map(r => r.uri).sort(), [...new Set(expected.values())].sort());
    for (const {name, _meta} of tools) {
      assert.equal(_meta?.ui?.resourceUri, expected.get(name), name);
      assert.equal(_meta?.['openai/outputTemplate'], expected.get(name), name);
    }
    for (const name of expected.keys()) assert.ok(tools.some(t => t.name === name), name);
    const shared = await client.readResource({uri: HELIX_RESULTS_URI});
    assert.equal(shared.contents[0].uri, HELIX_RESULTS_URI);
    for (const [name, title] of Object.entries(WIDGETS)) {
      const uri = `ui://helix/${name}/v1.html`;
      const { contents: [widget] } = await client.readResource({uri});
      assert.equal(widget.uri, uri);
      assert.equal(widget.mimeType, 'text/html;profile=mcp-app');
      assert.equal(widget.text, WIDGET_HTML);
      assert.equal(widget._meta['openai/widgetDescription'], title + ' result with source text and table views.');
      assert.deepEqual(widget._meta.ui.csp, {connectDomains: [], resourceDomains: []});
    }
    for (const {uri, name} of LEGACY_PANEL_ADDRESSES) {
      const fixed = await client.readResource({uri: `ui://helix/${name}/v1.html`});
      assert.deepEqual(await client.readResource({uri}), {contents: [{...fixed.contents[0], uri}]});
    }
    for (const uri of [
      'ui://helix-wave2/unknown.html',
      'ui://helix/unknown/v1.html',
      'ui://helix-wave3-cda89208e55a/unknown.html',
      LEGACY_PANEL_ADDRESSES[0].uri + '?suffix',
    ]) await assert.rejects(() => client.readResource({uri}), {code: -32602});
  } finally {
    await client.close();
    await server.close();
  }
});

test('every wave address recorded in the release check remains a permanent alias', () => {
  const fixture = new URL('./fixtures/legacy-panel-addresses-20261223.json', import.meta.url);
  const {addresses} = JSON.parse(readFileSync(fixture, 'utf8'));
  assert.equal(addresses.length, 5);
  for (const uri of addresses) assert.match(uri, /^ui:\/\/helix-wave3-[a-f0-9]{12}\/\w+\.html$/);
  const recorded = new Set(addresses);
  assert.equal(recorded.size, 5);
  const aliases = new Set(LEGACY_PANEL_ADDRESSES.map(alias => alias.uri));
  assert.equal(aliases.size, LEGACY_PANEL_ADDRESSES.length);
  for (const uri of recorded) assert.ok(aliases.has(uri), uri);
  for (const {uri, name} of LEGACY_PANEL_ADDRESSES) assert.ok(uri.endsWith('/' + name + '.html'), uri);
});

import {createHash} from 'node:crypto';
test('embedded script and style match their declared CSP hashes',()=>{for(const tag of ['script','style']){const body=WIDGET_HTML.match(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>'))?.[1];assert.ok(body);const digest=createHash('sha256').update(body).digest('base64');assert.ok(WIDGET_HTML.includes(tag+"-src 'sha256-"+digest+"'"));}assert.match(WIDGET_HTML,/connect-src 'none'/);assert.match(WIDGET_HTML,/SIL OPEN FONT LICENSE/);});
