import assert from 'node:assert/strict';
import { createServer } from '../../dist/server.js';

const server = createServer();
const request = (method, params) => server._requestHandlers.get(method)({method, params});
export const list = async () => (await request('tools/list', {})).tools;
export async function answer(name, args) {
  const result = await request('tools/call', { name, arguments: structuredClone(args) });
  assert.ok(!result.isError, result.content[0].text);
  return { text: result.content[0].text, data: result.structuredContent };
}
export const paid = {
  product: 'Stock monitoring software', business_model: 'saas_subscription',
  billing_term: 'annual', as_of: '2026-10-01', stop_line: 0.8, payback_line_months: 1,
  customers: Array.from({length: 5}, (_, i) => ({
    id: 'R' + i, signed: '2025-01-01', segment: 'Distribution', monthly_fee: 325,
    ...(i === 0 ? {stopped:'2026-01-01'} : {}),
  })),
  churn_reasons: 'Delayed alerts', interview_persona: 'Operations manager',
};
export const segment = {
  product: paid.product, confirmed: {segment_split:true},
  segments: [{name:'Distribution', acv: 6000, cac: 500, sales_cycle_days: 1, year_one_customer_target: 1}],
};
export const pmf = {product: paid.product, target_market:'smb_saas'};
export const interview = {product_context: paid.product, interview_type:'discovery', target_persona:paid.interview_persona};
