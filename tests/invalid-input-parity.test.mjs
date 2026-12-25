import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import test, { before, after } from 'node:test';
import { invalidCases } from './helpers/invalid-input-cases.mjs';

// SHA256 of the entire UTF8 result on the wire. A string is the live digest.
// Exceptions retain both digests and the specific commits for that one case.
const baseline = JSON.parse(readFileSync(new URL('./fixtures/invalid-input-parity.json', import.meta.url)));
const server = spawn(process.execPath, ['dist/index.js'], {
  cwd: new URL('..', import.meta.url), stdio: ['pipe', 'pipe', 'inherit'],
});
const replies = createInterface({ input: server.stdout })[Symbol.asyncIterator]();
let id = 0;
function send(message) {
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
}
async function rpc(method, params) {
  send({ id: ++id, method, params });
  const { value } = await replies.next();
  const message = JSON.parse(value);
  assert.equal(message.id, id);
  assert.equal(message.error, undefined);
  assert.ok(value.includes('"result":' + JSON.stringify(message.result)));
  return message.result;
}

let tools;
after(() => server.kill());
before(async () => {
  assert.equal(baseline.live, 'e8a691d3db218bc2ee81a7acbd77a9c62dd359cf');
  await rpc('initialize', {
    protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'invalid-parity', version: '1' },
  });
  send({ method: 'notifications/initialized' });
  ({ tools } = await rpc('tools/list', {}));
  assert.equal(tools.length, 10);
  assert.deepEqual(tools.map(t => t.name).sort(), Object.keys(baseline.cases).sort());
});

for (const [name, pins] of Object.entries(baseline.cases)) {
  test(name + ' invalid input parity with e8a691d3 over stdio', async () => {
    const cases = [...invalidCases(tools.find(t => t.name === name))];
    assert.deepEqual(cases.map(([label]) => label).sort(), Object.keys(pins).sort());
    for (const [label, args] of cases) {
      const pin = pins[label];
      if (typeof pin !== 'string') {
        assert.match(pin.live, /^[a-f0-9]{64}$/);
        assert.notEqual(pin.live, pin.expected);
        assert.ok(pin.commits.length > 0);
        for (const sha of pin.commits) assert.ok(baseline.commits[sha].startsWith(sha));
      }
      const result = await rpc('tools/call', { name, arguments: args });
      const actual = createHash('sha256').update(JSON.stringify(result)).digest('hex');
      assert.equal(actual, typeof pin === 'string' ? pin : pin.expected, name + ' ' + label);
    }
  });
}
