import { inputs } from '../hardening-20261224/fixtures.mjs';
import { fields } from '../hardening-20261224/matrix.mjs';

// Only two schemas expose date fields. For the others put an impossible
// calendar date in the narrative, where the reader actually sees it.
const narrative = {
  pmf_scorecard: 'current_metrics',
  customer_interview_kit: 'product_context',
  retention_playbook: 'churn_reasons',
  partner_architect: 'partner_goals',
  crisis_planner: 'potential_crises',
  competitive_intel: 'competitor_details',
  craft_gtm_analyzer: 'document_content',
  segment_and_seat_cut_check: 'product',
};
const badDate = '2026-02-30';

export function* invalidCases({ name, inputSchema }) {
  const seed = inputs[name];
  yield ['all missing', {}];
  for (const { path, spec, required } of fields(inputSchema)) {
    const key = path.at(-1);
    function change(rule, value) {
      const args = structuredClone(seed);
      const parent = path.slice(0, -1).reduce((o, k) => o[k], args);
      if (value === undefined) delete parent[key];
      else parent[key] = value;
      return [rule + ' ' + path.join('.'), args];
    }

    if (required && typeof key === 'string') {
      yield change('missing', undefined);
      yield change('null', null);
      if (spec.type === 'string') yield change('blank', '   ');
    }
    yield change('wrong type', spec.type === 'object' ? false : { invalid: true });
    if (spec.type === 'array') {
      yield change('empty list', []);
      yield change('empty entry', [{}]);
      yield change('null entry', [null]);
    }
    if (spec.enum) yield change('unknown choice', 'absent_choice');
    if (['launch_date', 'as_of', 'signed', 'stopped', 'resumed'].includes(key)) {
      yield change('bad date', badDate);
    }
  }
  const field = narrative[name];
  if (field) {
    yield ['bad date ' + field, { ...seed, [field]: seed[field] + '\nAssessment date: ' + badDate }];
  }
  if (!Object.values(inputSchema.properties).some(p => p.type === 'array')) {
    const first = inputSchema.required[0];
    yield ['empty entry ' + first, { ...seed, [first]: [{}] }];
  }
  if (name === 'launch_commander') {
    yield ['bad date goals', { ...seed, goals: seed.goals + '\nAssessment date: ' + badDate }];
  }
  if (name === 'scale_paid_check') {
    yield ['bad date with incomplete rows', {
      ...seed, as_of: badDate, customers: [{}, {}, { id: 'R3' }],
    }];
    // The date refusal takes precedence over failures inside either array.
    yield ['schema sample', {
      product: 'Example', business_model: 'saas_subscription', billing_term: 'monthly',
      as_of: 'Example', customers: [{}, {}], metrics: [{}],
      churn_reasons: 'Example', interview_persona: 'Example',
    }];
  }
}
