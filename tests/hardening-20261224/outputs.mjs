import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILD_PROFILE } from '../../dist/build-profile.js';
import { inputs } from './fixtures.mjs';
import { check, agreement } from './contracts.mjs';
import { render, snapshot } from './render.mjs';

function tamper(result, change, verify, pattern) {
  const copy = structuredClone(result);
  change(copy);
  assert.throws(() => verify(copy), pattern);
}

export function outputs(server, tool, variant = '', args = inputs[tool.name]) {
  const { name } = tool;
  const id = name + variant;
  test(id + ' result and text contract with negative controls', async () => {
    const result = await server.call(name, args);
    assert.ok(!result.isError);
    const verify = copy => check(tool, copy);
    verify(result);
    tamper(result, r => { r.content[0].type = 'image'; }, verify, /invalid MCP envelope/);
    tamper(result, r => { r.content[0].text = ' '; }, verify, /empty text/);
    tamper(result, r => { r.content[0].text = 'Unrelated answer'; }, verify, assert.AssertionError);
    tamper(result, r => { r.content[0].text += '\n    at run (local.js:1:2)'; }, verify, /internal/);
    tamper(result, r => { r._meta = { leak: '<script>probe()</script>' }; }, verify, /markup/);
    const match = copy => agreement(tool, copy, copy.content[0].text);
    if (tool.outputSchema) {
      tamper(result, r => { delete r.structuredContent.plainText; }, match, assert.AssertionError);
      tamper(result, r => { r.structuredContent.plainText += 'stale'; }, match, assert.AssertionError);
      tamper(result, r => { r._meta.sections.pop(); }, match, assert.AssertionError);
      if (name === 'event_portfolio_plan') {
        tamper(result, r => { r._meta.report.data.plannedAccepted++; }, match, /event total/);
        tamper(result, r => { r._meta.report.data.gap++; }, match, /event gap/);
      }
      if (name === 'gtm_motion_diagnostic') {
        tamper(result, r => { r._meta.report.data.primaryLabel = 'Other'; }, match, /primary motion/);
        tamper(result, r => { r._meta.report.metrics[0].value++; }, match, assert.AssertionError);
      }
    } else if (name === 'scale_paid_check') {
      tamper(result, r => { r.structuredContent.echo.mrr_on_as_of++; }, match, /paying revenue/);
      tamper(result, r => { r.structuredContent.echo.rows_used++; }, match, assert.AssertionError);
      tamper(result, r => { r.structuredContent.stop_rule.base_verdict = 'HOLD'; }, match, /base verdict/);
      tamper(result, r => { r.structuredContent.groups[0].verdict = 'SCALE'; }, match, /group verdict/);
    } else if (name === 'segment_and_seat_cut_check') {
      if (!variant) tamper(result, r => { r.structuredContent.segments[0].retention_and_payback.gross_retention_percent++; }, match, /Gross revenue retention/);
      tamper(result, r => { r.structuredContent.stage = 'changed'; }, match, assert.AssertionError);
      tamper(result, r => { r.structuredContent.segments[0].name = 'Other'; }, match, assert.AssertionError);
    } else {
      tamper(result, r => { r.structuredContent = { unrelated: true }; }, match, assert.AssertionError);
      if (tool._meta?.ui) tamper(result, r => { r._meta.helixResults.text += 'stale'; }, match, assert.AssertionError);
    }
  });
  test(id + ' answer snapshot', async () => {
    const result = await server.call(name, args);
    check(tool, result);
    assert.ok(!result.isError);
    snapshot(id, result.content[0].text);
  });
  if (tool._meta?.ui) test(id + ' widget panels', async () => {
    const result = await server.call(name, args);
    check(tool, result);
    const html = await render(server.client, tool, result);
    snapshot(id + '.dom', html);
    if (tool.outputSchema) {
      BUILD_PROFILE.payload = 'full';
      try {
        const full = await server.call(name, args);
        check(tool, full);
        assert.deepEqual(full.structuredContent, result._meta);
        assert.equal(await render(server.client, tool, full), html);
      } finally {
        BUILD_PROFILE.payload = 'meta';
      }
    }
  });
}
