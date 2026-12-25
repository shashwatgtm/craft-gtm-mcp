import { generateCrisisPlanner } from './crisis-planner.js';
import { generateRetentionPlaybook } from './retention-playbook.js';
import { readingGuide } from './reader-actions.js';
import { cleanDeep, escapeDeep, escapeText, quoteIfInstruction } from './escape-inputs.js';
import { isDenial, isPlaceholder } from './input-evidence.js';
import { exactCalendarDate } from './supplied-date.js';
import { tools } from './tools.js';

type Facts = Record<string, unknown>;
const choice = (description: string, ...values: string[]) =>
  ({ type: 'string', description, enum: [...values, 'unknown', 'conflicting'] });
function choices(tool: string, name: string, description: string) {
  const schema = tools.find(t => t.name === tool)!.inputSchema.properties![name] as { enum: string[] };
  return choice(description, ...schema.enum);
}
const text = (description: string) => ({ type: 'string', maxLength: 250, description });
const date = { type: 'string', format: 'date', description: 'Use an actual calendar date in ISO format.' };
const fields = {
  company: text('Your business or product. Omit customer names.'),
  industry: choices('crisis_planner', 'industry', 'Industry for the incident plan.'),
  business_model: choices('crisis_planner', 'business_model', 'How the business earns revenue.'),
  customer_base: choices('crisis_planner', 'customer_base', 'Who uses the affected service.'),
  data_sensitivity: choices('crisis_planner', 'data_sensitivity', 'Sensitivity of the data involved.'),
  company_size: choices('crisis_planner', 'company_size', 'Actual size for the proposed response team.'),
  incident_type: choice('Select the incident to plan for.', 'service_outage', 'security_vulnerability',
    'data_breach', 'sla_breach', 'payment_failure', 'regulatory_action'),
  incident_status: choice('What the incident lead has verified.', 'suspected', 'confirmed', 'ruled_out'),
  impact_status: choice('Effect on this segment according to the incident record.', 'affected', 'unaffected'),
  recovery_status: choice('Whether the affected work has resumed.', 'disrupted', 'restored'),
  incident_owner: choice('Who accepted incident responsibility.', 'founder', 'operations', 'security', 'engineering'),
  affected_work: text('What the customer could not complete. Omit names.'),
  update_status: choice('Approval for the customer update.', 'approved', 'held'),
  customer_segment: text('The group covered by the retention records.'),
  retention_playbook_industry: choices('retention_playbook', 'industry', 'Industry for the retention review.'),
  retention_playbook_business_model: choices('retention_playbook', 'business_model', 'Contract model for this segment.'),
  churn_percent: { type: 'number', minimum: 0, maximum: 100, description: 'Observed customer churn as a percentage.' },
  churn_period: choice('Period covered by the churn rate.', 'monthly', 'quarterly', 'annual'),
  current_churn_rate: text('Optional original rate with a percent sign and period. Keep it separate from retention.'),
  churn_reasons: text('Reported reason from a departure record. Do not infer one from the incident.'),
  churn_reason_status: choice('Source of the reason.', 'reported', 'suspected'),
  available_data_signals: text('Available account records without names.'),
  renewal_owner: choice('Role that accepted the renewal review.', 'account_owner', 'customer_success', 'founder'),
  renewal_status: choice('Actual contract status.', 'open', 'renewed', 'cancelled'),
  as_of: date, renewal_date: date,
  renewal_amount: { type: 'number', minimum: 0, description: 'Amount due at this renewal in ordinary units.' },
  currency: choice('Currency on the renewal.', 'USD', 'EUR', 'GBP', 'INR', 'SGD', 'AED', 'CAD', 'AUD', 'SAR'),
};
export const extension = 'gtmhelix.com/workflows';
export const renewalWorkflow = {
  _meta: { [extension]: true },
  name: 'crisis_renewal_review', title: 'Protect renewals during a crisis',
  description: 'Plan the incident response, then review customer retention for the affected segment. Use anonymised records and label uncertainty. Returns an internal checklist. Sends no messages.',
  inputSchema: { type: 'object' as const, properties: { ...fields, field_status: {
    type: 'object', propertyNames: { enum: Object.keys(fields) },
    description: 'Flag individual values that were only examples or are disputed.',
    additionalProperties: choice('Evidence for this field.', 'observed', 'example', 'placeholder', 'unsure'),
  } }, additionalProperties: false },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
};

const words = (key: string) => key.replaceAll('_', ' ');
const plain = (s: string) => s.replace(/\s*[‐‑‒–—―]\s*|\s+-\s+/g, ', ').replace(/;/g, '.');
function fact(v: unknown) {
  if (typeof v !== 'string' || v.length > 250 || cleanDeep(v) !== v || quoteIfInstruction(v) !== v) return;
  const s = v.normalize('NFKC').trim();
  if (/\be\.?\s*g\.|\b(?:for instance|made up|fictional|just a guess|to confirm|not decided|not named|not agreed|still checking|could be|undecided|might be)\b/i.test(s) || isPlaceholder(s) || isDenial(s) || !/\p{L}{2}/u.test(s) || /[<>[\]{}|@?\r\n]|https?:|www\./i.test(s)
    || /\b(?:inc|ltd|llc|corp|pvt|plc|placeholder|dummy|tbd|tbc|test data|example|sample|hypothetical|illustrati\w*|maybe|unsure|unknown|unconfirmed|unclear|uncertain|conflict\w*|contradict\w*|missing|not (?:yet )?(?:established|sure|supplied|given|available|known|confirmed|provided)|no idea|don.t know|pending|assum\w*)\b/i.test(s)
    || /^(?:other|xxx+|something|anyone|everyone|all|test|stuff|various|some|it depends|no data|not applicable|none yet|insert .*)[.!]?$/i.test(s)) return;
  return s;
}
const show = (s?: string) => s && plain(escapeText(s));
function day(v: unknown) {
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && exactCalendarDate(v)) return v;
}
const number = (v: unknown) => typeof v === 'number' && v >= 0 && v <= Number.MAX_SAFE_INTEGER ? v : undefined;

function rateOf(a: Facts, period?: string) {
  // A second representation can corroborate the fields or expose a conflict.
  // Parse only an exact rate. Never infer a period from surrounding prose.
  const raw = a.current_churn_rate;
  const match = typeof raw === 'string' && /^(\d+(?:\.\d+)?)\s*%\s+(monthly|quarterly|annual|annually|yearly)$/i.exec(raw.trim());
  if (raw !== undefined && !match) return {};
  const rawPercent = match ? Number(match[1]) : undefined;
  const rawPeriod = match ? match[2].toLowerCase().replace(/^(?:annually|yearly)$/, 'annual') : undefined;
  const value = a.churn_percent === undefined ? rawPercent : number(a.churn_percent);
  const valid = value !== undefined && value <= 100 && (rawPercent === undefined || rawPercent === value)
    && !String(value).includes('e');
  return {
    percent: valid ? value : undefined,
    period: a.churn_period === undefined ? rawPeriod : rawPeriod && period !== rawPeriod ? undefined : period,
  };
}

type Values = Record<string, string | number | undefined>;
function step(tool: string, title: string, args: Facts, fields: Values, action: string, needs: string[]) {
  const note = readingGuide(tool, title, args).split('## Decisions by role')[0].replace('## Reading the answer', '').trim();
  const output = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v === undefined ? 'MISSING' : v]));
  return { tool, title, output, action, needs, how_to_read: plain(note) };
}
function missing(values: Values) {
  return Object.keys(values).filter(k => values[k] === undefined).map(words);
}

export function reviewRenewal(input: unknown) {
  const a: Facts = input && typeof input === 'object' && !Array.isArray(input) ? { ...input } : {};
  if (a.field_status && typeof a.field_status === 'object') {
    for (const [key, status] of Object.entries(a.field_status)) {
      if (Object.hasOwn(fields, key) && status !== 'observed') a[key] = null;
    }
  }
  function label(key: keyof typeof fields) {
    const schema = fields[key], v = a[key];
    if ('enum' in schema && typeof v === 'string' && schema.enum.includes(v) && v !== 'unknown' && v !== 'conflicting') return v;
  }
  const company = fact(a.company), industry = label('industry'), base = label('customer_base');
  const size = label('company_size'), sensitivity = label('data_sensitivity'), type = label('incident_type');
  const incident = label('incident_status'), impact = label('impact_status'), recovery = label('recovery_status');
  const incidentOwner = label('incident_owner'), affected = fact(a.affected_work), approval = label('update_status');
  const crisis = escapeDeep({ company, industry, customer_base: base, data_sensitivity: sensitivity,
    company_size: size, potential_crises: type && words(type), business_model: label('business_model') });
  // The standalone planner supplies illustrative defaults for size and crisis.
  // Do not invoke it until the caller has selected both.
  const plan = company && industry && base && sensitivity && size && type
    ? generateCrisisPlanner(crisis as Parameters<typeof generateCrisisPlanner>[0]) : undefined;
  const suggestion = plan?.match(/^The incident commander is the ([^.]+)\./m)?.[1];
  // Exclude the standalone planner's sample clock and holding statements.
  const play = plan?.split('## Playbooks\n')[1]?.split('## Rules for every message')[0];
  const response = play?.match(/^\d+\. ((?:Assemble the incident room|Start the incident log|Confirm the breach|Confirm it and rate it|Log the notice|Preserve evidence|Establish the facts|What happened|Start the diagnosis)[^\n]+)$/m)?.[1];
  const inconsistent = (incident === 'ruled_out' && impact === 'affected')
    || (impact === 'unaffected' && (recovery === 'disrupted' || !!affected));
  const verified = incident === 'confirmed' && impact === 'affected' && !inconsistent;
  const source = { incident_type: type && words(type), incident_status: incident,
    segment_impact: inconsistent ? undefined : impact, affected_work: verified ? show(affected) : undefined,
    recovery_status: verified ? recovery : undefined, incident_owner: incidentOwner, update_status: approval };
  const ready = !!(suggestion && response && verified && incidentOwner && affected && recovery && approval === 'approved');
  const first = step('crisis_planner', 'Incident response', crisis, {
    ...source, proposed_lead: suggestion, customer_base: base && words(base),
    response_to_check: response && plain(response),
    communication: ready ? 'Ready for internal review' : 'Held',
  }, ready ? 'Have the incident owner check the impact, recovery evidence and next update with the account team.'
    : 'Hold customer assurances. Check the incident log, the affected work and the approval for an update.',
  missing({ company, industry, customer_base: base, data_sensitivity: sensitivity, company_size: size, ...source })
    .concat(inconsistent ? ['consistent impact evidence'] : [], plan && !response ? ['a response step for the incident'] : []));

  const segment = fact(a.customer_segment), model = label('retention_playbook_business_model');
  const rate = rateOf(a, label('churn_period'));
  const current = rate.percent !== undefined && rate.period ? rate.percent + '% ' + rate.period : undefined;
  const reason = label('churn_reason_status') === 'reported' ? fact(a.churn_reasons) : undefined;
  const retention = escapeDeep({ customer_segment: segment, business_model: model, current_churn_rate: current,
    industry: label('retention_playbook_industry'), churn_reasons: reason, available_data_signals: fact(a.available_data_signals) });
  const playbook = segment && model && current
    ? generateRetentionPlaybook(retention as Parameters<typeof generateRetentionPlaybook>[0]) : undefined;
  const investigation = playbook?.match(/^First task: (.+?) Owner and review date:/m)?.[1];
  const signal = playbook?.match(/^\*\*Signal to watch:\*\* ([^\n]+)$/m)?.[1];
  const owner = label('renewal_owner'), status = label('renewal_status');
  const asOf = day(a.as_of), renewal = day(a.renewal_date);
  const days = asOf && renewal ? (Date.parse(renewal) - Date.parse(asOf)) / 86400000 : undefined;
  const currency = label('currency'), amount = number(a.renewal_amount);
  const linked = !!(verified && type && segment && affected && incidentOwner);
  const open = status === 'open' && days !== undefined && days >= 0;
  const review = linked && open && owner && recovery && ready && investigation;
  const second = step('retention_playbook', 'Renewal review', retention, {
    customer_segment: show(segment), contract_model: model && words(model),
    churn_percent: rate.percent, churn_period: rate.period, current_churn_rate: current,
    reported_reason: show(reason), investigation: investigation && plain(investigation),
    signal_to_check: signal && !/[\d"“”]/.test(signal) ? plain(signal) : undefined,
    incident_to_check: linked ? source.affected_work : undefined,
    renewal_owner: owner && words(owner), renewal_status: status, renewal_date: renewal,
    days_to_renewal: open ? days : undefined,
    renewal_amount: amount !== undefined && currency ? currency + ' ' + amount : undefined,
    next_action: review ? (recovery === 'restored' ? 'Ask the buyer to verify recovery before discussing renewal.'
      : 'Agree a workaround and an update with the buyer before discussing renewal.') : undefined,
  }, status === 'cancelled' || status === 'renewed' ? 'Reconcile the recorded decision before any renewal request.'
    : review ? 'Keep the incident record separate from the reason for any departure.'
    : 'Check incident evidence and contract status before outreach. Investigate churn independently.',
  missing({ customer_segment: segment, contract_model: model, churn_percent: rate.percent, churn_period: rate.period,
    renewal_owner: owner, renewal_status: status, as_of: asOf, renewal_date: renewal, renewal_amount: amount, currency })
    .concat(linked ? [] : ['confirmed impact on this segment'], ready ? [] : ['a reviewed incident update'],
      status === 'open' && days !== undefined && days < 0 ? ['a current renewal date'] : [],
      reason ? [] : ['a reported reason for leaving']));
  const steps = [first, second];
  const answer = steps.flatMap(s => [
    '## ' + s.title, ...Object.entries(s.output).map(([k, v]) => words(k) + '  \n' + v),
    s.needs.length ? 'Still needed. ' + s.needs.join(', ') + '.' : '', s.action, 'How to read this. ' + s.how_to_read,
  ]).filter(Boolean).join('\n\n');
  return { content: [{ type: 'text' as const, text: answer }], structuredContent: { tool: renewalWorkflow.name, steps } };
}
