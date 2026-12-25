import { readFileSync } from 'node:fs';

const wave = JSON.parse(readFileSync(new URL('../fixtures/wave2-widgets.json', import.meta.url)));
const product = 'Approval tracking for operations teams';

export const inputs = {
  competitive_intel: {
    your_product: product, competitors: 'Shared spreadsheet, internal workflow',
    your_strengths: 'Approval history', your_weaknesses: 'Manual setup',
    competitor_details: 'The spreadsheet is familiar', common_objections: 'Cost of switching',
    recent_wins: 'Faster handoffs', recent_losses: 'No migration budget',
    business_model: 'saas', industry: 'saas', your_sector: 'saas',
  },
  craft_gtm_analyzer: { ...wave.craft_gtm_analyzer.normal, industry: 'saas', your_sector: 'saas' },
  crisis_planner: {
    company: 'Our team', industry: 'saas', customer_base: 'b2b_smb',
    data_sensitivity: 'medium_business_data', potential_crises: 'Service outage',
    company_size: 'startup_under_50', compliance_requirements: 'Incident reporting',
    business_model: 'saas', your_sector: 'saas',
  },
  customer_interview_kit: {
    interview_type: 'discovery', product_context: product, industry: 'saas',
    product_complexity: 'moderate', target_persona: 'Operations lead',
    key_hypotheses: 'Teams miss approval deadlines', business_model: 'saas', your_sector: 'saas',
  },
  launch_commander: { ...wave.launch_commander.normal, industry: 'saas', your_sector: 'saas' },
  partner_architect: { ...wave.partner_architect.normal, industry: 'saas', your_sector: 'saas' },
  pmf_scorecard: {
    product, target_market: 'smb_saas', current_metrics: 'Monthly churn 2%, NPS 45, CAC $500, LTV $3000, retention 92%, activation 70%',
    time_in_market: '6_12_months', customer_feedback: 'Setup takes two days',
    business_model: 'saas', your_sector: 'saas',
  },
  retention_playbook: {
    product, customer_segment: 'Operations teams', business_model: 'saas_subscription',
    current_churn_rate: '3% monthly customer churn', churn_reasons: 'Slow setup',
    available_data_signals: 'Weekly usage', cs_team_size: 'small_1_3',
    current_interventions: 'Monthly calls', industry: 'saas', your_sector: 'saas',
  },
  scale_paid_check: {
    currency: undefined,
    product, business_model: 'saas_subscription', billing_term: 'monthly', as_of: '2026-09-30',
    customers: [
      { id: 'R1', signed: '2025-01-12', segment: 'Operations', monthly_fee: 500,
        stopped: '2026-07-12', resumed: '2026-08-12', monthly_starts: Array(12).fill(10) },
      { id: 'R2', signed: '2025-05-12', segment: 'Operations', monthly_fee: 400 },
    ],
    metrics: [{ name: 'Churn', value: 2, counts: 'customers', period: 'month' }],
    stop_line: 0.8, payback_line_months: 12, gross_margin: 0.7, paid_cac: 600,
    blended_cac: 540, test_cap: 5000, win_rate_floor: 0.1, win_rate_target: 0.3,
    churn_reasons: 'Slow setup', interview_persona: 'Operations lead',
  },
  segment_and_seat_cut_check: {
    currency: undefined,
    product, gross_margin_percent: 70, tracks_expansion: true, business_stage: 'Growth', industry: 'Software',
    segments: [{
      name: 'Operations', acv: 12000, sales_cycle_days: 45, accounts: 400,
      deal_source: 'Direct', cac: 3000, logo_retention_percent: 90, gross_retention_percent: 92,
      net_retention_percent: 104, monthly_logo_churn_percent: 1, pricing_unit_in_writing: 'Per seat',
      pricing_unit: 'seat', seat_share_of_acv_percent: 100, what_customers_can_cut: 'Seats at renewal',
      icp_match_percent: 30, year_one_share_percent: 10, win_rate_percent: 25,
      year_one_customer_target: 12, seller_ramp_months: 3, seller_loaded_cost_per_year: 120000,
      ramped_deals_per_seller_per_year: 18, monthly_qualified_demand: 10, seat_cut_percent: 20,
      arr_share_cutting_percent: 30, seats_per_account: 20, work_units_per_seat_per_year: 200,
      buyer_cost_per_seat_per_year: 40000, usage_price_per_unit: 4, run_cost_per_unit: 1,
      gross_retention_gate_percent: 90, net_retention_gate_percent: 100, logo_retention_gate_percent: 85,
      churn_reasons: 'Slow setup', motion_lead: 'Sales', motion_score: 7, motion_reason: 'Buyer review',
      sizing_tam: 4800000, sizing_sam: 1440000, sizing_som: 144000, sizing_year_one_customers: 12,
    }],
    confirmed: { segment_split: true, win_rate: true, seat_cut: true },
  },
  gtm_motion_diagnostic: { ...wave.gtm_motion_diagnostic.normal, lower_complexity_choice: 'I' },
  event_portfolio_plan: {
    ...wave.event_portfolio_plan.normal,
    backward: { ...wave.event_portfolio_plan.normal.backward, type_name: 'Roundtable plan' },
    timeline: [{ task: 'Check attendance', owner: 'Coordinator', date: '2026-11-15', complete: false }],
  },
};
