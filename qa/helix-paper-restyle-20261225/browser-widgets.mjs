// Run through node --input-type=module from a checkout with a fresh dist.
import {readFileSync} from 'node:fs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
import {BUILD_PROFILE} from './dist/build-profile.js';
const profile = process.argv[2];
Object.assign(BUILD_PROFILE, {profile, payload:'meta'});
const {createServer} = await import('./dist/server.js');
const fixtures = name => JSON.parse(readFileSync('tests/fixtures/' + name + '.json'));
const args = new Map(fixtures('round5-reader-cases').map(c => [c.tool, c.args]));
const widgets = fixtures('wave2-widgets');
const server = createServer();
const client = new Client({name:'browser-check', version:'1'});
const [a,b] = InMemoryTransport.createLinkedPair();
await Promise.all([server.connect(a),client.connect(b)]);
try {
  const panels = {};
  for (const {name, _meta} of (await client.listTools()).tools) {
    const uri = _meta?.ui?.resourceUri;
    const shared = uri === 'ui://helix/results/v1.html';
    if (!uri || (shared && profile === 'wave')) continue;
    const {contents:[{text:html}]} = await client.readResource({uri});
    const result = await client.callTool({name,arguments:shared ? args.get(name) : widgets[name].normal});
    if (result.isError || !result._meta) throw Error('Missing fixture response for ' + name);
    const globals = {toolResponseMetadata:result._meta, toolOutput:result.structuredContent};
    panels[(shared ? 'results-' : 'wave-') + name.replaceAll('_','-')] = {uri, html, globals};
  }
  process.stdout.write(JSON.stringify(panels));
} finally {
  await client.close();
  await server.close();
}
