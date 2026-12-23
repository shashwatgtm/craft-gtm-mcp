import { after } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { BUILD_PROFILE } from '../../dist/build-profile.js';

// Node runs each test file in a separate process. Select the profile before
// the server modules evaluate their registries. Never rewrite the build.
export async function connect(profile) {
  Object.assign(BUILD_PROFILE, { profile, payload: 'meta' });
  const { createServer } = await import('../../dist/server.js');
  const server = createServer();
  const client = new Client({ name: 'local-contracts', version: '1' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  after(async () => { await client.close(); await server.close(); });
  const { tools } = await client.listTools();
  return {
    client, tools,
    call: (name, args) => client.callTool({ name, arguments: structuredClone(args) }),
  };
}
