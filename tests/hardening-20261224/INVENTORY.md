# CRAFT GTM tool inventory

Verified from `main` at `e8a691d3db218bc2ee81a7acbd77a9c62dd359cf` and local MCP calls. The current and slice profiles expose ten tools. Wave adds two reserve tools. No deployed service was contacted.

## Registration and result contracts

`src/index.ts` and the hosted handler use `createServer` in `src/server.ts`. It lists `src/tools.ts` and, in wave, the registries from `src/wave2-checkers.ts` and `src/reserve-tools.ts`. The checker list is empty. The held `prompt_structure_check` is neither listed nor callable. The reserve imports register `event.ts` and `motion.ts`. The extra projection names `account_prioritization` and `content_repurposer` in `src/helix-results.ts` have no tools here.

Every normal answer has one MCP text block with a nonempty string. The current ten have no declared JSON `outputSchema`. There is no separate formal Markdown schema. The tests check the MCP envelope, report headings, selected values shared between text and structured data, and fixed renderer snapshots. An error uses `isError: true` with a text explanation, no rendered view and absent or empty structured data.

**Helix Results** uses `ui://helix/results/v1.html`. The projection in `_meta.helixResults` contains version 2, tool, title and the complete text. It renders sections, a copy control and the full response.

**Wave report widgets** come from `src/widget-registry.ts` and `src/widget-layer.ts`. Each resource uses `ui://helix-wave3-{buildHash}/{tool}.html`. Each declared output schema is an object requiring `plainText` of type string, identical to the text block. The default payload puts tool, title, plainText, sections and presentation in `_meta`. Full mode puts those fields in `structuredContent`. Reserve payloads also carry `report` and `reportStringEncoding`. The report contains title, summary, data and optional metrics, sections and limitations. Panels include parsed sections, tables where present, search controls and the full text view.

## How to read the tables

Required status is relative to the containing object. `[]` describes an item in an array. Empty limits mean the schema has no explicit bound or choice list. Hosted MCP also caps ordinary strings at 4,000 characters and `document_content` and `competitor_details` at 100,000. The body limit is 262,144 bytes. The stdio server has no matching transport caps. Scale decision inputs must be positive and share inputs cannot exceed one.

Run `node --test tests/hardening-20261224/*.test.mjs` after a current build. The two test processes select their own profiles in memory. To intentionally update snapshots, set `CRAFT_UPDATE_SNAPSHOTS=1` for this command and review the resulting text and DOM diffs. Snapshot files preserve the server's original punctuation.

## `competitive_intel`

**Output**  Text and Helix Results in all profiles.

**Panels**  Position, comparisons, one card per alternative, objection handling, decision makers, reading guide and decisions by role.

**Snapshots**  [dom](snapshots/competitive_intel.dom.txt) · [answer](snapshots/competitive_intel.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `your_product` | string | Yes |  |
| `competitors` | string | Yes |  |
| `your_strengths` | string | No |  |
| `your_weaknesses` | string | No |  |
| `competitor_details` | string | No |  |
| `common_objections` | string | No |  |
| `recent_wins` | string | No |  |
| `recent_losses` | string | No |  |
| `business_model` | string | No | `saas`, `services`, `connectivity`, `transactions`, `marketplace`, `hardware_software`, `investment` |
| `industry` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `craft_gtm_analyzer`

**Output**  Text. Wave adds the report widget.

**Panels**  Document measurements, overall score, first fixes, sector check, risks, dimension scores, reading guide and decisions by role.

**Snapshots**  [answer](snapshots/craft_gtm_analyzer.txt) · [wave.dom](snapshots/craft_gtm_analyzer.wave.dom.txt) · [wave](snapshots/craft_gtm_analyzer.wave.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `document_content` | string | Yes |  |
| `document_type` | string | Yes | `gtm_strategy`, `launch_plan`, `campaign_brief`, `quarterly_plan`, `project_proposal`, `marketing_plan` |
| `intended_audience` | string | No |  |
| `desired_outcome` | string | No |  |
| `industry` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `crisis_planner`

**Output**  Text only.

**Panels**  Plan summary, response team, playbooks for each crisis, message rules, reading guide and decisions by role.

**Snapshots**  [answer](snapshots/crisis_planner.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `company` | string | Yes |  |
| `industry` | string | Yes | `fintech`, `saas`, `logistics_tech`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `ecommerce`, `enterprise`, `consumer`, `other` |
| `customer_base` | string | Yes | `b2b_enterprise`, `b2b_smb`, `b2c_consumer`, `mixed` |
| `data_sensitivity` | string | Yes | `high_pii_financial`, `medium_business_data`, `low_general` |
| `potential_crises` | string | No |  |
| `company_size` | string | No | `startup_under_50`, `scaleup_50_200`, `midsize_200_1000`, `enterprise_1000_plus` |
| `compliance_requirements` | string | No |  |
| `business_model` | string | No | `saas`, `services`, `connectivity`, `transactions`, `marketplace`, `hardware_software`, `investment` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `customer_interview_kit`

**Output**  Text only.

**Panels**  Hypotheses, interview guide, checklist, objectives, opening, core questions, probes, closing, interview record, synthesis, reading guide and decisions by role.

**Snapshots**  [answer](snapshots/customer_interview_kit.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `interview_type` | string | Yes | `discovery`, `validation`, `feedback`, `churn`, `win_loss`, `persona_research` |
| `product_context` | string | Yes |  |
| `industry` | string | No | `saas`, `fintech`, `logistics_tech`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `ecommerce`, `marketplace`, `enterprise_software`, `consumer`, `other` |
| `product_complexity` | string | No | `simple`, `moderate`, `complex`, `highly_technical` |
| `target_persona` | string | Yes |  |
| `key_hypotheses` | string | No |  |
| `business_model` | string | No | `saas`, `services`, `connectivity`, `transactions`, `marketplace`, `hardware_software`, `investment` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `launch_commander`

**Output**  Text and Helix Results in current and slice. Wave uses the report widget instead.

**Panels**  Summary, launch scope, goals, audience, channels and budget, team capacity, timeline, risks, checklist, reading guide and decisions by role.

**Snapshots**  [dom](snapshots/launch_commander.dom.txt) · [answer](snapshots/launch_commander.txt) · [wave.dom](snapshots/launch_commander.wave.dom.txt) · [wave](snapshots/launch_commander.wave.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `product_feature` | string | Yes |  |
| `launch_date` | string | No |  |
| `launch_type` | string | Yes | `major_release`, `feature_launch`, `beta_launch`, `product_update`, `market_expansion` |
| `target_segments` | string | Yes |  |
| `goals` | string | Yes |  |
| `available_channels` | string | No |  |
| `team_size` | string | No | `solo`, `small_2_5`, `medium_6_15`, `large_15_plus` |
| `budget_level` | string | No | `bootstrap`, `moderate`, `well_funded` |
| `business_model` | string | No | `saas`, `services`, `connectivity`, `transactions`, `marketplace`, `hardware_software`, `investment` |
| `industry` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `partner_architect`

**Output**  Text. Wave adds the report widget.

**Panels**  Pilot, program mechanics, partner fit, tiers, terms, targets, first 90 days, recruitment email, reading guide and decisions by role.

**Snapshots**  [answer](snapshots/partner_architect.txt) · [wave.dom](snapshots/partner_architect.wave.dom.txt) · [wave](snapshots/partner_architect.wave.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `company` | string | Yes |  |
| `product` | string | Yes |  |
| `partner_model` | string | Yes | `reseller`, `referral`, `integration_tech`, `agency_si`, `affiliate`, `oem_white_label` |
| `partner_goals` | string | Yes |  |
| `your_deal_size` | string | Yes |  |
| `partner_support_capacity` | string | No | `minimal_self_serve`, `moderate`, `high_touch` |
| `existing_partners` | string | No |  |
| `business_model` | string | No | `saas`, `services`, `connectivity`, `transactions`, `marketplace`, `hardware_software`, `investment` |
| `industry` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `pmf_scorecard`

**Output**  Text and Helix Results in all profiles.

**Panels**  Market and timing, assessment, dimension scores, other metrics, feedback, actions, sector reading, data gaps, reading guide and decisions by role.

**Snapshots**  [dom](snapshots/pmf_scorecard.dom.txt) · [answer](snapshots/pmf_scorecard.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `product` | string | Yes |  |
| `target_market` | string | Yes | `enterprise_saas`, `smb_saas`, `consumer`, `marketplace`, `fintech`, `logistics_tech`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |
| `current_metrics` | string | Yes |  |
| `time_in_market` | string | No | `pre_launch`, `0_6_months`, `6_12_months`, `1_2_years`, `2_plus_years` |
| `customer_feedback` | string | No |  |
| `business_model` | string | No | `saas`, `services`, `connectivity`, `transactions`, `marketplace`, `hardware_software`, `investment` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `retention_playbook`

**Output**  Text only. Missing reasons select the churn discovery kit.

**Panels**  Evidence and capacity, current position, causes or discovery questions, interventions, health score, staffing, outreach, measures, renewals, reading guide and decisions by role.

**Snapshots**  [discovery](snapshots/retention_playbook.discovery.txt) · [answer](snapshots/retention_playbook.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `customer_segment` | string | Yes |  |
| `business_model` | string | Yes | `saas_subscription`, `usage_based`, `marketplace`, `transactional`, `freemium`, `enterprise_contract`, `services_contract`, `connectivity_contract`, `investment_mandate` |
| `current_churn_rate` | string | Yes |  |
| `churn_reasons` | string | No |  |
| `available_data_signals` | string | No |  |
| `cs_team_size` | string | No | `no_dedicated_cs`, `small_1_3`, `medium_4_10`, `large_10_plus` |
| `current_interventions` | string | No |  |
| `product` | string | No |  |
| `industry` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |
| `your_sector` | string | No | `logistics_tech`, `fintech`, `saas`, `vertical_saas`, `ai_native`, `ites`, `telecom`, `software`, `cybersecurity`, `other` |

## `scale_paid_check`

**Output**  Text and a structured object. Keys are `as_of`, `billing_term`, `stop_line`, `stop_line_is_default`, `payback_line_months`, `payback_line_is_default`, `echo`, `rejected_rows`, `pending_customers`, `paused_customers`, `stop_rule`, `cohorts`, `window`, `groups`, `money`, `metrics_check`, `handoff` and `next_steps`. Invalid rows can be rejected individually. Metrics with incomplete definitions are marked `not_read`.

**Panels**  Answer card, row audit, rejections, pending and paused customers, metrics, cohorts, groups, money, stop rule, retention and interview drafts, handoff, dated steps, next action and reading guide. No widget.

**Snapshots**  [answer](snapshots/scale_paid_check.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `product` | string | Yes |  |
| `business_model` | string | Yes | `saas_subscription`, `usage_based`, `marketplace`, `transactional`, `freemium`, `enterprise_contract`, `services_contract`, `connectivity_contract`, `investment_mandate` |
| `billing_term` | string | Yes | `monthly`, `annual` |
| `as_of` | string | Yes |  |
| `customers` | array | Yes | min 1 items, max 2000 items |
| `customers[]` | object | Item |  |
| `customers[].id` | string | Yes |  |
| `customers[].signed` | string | Yes |  |
| `customers[].segment` | string | Yes |  |
| `customers[].monthly_fee` | number | Yes |  |
| `customers[].stopped` | string | No |  |
| `customers[].resumed` | string | No |  |
| `customers[].monthly_starts` | array | No |  |
| `customers[].monthly_starts[]` | number | Item |  |
| `metrics` | array | No |  |
| `metrics[]` | object | Item |  |
| `metrics[].name` | string | Yes |  |
| `metrics[].value` | number | Yes |  |
| `metrics[].counts` | string | No | `customers`, `revenue` |
| `metrics[].period` | string | No | `month`, `year` |
| `stop_line` | number | No |  |
| `payback_line_months` | number | No |  |
| `gross_margin` | number | No | min 0, max 1 |
| `paid_cac` | number | No |  |
| `blended_cac` | number | No |  |
| `test_cap` | number | No |  |
| `win_rate_floor` | number | No | min 0, max 1 |
| `win_rate_target` | number | No | min 0, max 1 |
| `churn_reasons` | string | Yes |  |
| `interview_persona` | string | Yes |  |

## `segment_and_seat_cut_check`

**Output**  Text and a structured object with `tool`, `stage`, `confirmed`, `confirmation_evidence`, `segments` and `handoffs`. In `waiting_for_confirmation` the rows hold the proposed split. In `worked` the result adds `gross_margin_percent`, `tracks_expansion`, `comparison` and `warnings`. Rows include pricing, retention, payback, capacity, seat cuts, sizing and motion. Only literal true releases a confirmation gate. Invalid flag types are refused by hosted MCP and leave the related calculations on hold in the direct server.

**Panels**  Confirmation of split, win rate and seat cut, draft handoffs and next step. After confirmation the report shows comparisons, pricing risk, inputs, each segment, later years, retention signals, handoffs, next action and reading guide. No widget.

**Snapshots**  [answer](snapshots/segment_and_seat_cut_check.txt) · [waiting](snapshots/segment_and_seat_cut_check.waiting.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `product` | string | Yes |  |
| `gross_margin_percent` | number | No | min 0, max 100 |
| `tracks_expansion` | boolean | No |  |
| `business_stage` | string | No |  |
| `industry` | string | No |  |
| `segments` | array | Yes | min 1 items, max 4 items |
| `segments[]` | object | Item |  |
| `segments[].name` | string | Yes |  |
| `segments[].acv` | number | No | min 0 |
| `segments[].sales_cycle_days` | number | No | min 0 |
| `segments[].accounts` | number | No | min 0 |
| `segments[].deal_source` | string | No |  |
| `segments[].cac` | number | No | min 0 |
| `segments[].logo_retention_percent` | number | No | min 0, max 100 |
| `segments[].gross_retention_percent` | number | No | min 0, max 100 |
| `segments[].net_retention_percent` | number | No | min 0, max 300 |
| `segments[].monthly_logo_churn_percent` | number | No | min 0, max 100 |
| `segments[].pricing_unit_in_writing` | string | No |  |
| `segments[].pricing_unit` | string | No | `seat`, `usage`, `hybrid` |
| `segments[].seat_share_of_acv_percent` | number | No | min 0, max 100 |
| `segments[].what_customers_can_cut` | string | No |  |
| `segments[].icp_match_percent` | number | No | min 0, max 100 |
| `segments[].year_one_share_percent` | number | No | min 0, max 100 |
| `segments[].win_rate_percent` | number | No | min 0, max 100 |
| `segments[].year_one_customer_target` | number | No | min 0 |
| `segments[].seller_ramp_months` | number | No | min 0, max 24 |
| `segments[].seller_loaded_cost_per_year` | number | No | min 0 |
| `segments[].ramped_deals_per_seller_per_year` | number | No | min 0 |
| `segments[].monthly_qualified_demand` | number | No | min 0 |
| `segments[].seat_cut_percent` | number | No | min 0, max 100 |
| `segments[].arr_share_cutting_percent` | number | No | min 0, max 100 |
| `segments[].seats_per_account` | number | No | min 0 |
| `segments[].work_units_per_seat_per_year` | number | No | min 0 |
| `segments[].buyer_cost_per_seat_per_year` | number | No | min 0 |
| `segments[].usage_price_per_unit` | number | No | min 0 |
| `segments[].run_cost_per_unit` | number | No | min 0 |
| `segments[].gross_retention_gate_percent` | number | No | min 0, max 100 |
| `segments[].net_retention_gate_percent` | number | No | min 0, max 300 |
| `segments[].logo_retention_gate_percent` | number | No | min 0, max 100 |
| `segments[].churn_reasons` | string | No |  |
| `segments[].motion_lead` | string | No |  |
| `segments[].motion_score` | number | No | min 0, max 10 |
| `segments[].motion_reason` | string | No |  |
| `segments[].sizing_tam` | number | No | min 0 |
| `segments[].sizing_sam` | number | No | min 0 |
| `segments[].sizing_som` | number | No | min 0 |
| `segments[].sizing_year_one_customers` | number | No | min 0 |
| `confirmed` | object | No |  |
| `confirmed.segment_split` | boolean | No |  |
| `confirmed.win_rate` | boolean | No |  |
| `confirmed.seat_cut` | boolean | No |  |

## `event_portfolio_plan`

**Output**  Wave reserve only. Text and the report widget. Report data includes event rows, costs, planned acceptances, gap, backward plan, missing inputs and timeline.

**Panels**  Target, period, currency, planned acceptances, gap, decision, funnel, dates and plan fields, backward calculation, missing inputs, timeline and limits.

**Snapshots**  [wave.dom](snapshots/event_portfolio_plan.wave.dom.txt) · [wave](snapshots/event_portfolio_plan.wave.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `as_of` | string | Yes | max 8000 characters |
| `accepted_stage` | string | No | max 8000 characters |
| `currency` | string | No | max 8000 characters |
| `period` | string | No | max 8000 characters |
| `target` | number | No | min 0, max 1000000000000000 |
| `event_share` | number | No | min 0, max 100 |
| `types` | array | Yes | min 1 items, max 30 items |
| `types[]` | object | Item | closed object |
| `types[].name` | string | Yes | max 8000 characters |
| `types[].format` | string | Yes | `roundtable`, `workshop`, `partner`, `customer`, `exhibition`, `visit`, `sponsorship`, `panel`, `webinar`, `podcast`, `ama`, `analyst_programme`, `analyst_day`, `own_event`, `large_programme`, `other`, max 8000 characters |
| `types[].events` | number | No | min 0, max 1000000000000000 |
| `types[].contacts_per_event` | number | No | min 0, max 1000000000000000 |
| `types[].relevant_share` | number | No | min 0, max 100 |
| `types[].first_stage_rate` | number | No | min 0, max 100 |
| `types[].accepted_rate` | number | No | min 0, max 100 |
| `types[].cost_per_event` | number | No | min 0, max 1000000000000000 |
| `types[].date` | string | No | max 8000 characters |
| `types[].weekday` | string | No | max 8000 characters |
| `types[].timezone` | string | No | max 8000 characters |
| `backward` | object | No | closed object |
| `backward.type_name` | string | No | max 8000 characters |
| `backward.accepted` | number | No | min 0, max 1000000000000000 |
| `backward.first_stage_rate` | number | No | min 0, max 100 |
| `backward.accepted_rate` | number | No | min 0, max 100 |
| `backward.relevant_share` | number | No | min 0, max 100 |
| `backward.contacts_per_event` | number | No | min 0, max 1000000000000000 |
| `timeline` | array | No | min 0 items, max 100 items |
| `timeline[]` | object | Item | closed object |
| `timeline[].task` | string | Yes | max 8000 characters |
| `timeline[].owner` | string | Yes | max 8000 characters |
| `timeline[].date` | string | Yes | max 8000 characters |
| `timeline[].complete` | boolean | No |  |

## `gtm_motion_diagnostic`

**Output**  Wave reserve only. Text and the report widget. Report data includes scores, the primary motion, ties, secondary motion, adjustments, gaps, warnings and actions.

**Panels**  Mode, primary and secondary motions, score table, adjustment trace, actions, warnings, missing inputs, existing work and limits.

**Snapshots**  [wave.dom](snapshots/gtm_motion_diagnostic.wave.dom.txt) · [wave](snapshots/gtm_motion_diagnostic.wave.txt)

| Parameter | Type | Required | Schema limits and choices |
| --- | --- | --- | --- |
| `stage` | string | Yes | `seed`, `series_a`, `series_b`, `series_c_plus`, `bootstrapped`, max 8000 characters |
| `industry` | string | Yes | `logistics`, `procurement`, `manufacturing`, `healthcare_it`, `government`, `other`, max 8000 characters |
| `acv_usd` | number | No | min 0, max 1000000000000 |
| `cycle_days` | number | No | min 0, max 100000 |
| `nrr_percent` | number | No | min 0, max 1000 |
| `addressable_accounts` | number | No | min 0, max 1000000000 |
| `self_serve` | boolean | No |  |
| `deal_sources` | array | No | min 0 items, max 6 items |
| `deal_sources[]` | object | Item | closed object |
| `deal_sources[].source` | string | Yes | `referrals`, `outbound`, `partnerships`, `inbound`, `product`, `other`, max 8000 characters |
| `deal_sources[].percent` | number | Yes | min 0, max 100 |
| `geography` | string | No | `india`, `us`, `eu`, `middle_east`, `apac`, `global`, max 8000 characters |
| `challenge_type` | string | No | `acquisition`, `organic_disruption`, `retention`, `other`, max 8000 characters |
| `enterprise_focus` | boolean | No |  |
| `lower_complexity_choice` | string | No | `E`, `P`, `I`, `C`, max 8000 characters |
| `current_motions` | array | No | min 0 items, max 4 items |
| `current_motions[]` | string | Item | `E`, `P`, `I`, `C`, max 8000 characters |
