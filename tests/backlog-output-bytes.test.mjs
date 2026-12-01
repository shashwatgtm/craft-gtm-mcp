import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import handler from '../netlify/functions/mcp.mjs';
import { caseArgs, rpc, seedCases, verticalCases } from './p1-regions-cases.mjs';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
const baseline = fixture('backlog-output-baseline.json');
const hash = (result) => createHash('sha256').update(JSON.stringify(result)).digest('hex');
const changedTools = ['partner_architect', 'crisis_planner', 'pmf_scorecard'];
const untouched = seedCases.filter(({ tool }) => !changedTools.includes(tool));
const { _note, ...segment } = fixture('segment-check/guide-29-inputs.json');
const nonTargetCases = untouched.flatMap((entry) => verticalCases.map(([sector, product]) => ({
  key: `${entry.tool}/${sector}`, tool: entry.tool, args: caseArgs(entry, sector, product),
})));
nonTargetCases.push({ key: 'segment_and_seat_cut_check', tool: 'segment_and_seat_cut_check', args: segment });

for (const { key, tool, args } of [...nonTargetCases, ...baseline.controls]) {
  test(`${key} returns the same MCP result bytes as the backlog base`, async () => {
    const result = await rpc(handler, 'tools/call', { name: tool, arguments: args });
    assert.equal(result.isError ?? false, false);
    assert.equal(hash(result), baseline.responses[key], baseline.base_commit);
  });
}

test('the complete MCP tool inventory and server version match the backlog base', async () => {
  const inventory = await rpc(handler, 'tools/list');
  assert.equal(hash(inventory), baseline.tools_list, baseline.base_commit);
  const response = await rpc(handler, 'initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'backlog-regression', version: '1.0' },
  });
  assert.equal(response.serverInfo.version, baseline.server_version);
});
