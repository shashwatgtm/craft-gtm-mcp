import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import { LEGACY_PANEL_ADDRESSES } from '../dist/legacy-panel-addresses.js';
import { WIDGETS } from '../dist/widget-registry.js';
import { connect } from './hardening-20261224/harness.mjs';

const names = Object.keys(WIDGETS);
const fixed = name => `ui://helix/${name}/v1.html`;
let hash;
do {
  hash = randomBytes(6).toString('hex');
} while (LEGACY_PANEL_ADDRESSES.some(({ uri }) => uri.startsWith(`ui://helix-wave3-${hash}/`)));
const prefix = `ui://helix-wave3-${hash}`;

for (const profile of ['current', 'slice', 'wave']) {
  test(`${profile} reads cached Wave 3 panels without advertising their addresses`, async t => {
    const { client } = await connect(profile);
    const before = await client.listResources();
    const expected = ['ui://helix/results/v1.html'];
    if (profile === 'wave') expected.push(...names.map(fixed));
    assert.equal(before.resources.length, expected.length);
    assert.deepEqual(before.resources.map(r => r.uri).sort(), expected.sort());

    for (const name of names) {
      await t.test(`${profile} resolves a fresh Wave 3 hash for ${name}`, async () => {
        const { contents: [panel] } = await client.readResource({ uri: fixed(name) });
        const uri = `${prefix}/${name}.html`;
        assert.deepEqual(await client.readResource({ uri }), { contents: [{ ...panel, uri }] });
      });
    }
    assert.deepEqual(await client.listResources(), before);
  });
}

test('invalid Wave 3 addresses return the normal unknown resource error', async t => {
  const { client } = await connect('current');
  const file = `${names[0]}.html`;
  const cases = {
    '11 hex digits': `ui://helix-wave3-${hash.slice(1)}/${file}`,
    '13 hex digits': `${prefix}0/${file}`,
    'uppercase hex': `ui://helix-wave3-A${hash.slice(1)}/${file}`,
    'tool without a panel': `${prefix}/retention_playbook.html`,
    'inherited property': `${prefix}/constructor.html`,
    'Wave 2 prefix': `ui://helix-wave2-${hash}/${file}`,
    'path traversal': `${prefix}/draft/../${file}`,
    'extra path segment': `${prefix}/draft/${file}`,
    'query string': `${prefix}/${file}?v=1`,
    'fragment': `${prefix}/${file}#panel`,
  };
  for (const [label, uri] of Object.entries(cases)) {
    await t.test(`rejects Wave 3 address with ${label}`, async () => {
      await assert.rejects(() => client.readResource({ uri }), {
        code: -32602, message: /Unknown result resource$/,
      });
    });
  }
});
