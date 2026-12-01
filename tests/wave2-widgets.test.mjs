import {BUILD_PROFILE} from '../dist/build-profile.js';
import test from 'node:test';import assert from 'node:assert/strict';import {parseSections,splitRow,widgetPayload} from '../dist/widget-model.js';import {WIDGET_HTML} from '../dist/widget-document.js';import {WIDGETS} from '../dist/widget-registry.js';
// Result widget (branch feat/widgets-20261105) adds one resource of its own, tested in helix-results.test.mjs.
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
    for (const name of waveNames) {
      const tool = tools.find(tool => tool.name === name);
      assert.ok(tool, name);
      assert.match(tool._meta.ui.resourceUri, new RegExp(`^ui://helix-wave3-[a-f0-9]{12}/${name}[.]html$`));
      const { contents: [widget] } = await client.readResource({uri: tool._meta.ui.resourceUri});
      assert.equal(widget.mimeType, 'text/html;profile=mcp-app');
      assert.equal(widget.text, WIDGET_HTML);
      assert.deepEqual(widget._meta.ui.csp, {connectDomains: [], resourceDomains: []});
    }
    await assert.rejects(() => client.readResource({uri: 'ui://helix-wave2/unknown.html'}));
  } finally {
    await client.close();
    await server.close();
  }
});

import {createHash} from 'node:crypto';
test('embedded script and style match their declared CSP hashes',()=>{for(const tag of ['script','style']){const body=WIDGET_HTML.match(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>'))?.[1];assert.ok(body);const digest=createHash('sha256').update(body).digest('base64');assert.ok(WIDGET_HTML.includes(tag+"-src 'sha256-"+digest+"'"));}assert.match(WIDGET_HTML,/connect-src 'none'/);assert.match(WIDGET_HTML,/SIL OPEN FONT LICENSE/);});
