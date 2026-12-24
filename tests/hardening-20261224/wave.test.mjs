import assert from 'node:assert/strict';
import test from 'node:test';
import { WIDGETS } from '../../dist/widget-registry.js';
import { reserveTools } from '../../dist/reserve-tools.js';
import { connect } from './harness.mjs';
import { inputs } from './fixtures.mjs';
import { matrix } from './matrix.mjs';
import { outputs } from './outputs.mjs';

const server = await connect('wave');
const reserve = reserveTools().map(t => t.name).sort();
const widgets = server.tools.filter(t => t.outputSchema);

test('wave adds only the two reserve tools and five registered widgets', async () => {
  assert.deepEqual(server.tools.map(t => t.name).sort(), Object.keys(inputs).sort());
  assert.deepEqual(reserve, ['event_portfolio_plan', 'gtm_motion_diagnostic']);
  const names = widgets.map(t => t.name).sort();
  assert.deepEqual(names, Object.keys(WIDGETS).sort());
  assert.deepEqual(names, ['craft_gtm_analyzer', ...reserve, 'launch_commander', 'partner_architect']);
  const { resources } = await server.client.listResources();
  assert.deepEqual(resources.map(r => r.uri).sort(),
    [...widgets.map(t => t._meta.ui.resourceUri), 'ui://helix/results/v1.html'].sort());
  assert.equal((await server.call('prompt_structure_check', {})).isError, true);
});

for (const tool of widgets) {
  if (reserve.includes(tool.name)) matrix(server, tool);
  outputs(server, tool, '.wave');
}
