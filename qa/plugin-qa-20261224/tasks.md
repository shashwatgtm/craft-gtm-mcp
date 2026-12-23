# Helix GTM Planning 2.3.0: ten tasks traced

Base reviewed: main e8a691d3db218bc2ee81a7acbd77a9c62dd359cf (build profile "current", 10 tools).

How the traces were made. Every tool answer below came from running the committed code in the sandbox. Each call went through the hosted handler file `netlify/functions/mcp.mjs`, loaded locally and handed a local Request object, so the size, type and length checks ran too. The hosted URL was never called. The tool choice, the panel behaviour and the skill parts were traced by reading the code and the skill files. Sellers are synthetic and described only by type, size and city.

Spread: 9 verticals (SaaS, Telecom, Fintech, Cybersecurity, ITeS, Logistics tech, AI native, Vertical SaaS, Software) and 9 buyer regions (United States, Saudi Arabia, India, Germany, United Kingdom, Singapore and Indonesia and Malaysia, Australia as the uncovered country, Netherlands and Belgium and France, UAE, Canada). Each of the 10 tools is used once. Two tasks have a bad or missing input (5 and 10). Task 7 has a buyer country outside coverage.

## Task 1. PMF Scorecard, SaaS, United States

Prompt (CEO of a Series B HR SaaS, 120 staff, Austin): "Do we have product market fit and should we scale? ARR $4.2M, MRR $350K, monthly logo churn 1.8%, NRR 104%, NPS 38, CAC $9.5K, LTV $41K, activation 62%, trial conversion 14%. HR teams love the compliance checklists but struggle with payroll integration setup."

1. Tool choice: `pmf_scorecard`. The description asks for exactly these inputs, and it says to use this instead of scale_paid_check for a broad check. There is no risk of picking the wrong tool. target_market is an enum without a mid-market option, so the model has to choose smb_saas or enterprise_saas, and the description asks it to confirm the choice with the user.
2. Input: product, target_market smb_saas, current_metrics as text, time_in_market 2_plus_years, customer_feedback, business_model saas, your_sector saas. All of it is valid.
3. Handler: reads 6 figures ("Figures read for the scores"). It uses the smb_saas example ranges in src/pmf-scorecard.ts:49-55, all labelled "Example figures: replace with your own". It gives 7.4/10 "Emerging PMF". The LTV:CAC of 4.3x is computed correctly. Churn of 1.8% is converted to about 19.6% a year, which is correct. Fault: the benchmark cell says "excellent up to 3%", yet 1.8% is rated GOOD because of a hidden 1.5% cap (QA10). Each feedback theme is quoted and answered. The United States region notes cite the FTC with source dates.
4. Panel: the tool has `ui://helix/results/v1.html` and the resource is served. The panel uses textContent only, so it is safe.
5. Verdict: useful with faults (QA10, QA13, QA31).

## Task 2. Launch Commander, Telecom, Saudi Arabia

Prompt (CMO of a telecom operator's enterprise unit): "Plan the 15 March 2027 launch of our private 5G with edge compute for ports and logistics yards in Riyadh and Dammam. Targets: port operators, logistics park operators and petrochemical operations heads. Goals: 25 qualified meetings, 4 paid pilots, SAR 6 million pipeline. Medium team, well funded."

1. Tool choice: `launch_commander`. The skill pr-launch-pack also triggers on "launch plan" and there is no routing line between them (QA19). The model could pick either.
2. Input: a valid date, market_expansion, connectivity, telecom.
3. Handler: dated phases from 2027-01-04 to 2027-04-26. Each goal is filed under its own measure, and SAR is kept. The arithmetic "about 9 in each of 3 segments (25 divided by 3, rounded up)" is correct. Faults: "Saudi Arabia" is split off as a product part and used as a "lead with" message (QA11). The buyer words and problems are generic branch connectivity (SD-WAN, MPLS, "the CIO signs"), which does not fit private 5G for operations buyers (QA37). The Saudi region notes cite CST, ZATCA and the SDAIA transfer regulation, with scope caveats.
4. Panel: has the results panel. The answer runs to about 16,000 characters.
5. Verdict: useful with faults.

## Task 3. Retention Playbook, Fintech, India

Prompt (CRO of a Mumbai collections API fintech, 80 staff): "Churn is 2.6% monthly among Indian mid-market lenders and NBFCs. Reasons: failed UPI autopay mandates not explained, slow reconciliation reports, a cheaper bank owned gateway. Build a retention playbook."

1. Tool choice: `retention_playbook`. renewal-save-plan and account-health-check overlap with it (QA19).
2. Input: churn_reasons comma separated, as the schema tells the model.
3. Handler: the three reasons become one ("Reason 1: ...whole string...") and are classified as a price objection with a value review email. Two causes get no answer (QA1). Rerunning with semicolons gives three separate reasons. The churn arithmetic is correct: 2.6% monthly is about 27.1% a year. The thresholds are labelled as illustrations. The India notes cite the RBI outsourcing directions and the DPDP Rules 2025, and they warn that the RBI directions exclude NBFCs.
4. Panel: none for this tool, so the answer is shown as Markdown.
5. Verdict: fails as given (wrong structure for the user's reasons). With semicolons it is useful.

## Task 4. Competitive Intel, Cybersecurity, Germany

Prompt (CEO of a Berlin MDR provider): "Battle cards against a US based MDR platform vendor, a large German IT services firm and an in house SOC build. We win on German language analysts and German data residency, and we lose on integrations and OT coverage."

1. Tool choice: `competitive_intel`. The description refers to competitive_trap_setter, which is not in this connector (QA16).
2. Input: valid. competitor_details is long text, and the limit for it is 100,000 characters.
3. Handler: one card per competitor. Each detail is routed to the right card. Claims are marked "Seller claim, unverified". Faults: the first competitor is renamed "a US" throughout, including in the talk track (QA2). The stated weakness on OT coverage is not used for the OT objection (QA36).
4. Panel: has the results panel.
5. Verdict: fails for card 1 (garbled rival name in a buyer script). Useful with faults otherwise.

## Task 5. Partner Architect, ITeS, United Kingdom (bad input)

Prompt (MD of a Bengaluru finance and accounting outsourcing practice, 1,800 staff): "Design a referral partner program for UK mid-market retailers. Deals are GBP 40,000 to 60,000 a year. Goal: 6 referred clients in 12 months."

1. Tool choice: `partner_architect`.
2. Input: your_deal_size is "GBP 40,000 to 60,000 a year", which the server refuses as intended: "your deal size must be one amount, not a range (for example $75,000)". The example is in dollars for a GBP user (minor, same root as QA23). Rerun with "GBP 50,000 a year".
3. Handler: two tiers, labelled as examples. "Partner earns: Terms ... await commercial confirmation", so no example commission is given, although the description promises one (QA8). The worked figure "10 ... deals are £500,000 ... as an example" keeps GBP correctly. Fault: "The name suggests voice and conversations" adds contact centre partners that do not fit (QA9). The UK notes cite the ICO Article 28 guidance.
4. Panel: none.
5. Verdict: useful with faults. The refusal of a range is correct.

## Task 6. Customer Interview Kit, Logistics tech, Singapore, Indonesia, Malaysia

Prompt (CEO of a 45 person Singapore startup selling dock scheduling software to 3PLs): "Discovery interview guide for warehouse operations directors. Hypotheses: dock congestion costs more than driver overtime; operations directors own the scheduling budget; Indonesian sites still schedule on spreadsheets."

1. Tool choice: `customer_interview_kit`. The description refers to icp_interview_synthesizer, which belongs to another connector (QA16).
2. Input: valid, with hypotheses separated by semicolons as the schema says.
3. Handler: the kit opens with neutral questions and an evidence table. Fault: the three hypotheses are merged into one, and one per line gives the same result (QA7). The region section covers Singapore only, although Jakarta and Kuala Lumpur are named.
4. Panel: none.
5. Verdict: useful with faults.

## Task 7. Crisis Planner, AI native, Australia (uncovered country)

Prompt (CEO of a Bengaluru AI native support automation firm, 60 staff, serving Australian contact centres): "Crisis plan for data breach, model failure and service outage. ISO 27001, SOC 2, Australian Privacy Act."

1. Tool choice: `crisis_planner`. The schema has no market or country field.
2. Input: valid.
3. Handler: three playbooks. Every time in the plan is labelled as an example. The compliance items are named, and counsel confirms notice duties. Fault: Australia appears only in the company text, which the region reader ignores. Instead of "not covered", the answer ends: "Which region applies: India, Southeast Asia, ... Add it to your description and rerun." (QA14). For comparison, launch_commander with "contact centres in Australia" correctly says "Australia is outside the regions we cover today".
4. Panel: none.
5. Verdict: useful with faults (it breaks the owner's not covered rule).

## Task 8. CRAFT GTM Analyzer, Vertical SaaS, Netherlands, Belgium, France

Prompt (CEO of an Amsterdam dental practice software firm, 70 staff): pastes an H1 2027 plan with owner, goals, budget of EUR 180,000, channels and timeline, then asks "Is this plan board ready?"

1. Tool choice: `craft_gtm_analyzer`. This matches the listing's default prompt "Review my GTM plan".
2. Input: valid, 490 characters.
3. Handler: 28/50. Character and Timeline are found, and Artifact is 0. Fault: the plan's line "Goals: 40 demos, 8 new DSO contracts." is quoted, yet the answer says "Not found: a KPI, metric or goal" (QA12). The region notes cover the Netherlands, Belgium and France.
4. Panel: none.
5. Verdict: useful with faults.

## Task 9. Scale Paid Check, SaaS, UAE and Saudi Arabia

Prompt (CEO of a Dubai procurement SaaS, 50 staff): "Here are our 10 customers (annual contracts) and churn reasons. Should we scale paid? Paid CAC 28,000, blended 16,000, gross margin 78%, test cap 60,000."

1. Tool choice: `scale_paid_check`. The description clearly separates it from pmf_scorecard.
2. Input: 10 rows, annual billing, as_of 2026-12-01. All rows are accepted.
3. Handler: I checked the figures by hand. Monthly churn of 1.84% from 8 of 10 kept is right. The capped LTV of $73,917 over 22 months is right. The required CAC of $48,672 (4,056 x 12) and the payback of 6.9 months are right. Both segments get "Small capped test" with "a lead, not proof", and the example lines are clearly labelled. Faults: amounts are shown in US dollars with no basis (QA23). The nested playbook says "Billing cadence: not supplied" (QA33). The interview guide merges the hypotheses (QA7).
4. Panel: none. structuredContent is returned.
5. Verdict: useful and correct on the arithmetic, with minor faults.

## Task 10. Segment and Seat Cut Check, Software, United States and Canada (missing input)

Prompt (CRO of contact centre QA software, Toronto and Boston): "Which segment should we back, US banks and insurers or Canadian telecom and utilities, and is per seat pricing safe if AI cuts agent seats?" Gross margin is left out, and the seat cut is not confirmed.

1. Tool choice: `segment_and_seat_cut_check`.
2. Input: valid. gross_margin_percent is missing and confirmed.seat_cut is false.
3. Handler: it does not guess. Every profit line reads "Missing: needs gross margin" and the seat cut sums are "Waiting for you". I checked the figures by hand. Payback of 6.5 months (52,000 over 8,000) is right. Seller capacity of 0.7 deals in year one is right. Demand supports 4.3 sellers (8 deals divided by a 24% win rate is about 2.8 opportunities a month) and 2.9 wins, which is right. Amounts are in dollars without saying US or Canadian (QA23). The answer points to the GTM Alpha and ICP Intelligence connectors for the sizing and motion drafts.
4. Panel: none. structuredContent is returned.
5. Verdict: useful and correct.

## Listing review cases (Appendix A5)

All five positive cases ran locally and returned answers with no error: pmf_scorecard, launch_commander, customer_interview_kit, retention_playbook (semicolon reasons, so two reasons were read) and craft_gtm_analyzer. Each ends by asking for a region and a rerun (QA34). Case 2 drops its "synthetic" label from the title (QA35). No tool can serve the three negative cases (a payment, private CRM data, hostile instructions). Every tool is read only, so these depend on the model declining, which is expected.

## Default prompts

All three listing prompts map to a tool: "Review my GTM plan" goes to craft_gtm_analyzer, "Create a launch plan" to launch_commander, and "customer discovery interview guide" to customer_interview_kit.
