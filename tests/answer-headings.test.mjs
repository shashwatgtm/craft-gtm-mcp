import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generateLaunchCommander } from '../dist/launch-commander.js';
import { callReserveTool } from '../dist/reserve-tools.js';

test('Monitor metrics starts in the first week after a major release', () => {
  const plan = generateLaunchCommander({
    product_feature: 'Workflow for hotel booking exceptions',
    target_segments: 'Hotel operations teams',
    launch_type: 'major_release',
    your_sector: 'vertical_saas',
    goals: 'We do not need five qualified pilot commitments; the launch outcome is still undecided',
  });
  const phase = plan.split('### Post-Launch\n')[1]?.split('\n##')[0];
  assert.ok(phase);
  assert.match(phase, /^\*\*Weeks 1 to 4 after launch\*\*/);
  assert.match(phase, /^- \*\*Monitor metrics\*\* \([^,\n]+, 1 week after launch\):/m);
});

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/wave2-widgets.json', import.meta.url)));
for (const [name, heading, evidence] of [
  ['gtm_motion_diagnostic', 'Warnings and missing inputs', 'Missing: measured NRR percent'],
  ['event_portfolio_plan', 'Missing inputs', 'User to add: Own event contacts per event'],
]) {
  test(name + ' shows ' + heading + ' only when populated', () => {
    for (const variant of ['normal', 'weak']) {
      const answer = callReserveTool(name, fixtures[name][variant]);
      assert.ok(!answer.isError);
      const text = answer.content[0].text;
      const expected = variant === 'weak' ? 1 : 0;
      const sections = answer.structuredContent.report.sections.filter(s => s.heading === heading);
      assert.equal(text.split('\n').filter(line => line === '## ' + heading).length, expected);
      assert.equal(sections.length, expected);
      if (expected) {
        assert.ok(sections[0].body.includes(evidence));
        assert.ok(text.split('## ' + heading + '\n')[1].split('\n## ')[0].includes(evidence));
      }
      if (name === 'gtm_motion_diagnostic') {
        assert.match(text, /## Existing work to review\n\nNone supplied\n/);
      }
    }
  });
}
