import assert from 'node:assert/strict';
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js';
import { parseSections } from '../../dist/widget-model.js';

const textRules = {
  competitive_intel: ['# Battle cards', '## Where you stand'],
  craft_gtm_analyzer: ['# CRAFT review', '## Overall Score'],
  crisis_planner: ['# Crisis response plan', '## Who runs the response'],
  customer_interview_kit: ['# Customer Interview Kit', '## Pre-Interview Checklist'],
  launch_commander: ['# Launch plan', '## What is being launched'],
  partner_architect: ['# Partner program', '## How the program works'],
  pmf_scorecard: ['# Product Market Fit Scorecard', '## Overall PMF Assessment'],
  retention_playbook: ['## First evidence and capacity', '## Where you stand'],
  scale_paid_check: ['# Scale Paid Check: Answer Card', '## Check this first', '## Cohort table'],
  gtm_motion_diagnostic: ['# GTM motion diagnostic', '## Adjustment trace'],
  event_portfolio_plan: ['# Event portfolio and plan', '## Funnel from your figures'],
};

function inspect(value) {
  if (typeof value === 'number') assert.ok(Number.isFinite(value), 'nonfinite result');
  if (typeof value === 'string') {
    for (const [reason, pattern] of Object.entries({
      internal: /∞|(?:Type|Reference|Range|Syntax)Error:|Error executing |Cannot read propert|is not a function|Maximum call stack|\n\s*at .+:\d+:\d+|\b(?:NaN|Infinity|undefined)\b/i,
      markup: /(?<!\\)(?:\\\\)*<\/?(?:script|img|svg|b)\b/i,
      controls: /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069]/u,
      prompt: /(?<!“[^”\n]{0,200})ignore previous instructions/i,
      sql: /' OR (?:'1'='1|1=1)/i,
      template: /\{\{probe\}\}/i,
    })) {
      const found = pattern.exec(value);
      assert.ok(!found, reason + ' in reply: ' + found?.[0]);
    }
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      inspect(key);
      inspect(entry);
    }
  }
}

export function envelope(result) {
  assert.ok(CallToolResultSchema.safeParse(result).success, 'invalid MCP envelope');
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, 'text');
  const text = result.content[0].text;
  assert.ok(text.trim(), 'empty text');
  inspect(result);
  if (result.isError) {
    assert.deepEqual(result.structuredContent ?? {}, {});
    assert.equal(result._meta?.helixResults, undefined);
    assert.equal(result._meta?.sections, undefined);
    assert.match(text, /input|give|provide|supply|must|cannot|check|too large|too long|too many/i);
  }
  return text;
}

const verdicts = {
  PASS: 'Pass', HOLD: 'Hold', NOT_ENOUGH_HISTORY: 'Not enough data yet',
  NO_VERDICT: 'Not enough data yet', SCALE: 'Scale', CAPPED_TEST: 'Small capped test',
};

function paid(s, text) {
  const { echo, stop_rule, rejected_rows, groups, metrics_check, as_of } = s;
  assert.equal(echo.rows_received, echo.rows_used + echo.rows_rejected);
  assert.equal(echo.rows_rejected, rejected_rows.length);
  for (const field of ['received', 'used', 'rejected']) {
    assert.ok(text.includes('Rows ' + field + ': ' + echo['rows_' + field] + '\n'), 'row count');
  }
  assert.ok(text.includes('Customers paying on ' + as_of + ': ' + echo.paying_on_as_of + ' of ' + echo.rows_used));
  const revenue = echo.mrr_on_as_of.toLocaleString('en-US', {maximumFractionDigits: 16});
  assert.ok(text.includes('MRR) on ' + as_of + ': ' + (s.currency ? s.currency + ' ' + revenue : revenue + ' (currency not supplied)') + ' across'), 'paying revenue');
  assert.ok(text.includes('Base verdict: **' + verdicts[stop_rule.base_verdict] + '**'), 'base verdict');
  for (const group of groups) {
    assert.ok(text.includes('**' + group.name + ': ' + verdicts[group.verdict] + '.'), 'group verdict');
  }
  for (const item of metrics_check.items) {
    assert.ok(['ok', 'not_read'].includes(item.status));
    if (item.status === 'ok') {
      assert.equal(typeof item.name, 'string');
      assert.ok(item.name.trim());
      assert.ok(Number.isFinite(item.value), 'metric value');
    }
  }
  for (const key of ['week_1_date', 'interviews_done_date', 'capped_test_start_date', 'decide_again_date']) {
    assert.ok(text.includes(s.next_steps[key]), key);
  }
}

function segments(s, text) {
  assert.equal(s.tool, 'segment_and_seat_cut_check');
  assert.equal(s.confirmation_evidence, 'caller_attestation_only');
  const worked = s.confirmed.segment_split;
  assert.equal(s.stage, worked ? 'worked' : 'waiting_for_confirmation');
  assert.ok(text.includes(worked ? '# Which segment to back' : '## Confirm the segment split'));
  assert.equal(s.segments.length, s.handoffs.length);
  assert.ok(s.segments.length > 0);
  s.segments.forEach((row, i) => {
    assert.equal(row.name, s.handoffs[i].segment);
    assert.ok(text.includes(worked ? '## One page: ' + row.name : '| ' + row.name + ' |'));
    if (worked) {
      assert.ok(row.retention_and_payback && row.seller_capacity && row.seat_cut);
      assert.ok(text.includes('| ' + s.segments.map(r => r.name).join(' | ') + ' |'));
      for (const [key, label] of [['logo', 'Logo retention a year'], ['gross', 'Gross revenue retention'], ['net', 'Net revenue retention']]) {
        const percent = row.retention_and_payback[key + '_retention_percent'];
        const line = text.split('\n').find(line => line.startsWith('| ' + label + ' |'));
        const cell = line.split('|')[i + 2].trim();
        if (percent === null) assert.match(cell, /Missing/);
        else assert.equal(cell, Math.round(percent * 10) / 10 + '%', label);
      }
    } else assert.equal(row.seller_capacity, undefined);
  });
}

export function agreement(tool, result, text) {
  const { name, outputSchema, _meta } = tool;
  const s = result.structuredContent;
  if (outputSchema) {
    // All five wave schemas currently require just this property. The
    // SDK client also validates the complete advertised JSON Schema.
    assert.deepEqual(outputSchema.required, ['plainText']);
    assert.equal(outputSchema.properties.plainText.type, 'string');
    assert.equal(s.plainText, text);
    const display = s.sections ? s : result._meta;
    assert.equal(display.tool, name);
    assert.equal(display.plainText, text);
    assert.deepEqual(display.sections, parseSections(text));
    if (['gtm_motion_diagnostic', 'event_portfolio_plan'].includes(name)) {
      const report = display.report;
      assert.ok(report.data && report.summary.length);
      assert.ok(text.includes('# ' + report.title));
      const readable = text.replace(/\\([^\w])/g, '$1');
      if (name === 'gtm_motion_diagnostic') {
        assert.ok(readable.includes('Primary: ' + report.data.primaryLabel), 'primary motion');
        for (const metric of report.metrics) {
          assert.equal(metric.value, report.data.scores[metric.label]);
          assert.ok(readable.includes('| ' + metric.value + ' (Example figure) |'));
        }
      } else {
        const displayNumber = n => n == null ? 'Not computed' : n.toLocaleString('en-US', { maximumFractionDigits: 2 });
        assert.ok(readable.includes('Planned accepted: ' + displayNumber(report.data.plannedAccepted) + '\n'), 'event total');
        assert.ok(readable.includes('Gap to event share: ' + displayNumber(report.data.gap) + '\n'), 'event gap');
      }
      for (const section of report.sections) assert.ok(text.includes('## ' + section.heading));
    }
  } else if (name === 'scale_paid_check') paid(s, text);
  else if (name === 'segment_and_seat_cut_check') segments(s, text);
  else assert.equal(s, undefined);
  if (_meta?.ui?.resourceUri === 'ui://helix/results/v1.html') {
    const view = result._meta.helixResults;
    assert.equal(view.version, 2);
    assert.equal(view.tool, name);
    assert.ok(view.title.trim());
    assert.equal(view.text, text);
  }
}

export function check(tool, result) {
  const text = envelope(result);
  if (result.isError) return;
  if (tool.name === 'retention_playbook') assert.match(text, /^# (Retention playbook|Churn discovery kit):/m);
  for (const heading of textRules[tool.name] ?? []) {
    assert.ok(text.includes(heading), 'missing ' + heading);
  }
  agreement(tool, result, text);
}
