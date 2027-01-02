import assert from 'node:assert/strict';
import test from 'node:test';
import { generateLaunchCommander } from '../dist/launch-commander.js';
import { inputs } from './hardening-20261224/fixtures.mjs';

for (const [launch_type, phase, task, range, firstWeek, firstDay] of [
  ['feature_launch', 'Follow-up', 'Adoption tracking', '1 to 2', '1 week', '2026-12-02'],
  ['beta_launch', 'Close', 'Synthesize feedback', '3 to 4', '3 weeks', '2026-12-16'],
  ['market_expansion', 'Scale', 'Performance optimization', '1 to 6', '1 week', '2026-12-02'],
]) {
  test(launch_type + ' schedules ' + task + ' in the first week of ' + phase, () => {
    const { launch_date, ...seed } = inputs.launch_commander;
    const plan = date => {
      const text = generateLaunchCommander({ ...seed, launch_type, ...date });
      const section = text.split('### ' + phase + '\n')[1]?.split('\n##')[0];
      assert.ok(section, phase);
      return section;
    };

    const dated = plan({ launch_date });
    assert.ok(dated.startsWith('**' + firstDay + ' to '));
    assert.ok(dated.includes('**' + task + '** (Team, due ' + firstDay + '):'));

    for (const date of [{}, { launch_date: 'not a date' }, { launch_date: '2026-02-30' }]) {
      const relative = plan(date);
      assert.ok(relative.startsWith('**Weeks ' + range + ' after launch**'));
      const row = relative.split('\n').find(line => line.startsWith('- **' + task + '**'));
      assert.ok(row?.includes('(Team, ' + firstWeek + ' after launch):'), row);
    }
  });
}
