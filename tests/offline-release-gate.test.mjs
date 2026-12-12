import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

// The release script is a separate command. Exercise it even in a clean checkout.
// A configured release folder must pass all private checks, including file presence.
test('the private release gate requires all its fixtures', () => {
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const result = spawnSync(process.execPath, ['scripts/test-in-field.mjs'], {
    cwd: new URL('../', import.meta.url), env, encoding: 'utf8',
  });
  assert.ifError(result.error);
  if (env.HELIX_WORK || env.HELIX_POOL_DIR) {
    assert.equal(result.status, 0, 'Private release checks failed');
  } else {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Missing fixtures fail this release gate/);
  }
});
