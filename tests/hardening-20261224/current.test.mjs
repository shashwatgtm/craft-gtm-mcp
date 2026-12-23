import assert from 'node:assert/strict';
import test from 'node:test';
import { connect } from './harness.mjs';
import { matrix } from './matrix.mjs';
import { outputs } from './outputs.mjs';
import { inputs } from './fixtures.mjs';

const server = await connect('current');

test('current tools and widget bindings match the inventory', async () => {
  const names = server.tools.map(t => t.name).sort();
  assert.deepEqual(names, Object.keys(inputs).slice(0, 10).sort());
  assert.deepEqual(server.tools.filter(t => t.outputSchema), []);
  assert.deepEqual(server.tools.filter(t => t._meta?.ui).map(t => t.name).sort(),
    ['competitive_intel', 'launch_commander', 'pmf_scorecard']);
  const { resources } = await server.client.listResources();
  assert.deepEqual(resources.map(r => r.uri), ['ui://helix/results/v1.html']);
});

for (const tool of server.tools) {
  matrix(server, tool);
  outputs(server, tool);
  if (tool.name === 'segment_and_seat_cut_check') outputs(server, tool, '.waiting', { ...inputs[tool.name], confirmed: {} });
  if (tool.name === 'retention_playbook') outputs(server, tool, '.discovery', { ...inputs[tool.name], churn_reasons: undefined });
}
