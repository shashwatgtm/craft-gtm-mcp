import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import handler from '../netlify/functions/mcp.mjs';
import { caseArgs, rpc, seedCases, verticalCases } from './p1-regions-cases.mjs';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
// The synced base already includes the template and priority changes. The 60
// response digests cover the old controls with the live region question, pricing
// scope, churn calculations, missing scores, conflict rule and result views.
const baseline = fixture('backlog-output-baseline.json');
const hash = (result) => createHash('sha256').update(JSON.stringify(result)).digest('hex');
const targetTools = ['partner_architect', 'crisis_planner', 'pmf_scorecard'];
const untouched = seedCases.filter(({ tool }) => !targetTools.includes(tool));
const { _note, ...segment } = fixture('segment-check/guide-29-inputs.json');
const nonTargetCases = untouched.flatMap((entry) => verticalCases.map(([sector, product]) => ({
  key: `${entry.tool}/${sector}`, tool: entry.tool, args: caseArgs(entry, sector, product),
})));
nonTargetCases.push({ key: 'segment_and_seat_cut_check', tool: 'segment_and_seat_cut_check', args: segment });

// Request 23 supersedes the three PMF responses from request 16. Keep the
// historical controls and verify their complete new responses against the
// independent request 23 build, including the one point conflict threshold.
const scorecardResponses = {
  'pmf_scorecard/healthy': 'cbd446bf49edb124d1981fc70bd1d282a477b981dedd7efe6b5cfb997a39c4f7',
  'pmf_scorecard/missing': 'd689a99410c069c8026b3d964cd29459ac155d094c039c60fa638b94884df032',
  'pmf_scorecard/only weak metric': '6717eb1ddb2312c02c7d39bda257c78e72663c80dbc40409ab1c9817e0d24b19',
};
// Request 17 withholds spending guidance for these nine cases. The controls
// were verified on 0d5d238c against the original customer rows and fees.
const paidResponses = {
  "scale_paid_check/logistics-tech": "c6788efbc8777d7a16372fd0cd0c1365473f206da886b4a93a0fe3a117835ddb",
  "scale_paid_check/fintech": "450a6efa772be3517a676bbc8bba36bb100edd817bc6d978329208e835412361",
  "scale_paid_check/saas": "eceae47981a8a48895fd3bb5d70ea47b1fb6f7d8da93e869315915f0f74f3127",
  "scale_paid_check/vertical-saas": "be69016afd71dec358781d62af083cfe1d41cee698255af4b45c2322aafe1213",
  "scale_paid_check/ai-native": "bfcfd9b29875080b38d847fa5123c7108bcff089d1d97dd396b3f74ab08d720b",
  "scale_paid_check/ites": "ba89c7060f47397ecb59c2896703096a373b030772f4cf536d81a827c6d84db5",
  "scale_paid_check/telecom": "6aba3280a81a43fd3a148cdfa8e4f50827d38d4198f5e2889d42780e642c3fde",
  "scale_paid_check/software": "5954c375a11a7cd1d02f122246fd8fcdfb0337b1b91e64232134f6fe1f044d63",
  "scale_paid_check/cybersecurity": "050a0a9943296611f7ffc14408b3bc0400df4ba6a9e824ccc8d6bac9c9c3b119"
};
const cases = [...nonTargetCases, ...baseline.controls];
assert.equal(cases.length, 60);
assert.deepEqual(cases.map(c => c.key).sort(), Object.keys(baseline.responses).sort());

for (const { key, tool, args } of cases) {
  const contract = tool === 'pmf_scorecard' ? 'request 23' : tool === 'scale_paid_check' ? 'request 17' : 'the synced base';
  test(`${key} returns the same MCP result bytes as ${contract}`, async () => {
    const result = await rpc(handler, 'tools/call', { name: tool, arguments: args });
    assert.equal(result.isError ?? false, false);
    if (tool === 'pmf_scorecard') {
      const answer = result.content[0].text;
      assert.match(answer, /\| Supplied figures \| Withheld \|/);
      if (key === 'pmf_scorecard/missing') {
        assert.match(answer, /## Too early to call/);
        assert.match(answer, /1\. RETENTION: not given/);
      } else {
        const retained = (100 * (1 - 0.005) ** 12).toFixed(1);
        assert.match(answer, /## These two facts disagree/);
        assert.ok(answer.includes(`${retained}% yearly customer retention`));
        assert.ok(answer.includes(key === 'pmf_scorecard/healthy' ? 'you gave 98%' : 'you gave 82%'));
      }
      assert.equal(hash(result), scorecardResponses[key], key);
    } else if (tool === 'scale_paid_check') {
      const c = result.structuredContent;
      assert.equal(c.window.kept, 4);
      assert.equal(c.window.base, 5);
      assert.equal(c.money.whole_base.payback_months, 8);
      assert.equal(c.stop_line, null);
      assert.equal(c.payback_line_months, null);
      assert.equal(c.stop_rule.base_verdict, 'NO_VERDICT');
      assert.ok(c.groups.every(group => group.verdict === 'NO_VERDICT'));
      assert.match(result.content[0].text, /MISSING: stop line/);
      assert.match(result.content[0].text, /MISSING: payback line months/);
      assert.equal(hash(result), paidResponses[key], key);
    } else {
      assert.equal(hash(result), baseline.responses[key], baseline.base_commit);
    }
  });
}

test('the complete MCP tool inventory and server version match the synced base', async () => {
  const inventory = await rpc(handler, 'tools/list');
  assert.equal(hash(inventory), baseline.tools_list, baseline.base_commit);
  const response = await rpc(handler, 'initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'backlog-regression', version: '1.0' },
  });
  assert.equal(response.serverInfo.version, baseline.server_version);
});
