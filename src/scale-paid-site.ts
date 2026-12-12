import { generateScalePaidCheck, addMonths, daysBetween, isRealDate, type ScalePaidCheckInput, type ScalePaidCustomerRow, type GroupSummary, type MoneySummary, type BaseVerdict, type RejectedRowInfo, type CohortRow, type PausedCustomerInfo, type PendingCustomerInfo } from './scale-paid-check.js';

type Verdict = 'SCALE' | 'CAPPED_TEST' | 'HOLD' | 'NO_VERDICT';
type SiteCustomer = ScalePaidCustomerRow & {
  acquisition_channel?: string;
  one_time_fee?: number;
  current_monthly_fee?: number;
};
interface SiteInput extends Omit<ScalePaidCheckInput, 'customers'> {
  customers: SiteCustomer[];
  worksheet_count?: number;
  average_arr?: number;
  required_ratio?: number;
  paid_cac_verified?: boolean;
  gross_margin_verified?: boolean;
}
interface SiteDecision {
  verdict: Verdict;
  verdict_note: string;
}
interface CheckData {
  stop_line: number | null;
  echo: Record<string, number | string | null>;
  rejected_rows: RejectedRowInfo[];
  pending_customers: PendingCustomerInfo[];
  paused_customers: PausedCustomerInfo[];
  stop_rule: {base_verdict: BaseVerdict};
  cohorts: CohortRow[];
  window: {start: string; base: number; kept_share: number};
  groups: GroupSummary[];
  money: {whole_base: MoneySummary | null};
}

export const ROLE_TEXT: Record<Verdict, Record<string, string>> = {
  SCALE: {
    founder: 'Approve more paid budget only for the groups that pass. Review the cohorts each quarter and stop expansion if payback crosses your line.',
    cmo: 'Keep targeting within the groups that pass. Review paid cost and customer staying power before adding budget.',
    performance: 'Increase spend only for the groups that pass. Track paid acquisition cost for each group and stop expansion if payback crosses your line.',
    finance: 'Release budget only for the groups that pass. Check the paid cost and margin inputs against billing records before approving the increase.',
  },
  CAPPED_TEST: {
    founder: 'Approve a small fixed test budget. Name who will review the evidence before any further spend.',
    cmo: 'Keep the test within a group that passes the keep line. Judge it on cost per accepted opportunity and the agreed budget cap.',
    performance: 'Set the spend cap before starting. Count accepted opportunities in the chosen group and stop at the agreed limit.',
    finance: 'Approve a fixed test cap, with a review date. Do not treat a small sample as proof that more spend will pay back.',
  },
  HOLD: {
    founder: 'Keep paid spend on hold. Review the failed check with finance and sales.',
    cmo: 'Review the customer groups and check the reasons customers leave.',
    performance: 'Check targeting and reconcile the paid customer counts before the next review.',
    finance: 'Reconcile paid acquisition cost, margin and customer counts with your records.',
  },
  NO_VERDICT: {
    founder: 'Agree what evidence is missing and when to review it again.',
    cmo: 'Gather the customer history and confirm which accounts came from paid acquisition.',
    performance: 'Reconcile source labels with campaign and customer records.',
    finance: 'Verify paid acquisition cost and gross margin against the paid cohort records.',
  },
};
export const WORKSHEET_ERROR = 'Use an Excel workbook with one worksheet, or save the complete customer list as one CSV file.';
const paidChannels = new Set(['paid', 'paid ads', 'paid search', 'paid social', 'ppc']);
const channelOf = (row: SiteCustomer) => typeof row?.acquisition_channel === 'string'
  ? row.acquisition_channel.trim().toLowerCase().replace(/\s+/g, ' ') : '';
const canSpend = (verdict: Verdict) => verdict === 'SCALE' || verdict === 'CAPPED_TEST';
const positive = (v: unknown, label: string, max = Infinity) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > max)
    throw new Error(`Give ${label} as a number above zero${max === 1 ? ' and at most one' : ''}.`);
  return v;
};
export function calculateScalePaidSite(raw: Record<string, unknown>) {
  if (!raw || !['payback', 'stay', 'value'].includes(String(raw.measure)))
    throw new Error('Choose the measure to check.');
  const measure = String(raw.measure);
  const input = (raw.input ?? {}) as SiteInput;
  if (input.worksheet_count !== undefined && input.worksheet_count !== 1)
    throw new Error(WORKSHEET_ERROR);
  const line = input.payback_line_months == null ? null : positive(input.payback_line_months, 'your payback line');
  const cac = input.paid_cac == null ? null : positive(input.paid_cac, 'paid acquisition cost');
  const arr = input.average_arr == null ? null : positive(input.average_arr, 'average annual recurring revenue');
  const margin = input.gross_margin == null ? null : positive(input.gross_margin, 'gross margin', 1);
  const payback = { paid_cac: cac, average_arr: arr, before_margin_months: cac && arr ? cac / (arr / 12) : null,
    after_margin_months: cac && arr && margin ? cac / (arr / 12 * margin) : null, line_months: line };
  const notes: string[] = [];
  if (line === null)
    notes.push('MISSING: payback line. Supply the longest acceptable paid acquisition payback in months.');
  if (measure === 'payback') {
    if (!cac || !arr)
      throw new Error('Give paid acquisition cost and average annual recurring revenue.');
    const months = payback.after_margin_months;
    const linePass = months === null || line === null ? null : Number.isFinite(months) && months <= line;
    const verdict = linePass === false ? 'HOLD' : 'NO_VERDICT';
    const verdict_note = months === null ? 'Add gross margin to see when paid acquisition cost is recovered.'
      : linePass === null ? 'Set your payback line to evaluate the result.'
        : linePass ? 'Payback after margin fits your line on these inputs. Check a verified paid customer list for a spending decision.'
          : 'Payback after margin exceeds your line. Keep paid spend on hold.';
    return { measure, notes, payback, verdict, verdict_note, line_pass: linePass, roles: ROLE_TEXT[verdict],
      scope: 'CAC and ARR payback only. This check has no customer retention or acquisition channel evidence.' };
  }
  if (!isRealDate(input.as_of))
    throw new Error('Give a real check date in year month day order.');
  if (!['monthly', 'annual'].includes(input.billing_term))
    throw new Error('Choose monthly or annual billing.');
  if (!Array.isArray(input.customers) || !input.customers.length || input.customers.length > 2000)
    throw new Error('Give between 1 and 2,000 customer rows.');
  for (const key of ['product', 'churn_reasons'] as const)
    if (typeof input[key] !== 'string' || !input[key].trim() || input[key].length > 6000)
      throw new Error(`Give ${key === 'product' ? 'a short product description' : 'the reasons customers leave'}.`);
  if (input.win_rate_floor != null && input.win_rate_target != null && input.win_rate_floor > input.win_rate_target)
    throw new Error('The floor win rate cannot exceed the target win rate.');
  if (measure === 'value') {
    if (!cac || !margin)
      throw new Error('Give paid acquisition cost and gross margin for the value check.');
    positive(input.required_ratio, 'the value to cost ratio you require');
    for (const row of input.customers) {
      if (row?.one_time_fee != null && (typeof row.one_time_fee !== 'number' || !Number.isFinite(row.one_time_fee) || row.one_time_fee < 0))
        throw new Error('One time fees must be zero or a positive number.');
      if (row?.current_monthly_fee != null)
        positive(row.current_monthly_fee, 'the current monthly fee');
    }
  }
  const startingMoney: (MoneySummary | null)[] = [];
  const connectorInput = { ...input, interview_persona: 'Marketing operations head' };
  const calculated = generateScalePaidCheck(connectorInput, { useExampleLines: false, readGroupMoney: money => startingMoney.push(money) });
  if (calculated.isError)
    throw new Error(calculated.text);
  const c = calculated.structuredContent as unknown as CheckData;
  if (c.stop_line === null)
    notes.push('MISSING: keep line. Supply the minimum share of customers that must still be paying after twelve months.');
  const rejected = new Set(c.rejected_rows.map(r => r.index));
  const rows = input.customers.filter((_, index) => !rejected.has(index)).map(row => ({
    ...row,
    signed: row.signed.trim(),
    stopped: String(row.stopped ?? '').trim() || undefined,
    resumed: String(row.resumed ?? '').trim() || undefined,
  }));
  const paidList = input.customers.every(row => paidChannels.has(channelOf(row)));
  const verified = input.paid_cac_verified === true && input.gross_margin_verified === true;
  const paidRows = rows.filter(row => paidChannels.has(channelOf(row))).length;
  const otherRows = rows.filter(row => channelOf(row) && !paidChannels.has(channelOf(row))).length;
  const channel = { paid_rows: paidRows, other_rows: otherRows, missing_rows: rows.length - paidRows - otherRows };
  const paying = (r: SiteCustomer, date: string) => !r.stopped || daysBetween(r.stopped, input.as_of) < 90 || date < r.stopped || !!(r.resumed && r.resumed <= date);
  const members = (group: GroupSummary) => rows.filter(r => {
    const label = (typeof r.segment === 'string' && r.segment.trim()) || 'Unsegmented';
    if (group.kind === 'segment')
      return label.toLowerCase() === group.name.toLowerCase();
    const a = r.monthly_starts;
    const tag = Array.isArray(a) && a.length && a.every(n => Number.isFinite(n)) ? Math.min(...a) < .5 * Math.max(...a) ? 'seasonal' : 'steady' : 'untagged';
    return tag === group.name;
  });
  const checkpoint = (name: string, kind: string, scopeRows: SiteCustomer[], afterMargin: number | null, beforeMargin: number | null = null) => {
    const estimate = afterMargin ?? beforeMargin;
    if (estimate === null || !Number.isFinite(estimate))
      return { name, kind, months: null, basis: null, reached: 0, kept: 0, censored: scopeRows.length, share: null };
    const months = Math.ceil(estimate);
    const reached = scopeRows.flatMap(row => {
      if (months > 120_000)
        return [];
      const date = addMonths(row.signed, months);
      return date <= input.as_of && date.length === 10 ? [{ row, date }] : [];
    });
    const kept = reached.filter(({ row, date }) => paying(row, date)).length;
    return { name, kind, months, basis: afterMargin === null ? 'before_margin' : 'after_margin', reached: reached.length,
      kept, censored: scopeRows.length - reached.length, share: reached.length ? kept / reached.length : null };
  };
  const decisionFor = (money: MoneySummary | null, keepPassed: boolean | null, canScale: boolean, decisionRatio?: number | null): SiteDecision => {
    if (keepPassed === false || c.stop_rule.base_verdict === 'HOLD')
      return { verdict: 'HOLD', verdict_note: 'The customer keep check fails.' };
    if (line !== null && money?.payback_months != null && money.payback_months > line)
      return { verdict: 'HOLD', verdict_note: 'Payback after margin exceeds your line.' };
    if (decisionRatio != null && decisionRatio < input.required_ratio!)
      return { verdict: 'HOLD', verdict_note: 'Value at starting fees plus one time fees falls below your ratio.' };
    if (rejected.size > 0)
      return { verdict: 'NO_VERDICT', verdict_note: 'Correct the rejected rows and run the complete paid customer list again before adding spend.' };
    if (c.stop_line === null || line === null)
      return { verdict: 'NO_VERDICT', verdict_note: 'Set your keep and payback lines before adding spend.' };
    if (keepPassed === null || c.stop_rule.base_verdict !== 'PASS')
      return { verdict: 'NO_VERDICT', verdict_note: 'More customer history is needed for the keep check.' };
    if (money?.payback_months == null || !Number.isFinite(money.payback_months))
      return { verdict: 'NO_VERDICT', verdict_note: 'Payback after margin is unknown for these customers.' };
    if (!verified)
      return { verdict: 'NO_VERDICT', verdict_note: 'Verify paid acquisition cost and gross margin against the records for these customers.' };
    if (!paidList)
      return { verdict: 'NO_VERDICT', verdict_note: 'Use a list of paid customers with the acquisition channel recorded on every row.' };
    if (measure === 'value' && (decisionRatio == null || !Number.isFinite(decisionRatio)))
      return { verdict: 'NO_VERDICT', verdict_note: 'MISSING: value at starting fees plus one time fees. Record every one time fee in this window before adding spend.' };
    return canScale ? { verdict: 'SCALE', verdict_note: 'Paid customers meet the keep and payback lines on verified inputs.' }
      : { verdict: 'CAPPED_TEST', verdict_note: 'Keep and payback pass. Confirm the result with more customer evidence before a larger increase.' };
  };
  const expansionMoney: (MoneySummary | null)[] = [];
  const expanded = measure === 'value' ? generateScalePaidCheck({ ...connectorInput,
    customers: rows.map(row => ({ ...row, monthly_fee: row.current_monthly_fee ?? row.monthly_fee })),
  }, { useExampleLines: false, readGroupMoney: money => expansionMoney.push(money) }).structuredContent as unknown as CheckData : null;
  const inWindowBase = (row: SiteCustomer) => row.signed <= c.window.start && paying(row, c.window.start);
  const valueFor = (name: string, kind: string, base: SiteCustomer[], starting: MoneySummary | null, scenario: MoneySummary | null) => {
    const fees = base.length > 0 && base.every(row => row.one_time_fee != null)
      ? base.reduce((sum, row) => sum + row.one_time_fee!, 0) / base.length * margin!
      : null;
    const currentValue = scenario && base.length > 0 && base.every(row => row.current_monthly_fee != null) ? scenario.capped_ltv : null;
    const proven = starting && fees !== null ? starting.capped_ltv + fees : null;
    const projected = currentValue !== null && fees !== null ? currentValue + fees : null;
    return { name, kind, base: base.length, starting_capped_value: starting?.capped_ltv ?? null,
      expansion_value: starting && currentValue !== null ? currentValue - starting.capped_ltv : null,
      one_time_fee_margin: fees, total_value: projected, ratio: projected === null ? null : projected / cac!,
      decision_value: proven, decision_ratio: proven === null ? null : proven / cac!, required_ratio: input.required_ratio };
  };
  const wholeMoney = c.money.whole_base;
  const wholeBaseRows = expanded ? rows.filter(inWindowBase) : [];
  const wholeValue = expanded && valueFor('Whole list', 'all', wholeBaseRows, wholeMoney, expanded.money.whole_base);
  if (wholeValue) {
    if (wholeBaseRows.some(row => row.one_time_fee == null))
      notes.push('MISSING: one time fees. Record zero when no fee was charged.');
    if (wholeBaseRows.some(row => row.current_monthly_fee == null))
      notes.push('MISSING: current monthly fees. Supply them to compare the current fee scenario.');
  }
  const groupResults = c.groups.map((group, index) => {
    const scopeRows = members(group);
    const money = startingMoney[index] ?? null;
    const value = expanded && valueFor(group.name, group.kind, scopeRows.filter(inWindowBase), money, expansionMoney[index] ?? null);
    const decision = decisionFor(money, group.line_pass, !group.lead_not_proof, value?.decision_ratio);
    return { group: { ...group, ...decision }, money, value: value && { ...value, ...decision },
      checkpoint: checkpoint(group.name, group.kind, scopeRows, money?.payback_months ?? null) };
  });
  const windowPass = c.window.base === 0 || c.stop_line === null ? null : c.window.kept_share >= c.stop_line - 1e-12;
  let whole = decisionFor(wholeMoney, windowPass, false, wholeValue?.decision_ratio);
  if (canSpend(whole.verdict) && !groupResults.some(row => canSpend(row.group.verdict))) {
    whole = { verdict: 'NO_VERDICT', verdict_note: 'No group meets the checks for a spending decision.' };
  }
  const safeMoney = (money: MoneySummary | null, verdict: Verdict) => money && !canSpend(verdict)
    ? { ...money, go_count: null, stop_count: null } : money;
  const group_money = groupResults.map(row => safeMoney(row.money, row.group.verdict));
  const activeVerdicts = new Set([whole.verdict, ...groupResults.map(row => row.group.verdict)]);
  const roles = Object.fromEntries([...activeVerdicts].map(verdict => [verdict, ROLE_TEXT[verdict]]));
  return { measure, notes, payback, ...whole, channel, echo: c.echo, rejected_rows: c.rejected_rows,
    pending_customers: c.pending_customers, paused_customers: c.paused_customers,
    stop_rule: c.stop_rule, cohorts: c.cohorts, window: c.window, groups: groupResults.map(row => row.group),
    group_money, money: { ...c.money, whole_base: safeMoney(wholeMoney, whole.verdict),
      by_group: Object.fromEntries(c.groups.map((group, index) => [group.name, group_money[index]])) },
    keep_line: c.stop_line, roles,
    payback_checkpoints: [checkpoint('Whole list', 'all', rows, wholeMoney?.payback_months ?? payback.after_margin_months, payback.before_margin_months),
      ...groupResults.map(row => row.checkpoint)],
    ...(wholeValue && { value: [{ ...wholeValue, ...whole }, ...groupResults.map(row => row.value)] }),
    scope: measure === 'value' ? 'The decision uses starting recurring fees and recorded one time fees after margin. Current fees show an expansion scenario over the same observed months.'
      : 'The keep check reads month 12. Each payback checkpoint reads customers at the next whole billing month for that group.' };
}
