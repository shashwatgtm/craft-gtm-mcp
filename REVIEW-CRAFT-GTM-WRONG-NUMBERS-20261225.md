# CRAFT GTM wrong numbers review, 25 Dec 2026

Read only release review of `codex/craft-gtm-wrong-numbers-20261225` at 47b654ae against the live release `release/craft-gtm-mcp-20261224-r2` at e3ef6294. Owner pick "plugin wrong numbers", CRAFT GTM part. QA source: `claude/plugin-qa-20261224` at da8b743e, folder `qa/plugin-qa-20261224` (read with git show).

Preconditions (git ls-remote, checked first): the wrong numbers branch was at 47b654ae, the release branch at e3ef6294 and the review branch did not exist. The restyle branch was at c446e5ee and has e3ef6294 as an ancestor.

Nothing was merged, tagged, deployed or published. No netlify command or deploy script was run. Branches were fetched by exact name.

## Verdict: NOT READY

| Severity | Count |
|---|---|
| BLOCKER | 0 |
| MAJOR | 3 |
| MINOR | 7 |

The A1, A3, A4, A6 and A7 fixes work, and most of A2 and A5 work too. Three changes go wrong: A2 drops the whole number rounding of amounts, A5 passes the product into the nested retention draft, and A5 prints the yearly loss with float noise. Each is either outside the brief or adds a new number display defect to a wrong numbers job.

## Findings

| ID | Severity | File and line | Finding |
|---|---|---|---|
| F1 | MAJOR | src/check-money.ts:10 and :13 (used at src/scale-paid-check.ts:327, src/segment-check.ts:256 and :257) | A2 does more than add a label. The old formatters rounded to whole units (and rates to 8 significant figures). The new `amount()` prints up to 15 significant figures. Without a currency, an amount that showed as $18,661 now shows as 18,661.4691393763 (currency not supplied), and a CAC ceiling of $11,075 shows as 11,074.6738523501. In my replay this happens in 1,223 of the 3,700 changed answers per profile (scale_paid_check 425, segment_and_seat_cut_check 798), with up to 14 decimal places. That breaks Gate 2 ("any difference from e3ef6294 traced to the A2 label only") and adds false precision to user facing amounts. |
| F2 | MAJOR | src/scale-paid-check.ts:944 | A5 also passes `product` into the nested retention playbook. QA33 asked only for the billing term. Passing the product changes the playbook title, the sector reading (164 answers change their Sector line, for example from logistics tech to "not clear from your inputs", which removes the sector measures, renewal habits and named owner; one answer goes the other way, from "the sponsor" to "the chief operating officer"), the draft wording ("our service" becomes the product text) and the sign off. It produces "The Approval tracking for operations teams team" in 184 answers, and it removes the missing input line about the product name. With this one line removed (a variant I built), every remaining scale_paid_check difference traces to A2, A5 billing or MISSING, or A6. With the line present, all 625 changed scale_paid_check answers carry product effects. This is outside the brief. |
| F3 | MAJOR | src/scale-paid-check.ts:933 and :936 | The measured yearly loss is passed and echoed without rounding. The user facing line "Inputs used ... Current churn rate" shows "33.33333333333333% annual customer churn" when 2 of 6 customers stop (reproduced with a fresh 6 row input; also present once in the corpus). The same string reaches `structuredContent.handoff.retention_playbook.current_churn_rate`. The project's own rule (src/utils.ts, pct) is that a printed percentage never shows float noise. |
| F4 | MINOR | src/rw-launch.ts:1145 | Part of QA32 still reproduces at the head: "on an usage based model" (retention_playbook with business_model usage_based). It is a grammar item, not a number. The brief listed QA32 under A6. |
| F5 | MINOR | src/check-money.ts:6 | A supplied currency that is not exactly three letters or one symbol ("US$", "Rs.", "dollars") is dropped, and the answer says "(currency not supplied)", which is false. Any three letters are accepted as a currency ("XYZ"), and the case is kept as typed ("aed 1,402.2"). No amount is converted in any case. |
| F6 | MINOR | src/interview-kit.ts:90 and :91 | The QA7 change fixes the reported case (3 claims now give 3 hypotheses). But a single comma separated keyword list is now split into one hypothesis per keyword, because splitItems in src/context.ts:42 to :45 splits short comma pieces and the old merge guard is gone. In my replay 16 real inputs changed this way (for example "freight visibility, shipment tracking, ETA, milestone, exception alert" became 5 hypotheses, including "ETA"). The schema documents only lines and semicolons as separators. |
| F7 | MINOR | src/rw-launch.ts:1078 | The QA1 comma split turns punctuation only items into full reasons, each with a draft message ("alpha, -, +, #" gives Reason 2 "\-"). It was seen only on injection probes (8 retention_playbook answers in the corpus). |
| F8 | MINOR | src/tools.ts:339 | The new hint "Metric value in the stated unit" refers to a unit, but the metric object has no unit field (it has counts and period). The wording is unclear. The rest of that description ("Give rates as percentages") matches the code, which reads both fractions and percentages. |
| F9 | MINOR | src/rw-launch.ts:1152 with src/scale-paid-check.ts:936 | The nested draft now reads "You report churn of 20% annual customer churn" (churn twice). |
| F10 | MINOR | public/tools/pmf-scorecard/index.html:446, :450, :454, :459 | The build report says lines 446 to 450. The ten changed cells are on four lines: 446, 450, 454 and 459. The content is correct (see Gate 4). |

## Gate results

| Gate | Result |
|---|---|
| 1 Descriptions | PASS with one MINOR (F8). 76 replacements and 2 new fields, listed in full below. No new promise and no invented number. "Default 12" and "default 0.80" were removed; the MCP path calls the check with useExampleLines false (src/server.ts:228), so the old wording promised a default that the MCP path never applied. |
| 2 Currency fields | FAIL on the "label only" clause (F1). Absent or null currency: byte equal to the plain call in all 4,190 recorded paid and segment calls. Empty or blank currency: never read as a currency; the answer gets the standard "Missing input: currency" banner. Currency AED: no number changes in any of the 1,725 successful answers once labels are removed. |
| 3 Answers | FAIL (F1, F2, F3). All 3,700 differences per profile are traced to an item below. Every other answer (13,610 per profile) is byte equal to e3ef6294. 42 samples are quoted. |
| 4 PMF page and Helix Paper | PASS. Only ten td cells of the saved answer changed. No CSS, style, class or script change. Header, footer, buttons and cards were checked at 375 and 1440 with screenshots. |
| 5 Audit and tests | PASS. npm audit and npm audit --omit=dev report 0 at every severity at both commits. Failing test sets are identical at e3ef6294 and the head in all three profiles. |
| 6 Tests first | PASS. All 18 new tests fail at e3ef6294 and pass at the head in current, slice and wave. Five were worked by hand. |
| 7 Plain English | PASS. No dash punctuation, exclamation mark, client or prospect name, default or invented figure in new user facing strings. One person's name was removed from two descriptions. Number display problems are filed under Gate 3. |
| 8 Restyle overlap | Three shared files, listed below. |

## How I checked

* Built e3ef6294 and 47b654ae in all three build profiles (current, slice and wave, chosen with HELIX_PROFILE at build time) in separate worktrees. `scripts/check-current-dist.mjs` passes at the head (256 committed dist files equal a fresh current build) and at e3ef6294 (252).
* My own runner: I recorded every `tools/call` request that the full e3ef6294 test suite sends to the MCP server, through a server side hook. That gave 21,325 requests and 17,310 unique calls across 12 tool names, plus about 50 injection probe names. I replayed every call against both commits side by side in each profile, normalising only the per build hash in wave widget addresses. The build's fixtures were not used as evidence.
* I could not find the build's 1,692 call corpus (564 per profile) in the repository, so its 390 count is not reproduced directly. In my corpus every changed call changes in the same way in all three profiles, which is consistent with 390 being 130 in each of three profiles. My counts per profile: pmf_scorecard 1,034 of 1,321, customer_interview_kit 940 of 1,129, segment_and_seat_cut_check 1,093 of 2,091, scale_paid_check 625 of 2,099, retention_playbook 8 of 2,010. launch_commander (1,640 calls) and craft_gtm_analyzer (1,123 calls) have 0 changed answers in my corpus. Their changes were checked with direct calls (analyzer) and by reading the code (launch).

## QA reproduction at e3ef6294 and at the head

| Item | QA | At e3ef6294 | At 47b654ae |
|---|---|---|---|
| A1 | QA10 | Reproduces: monthly 1.8% scored 7/10 beside "healthy up to 5%, excellent up to 3%"; NRR row "at least 100% to avoid shrinking" | Fixed: "9 up to 1.5%, 7 up to 5%, 5 up to 8%, 3 above 8%"; NRR "9 from 100%, 5 from 75% to below 100%, 3 below 75%". Across 1,034 changed PMF answers no score, label or verdict moved. |
| A2 | QA23 | Reproduces: "$" on every amount; "in dollars" in schema | Label fixed. Rounding regression (F1). |
| A3 | QA8 | Reproduces in the description only; the handler already says "Terms for Referrer await commercial confirmation" | Fixed in the description and the deal size hint |
| A4 | QA26 | Reproduces | Fixed: example values removed or replaced by unit and form hints |
| A5 | QA33 | Reproduces: "Billing cadence: not supplied" with annual billing | Fixed. Out of scope product handoff (F2), float noise (F3) |
| A6 | QA32, QA29 | Reproduces | Counts, singular nouns, ranges and unscored cells fixed; "an usage" remains (F4) |
| A7 | QA1 | Reproduces: 3 comma separated causes gave 1 reason | Fixed: 3 reasons (side effect F7) |
| A7 | QA7 | Reproduces: 3 semicolon claims gave 1 hypothesis | Fixed: 3 (side effect F6) |
| A7 | QA12 | Reproduces: Result 6/10 "Vague goals", "Not found: a KPI, metric or goal" | Fixed: Result 8/10 "Clear goals" |

## Gate 2: the two schema changes for the A2A record

Both properties are optional and are not added to `required`. The new fields are the same in current, slice and wave.

1. `scale_paid_check` `inputSchema.properties.currency`
   - Old JSON: absent (no property)
   - New JSON: `{"type":"string","description":"Optional: your own currency for all amounts. Supply its three letter code or currency symbol as text. No amounts are converted."}`
2. `segment_and_seat_cut_check` `inputSchema.properties.currency`
   - Old JSON: absent (no property)
   - New JSON: `{"type":"string","description":"Optional: your own currency for all amounts. Supply its three letter code or currency symbol as text. No amounts are converted."}`

Both tools also add `currency` to structuredContent (null when absent). In segment_and_seat_cut_check the motion handoff field `acv_usd` is now Missing unless the currency is USD. That follows from A2 (an amount is no longer assumed to be dollars).

## Gate 3: trace of all 3,700 changed answers per profile

| Tool | Changed per profile | Items traced |
|---|---|---|
| pmf_scorecard | 1,034 | A1 bands and excellent mark wording; A6 "not scored" cells and "1 paying customer" |
| customer_interview_kit | 940 | A6 QA29 ranges (all 940); A7 QA7 hypotheses (52, of which 36 are injection probes and 16 are real comma lists, F6) |
| segment_and_seat_cut_check | 1,093 | A2 label, per unit of CAC wording, ratios shown as x, acv usd Missing; A6 counts; rounding removed in 798 (F1) |
| scale_paid_check | 625 | A2 label (625), rounding removed (425, F1); A5 billing cadence (625), measured annual loss (625), MISSING window (2), float noise (1, F3); A6 counts and nested ranges; product handoff in all 625 (F2) |
| retention_playbook | 8 | A7 QA1 comma reasons (8; 6 are injection probes) |
| launch_commander | 0 in corpus | A6 day plural at src/rw-launch.ts:651, read in the diff (needs a planning date exactly one day away, which cannot be produced on the review date) |
| craft_gtm_analyzer | 0 in corpus | A7 QA12, checked with a direct call |

The A5 commit stays in scope for billing and the measured loss, but not for the product (F2). A7 stays in scope apart from side effects F6 and F7.

### 42 sample traces (tool output, changed words before and after)

Call numbers refer to my replay corpus. "x N" is how many changed answers share the same change.

| # | Tool | Item | Call | Before | After |
|---|---|---|---|---|---|
| 1 | pmf_scorecard | A1 | 10 (x 557) | Not scored \| healthy from 60%, excellent | Not scored \| 9 from 80%, 7 from 60%, 5 |
| 2 | pmf_scorecard | A1 | 167 (x 364) | Not scored \| healthy from 50, excellent | Not scored \| 9 from 70, 7 from 50, 5 |
| 3 | pmf_scorecard | A1 | 1 (x 310) | Monthly example: healthy up to 3%, | Monthly example: 9 up to 1%, 7 up to 3%, |
| 4 | pmf_scorecard | A1 | 1179 (x 5) | excellent mark of 3% (Example figure | excellent mark of 1.5% (Example figure |
| 5 | pmf_scorecard | A1 | 10624 (x 3) | 108% is above the excellent mark of 90% | 108% is above the excellent mark of 100% |
| 6 | pmf_scorecard | A1 | 15802 (x 49) | LTV:CAC Ratio \| 10.0x \| 9/10 \| healthy from 3x, excellent from 5x | LTV:CAC Ratio \| 10.0x \| 9/10 \| 9 from 5x, 7 from 3x, 5 from 2x, 3 below 2x |
| 7 | pmf_scorecard | A6 QA29 | 10 (x 534) | NOT PROVIDED \| - \| - \| - | NOT PROVIDED \| not scored \| not scored \| not scored |
| 8 | pmf_scorecard | A6 QA29 | 15802 (x 49) | \| $300,000 \| - \| - \| | \| $300,000 \| not scored \| not scored \| |
| 9 | pmf_scorecard | A1 | page example | NPS 44 \| 5/10 \| healthy from 50, excellent from 70 | NPS 44 \| 5/10 \| 9 from 70, 7 from 50, 5 from 30, 3 below 30. A known sample below 30 responses is not scored |
| 10 | customer_interview_kit | A6 QA29 | 9 (x 940) | Confirmed interview timing (45-60 min recommended) | Confirmed interview timing (45 to 60 min recommended) |
| 11 | customer_interview_kit | A6 QA29 | 9 (x 940) | Core Questions (25-30 min) | Core Questions (25 to 30 min) |
| 12 | customer_interview_kit | A6 QA29 | 9 (x 940) | wait 3-5 seconds | wait 3 to 5 seconds |
| 13 | customer_interview_kit | A7 QA7 | direct call | 1 hypothesis for three semicolon separated claims | 3 hypotheses |
| 14 | customer_interview_kit | A7 QA7 (F6) | 12841 | 1 hypothesis for a five keyword comma list | 5 hypotheses, one of them "ETA" |
| 15 | customer_interview_kit | A7 QA7 | 11550 | Hypothesis 1: "alpha; x; x; x; xx; xx; xx; beta" | Hypothesis 1: "alpha" |
| 16 | retention_playbook | A7 QA1 | 10712 | Reported observations: "reps went back to paper, too expensive". | Reported observations: "reps went back to paper"; "too expensive". |
| 17 | retention_playbook | A7 QA1 | 10759 | Reason 1: "cost grew, explanations were weak" | Reason 1: "cost grew" (and Reason 2: "explanations were weak") |
| 18 | retention_playbook | A7 QA1 | direct call | 1 reason heading for three comma separated causes | 3 reason headings |
| 19 | retention_playbook | A7 QA1 (F7) | 11654 | speaks to reason 1: start there. | speaks to reason 1, reason 2, ... reason 8: start there. |
| 20 | segment_and_seat_cut_check | A2 | 5609 (x 771) | ARR: 9.0 months ($45,000 CAC over $5,000 | ARR: 9.0 months (45,000 (currency not supplied) CAC over 5,000 |
| 21 | segment_and_seat_cut_check | A2 | 5609 (x 771) | that target implies: $1,350,000 (30 customers at | that target implies: 1,350,000 (currency not supplied) (30 customers at |
| 22 | segment_and_seat_cut_check | A2 | 5609 (x 771) | TAM $360,000,000; SAM $90,000,000 | TAM 360,000,000 (currency not supplied); SAM 90,000,000 (currency not supplied) |
| 23 | segment_and_seat_cut_check | A2 | 5609 (x 771) | gross retention \| $0.96 \| $1.44 \| | gross retention \| 0.96x \| 1.44x \| |
| 24 | segment_and_seat_cut_check | A2 | 5609 (x 771) | gross profit per dollar of CAC than | gross profit per unit of CAC than |
| 25 | segment_and_seat_cut_check | A2 | 1769 (x 976) | Gross profit per $1 of CAC, added | Gross profit per unit of CAC, added |
| 26 | segment_and_seat_cut_check | A2 | 5609 (x 483) | "series-a"; acv usd: 60,000; deal cycle days | "series-a"; acv usd: Missing; deal cycle days |
| 27 | segment_and_seat_cut_check | A2 | 1769 (x 143) | average contract value: 12,000; icp percentage | average contract value: 12,000 (currency not supplied); icp percentage |
| 28 | segment_and_seat_cut_check | A2 (F1) | 5609 (x 771) | only while its CAC stays under $11,075, which is | only while its CAC stays under 11,074.6738523501 (currency not supplied), which is |
| 29 | segment_and_seat_cut_check | A2 (F1) | 14432 (x 27) | over $3,333 of contract revenue a month | over 3,333.33333333333 (currency not supplied) of contract revenue a month |
| 30 | scale_paid_check | A2 | 42 (x 394) | (MRR) on 2026-10-01: $8,000 across 4 paying | (MRR) on 2026-10-01: 8,000 (currency not supplied) across 4 paying |
| 31 | scale_paid_check | A2 | 42 (x 394) | Average monthly fee: $2,000 across 5 window-base | Average monthly fee: 2,000 (currency not supplied) across 5 window-base |
| 32 | scale_paid_check | A2 (F1) | 42 (x 394) | Capped LTV (14-month cap): $18,661 | Capped LTV (14-month cap): 18,661.4691393763 (currency not supplied) |
| 33 | scale_paid_check | A5 QA33 | 15 (x 461) | Billing cadence: not supplied. | Billing cadence: monthly. |
| 34 | scale_paid_check | A5 QA33 | 42 (x 398) | \| Churn \| 1.8% monthly \| Billing system | \| Churn \| 20% annual customer churn \| Billing system |
| 35 | scale_paid_check | A5 QA33 | 1624 (x 2) | You report churn of 0.0% monthly. | MISSING: no customers at the start of the annual window. |
| 36 | scale_paid_check | A5 (F3) | 14190 (x 1) | Current churn rate: "3.3% monthly" | Current churn rate: "33.33333333333333% annual customer churn" |
| 37 | scale_paid_check | A6 QA32 | 42 (x 399) | the window: 1 customers. | the window: 1 customer. |
| 38 | scale_paid_check | A6 QA32 | 42 (x 394) | log why each of the 1 lost window accounts left | log why the lost window account left |
| 39 | scale_paid_check | A6 QA32 | 1628 (x 85) | 1 of 1 signing cohorts have reached month 12 | 1 of 1 signing cohort has reached month 12 |
| 40 | scale_paid_check | A5 (F2) | 42 (x 193) | # Retention playbook: Regional fleets | # Retention playbook: Dispatch planning software for regional logistics fleets |
| 41 | scale_paid_check | A5 (F2) | 1624 (x 184) | Your account team | The Approval tracking for operations teams team |
| 42 | scale_paid_check | A5 (F2) | 2956 (x 36) | Sector: read from your inputs as logistics tech | Sector: not clear from your inputs (name the industry for sector notes) |
| 43 | craft_gtm_analyzer | A7 QA12 | direct call | Result (what success is) \| 6/10 \| Note \| Vague goals | Result (what success is) \| 8/10 \| Yes \| Clear goals |
| 44 | launch_commander | A6 | code only | is about ${days} days away | is about ${days} ${plural(days, 'day', 'days')} away |

## Gate 4: PMF page and the Helix Paper review gate

`git diff e3ef6294 47b654ae -- public/tools/pmf-scorecard/index.html` changes four lines (446, 450, 454, 459). Within them only the text of ten td cells changes: NPS benchmark (1), LTV score, benchmark and status (3), CAC score, benchmark and status (3), LTV:CAC benchmark (1), Retention benchmark (1), Activation benchmark (1). No other file under public changed. There is no CSS, style attribute, class, script, link or heading change. I ran the page's own stored example input (the data-example block) through the head: every row of the saved answer matches the live answer, cell for cell (7 rows, 0 mismatches). I did the same at e3ef6294, where the old page also matched its own answer.

Helix Paper gate, word for word from HELIX-PAPER-BRAND-GATE-20261225.md: "List every colour and font family in the shipped CSS and inline styles. Any colour not in the list above (or a warm status colour named in the build report), any blue or navy below the hero, or any font other than Fraunces and Instrument Sans is a BLOCKER. Check the header, footer, buttons and cards against the parts list at 375 and 1440, with screenshots."

For this job any colour or font change is a BLOCKER. This branch changes no colour and no font. The six stylesheets the page links (assets fonts.css, helix.css, jtbd.css, helix-report.css, helix-look.css, site-access.css) are byte identical at both commits. The page has no inline style block and no style attribute. So the gate passes for this job.

The full inventory is below. It is unchanged from e3ef6294 and is shared with every page that links these stylesheets; it is noted for the Helix Paper restyle branch, not as a finding here.

* Core colours present: #FBF7F1, #F3EADF, #FFFDF9, #1D1416, #5A4B4E, #641220, #F2C6BF, #F8E1DA, #F3F0EB, #D8E8EE.
* Colours outside the core list, already present at e3ef6294: #000, #0e1b2b, #14213d, #15182a, #1a0e10, #211b20, #261619, #2a1020, #2a1216, #30282e, #392d34, #3a0f1a, #3a2226, #4a0c17, #553b46, #746873, #9a8a8d, #a73347, #a85660, #aa959e, #baabb1, #c1121f, #cbb9bc, #cfe6f5, #e0303d, #e2d2d2, #e6eaf2, #ead9d5, #ebc6be, #edbeb4, #ee6a76, #eef1f6, #f2aab3, #f4b9c0, #f6d4d8, #f6d9d2, #f6e1dd, #f8dadd, #f8f2e9, #faf8f6, #ffc6be, #ffd699, #fff, #ffffff, #fff4ee, #fff4ef, #fff8f4. There are also rgba tints of oxblood, ink and the navy and blue values above.
* Font families in the CSS: Fraunces, Instrument Sans, Archivo (with an Archivo fallback face), IBM Plex Mono, VT323 (with a fallback face), ui-monospace stack. Rendered on this page: Instrument Sans, Fraunces, Georgia (fallback in a stack) and ui-monospace.
* Rendered at 375 and 1440 (headless Chromium, external requests blocked): the header has ink text on page #FBF7F1; the footer has muted #5A4B4E text and a sand #F3EADF band; the primary button is oxblood #641220 with #FFF8F4 text, and the secondary buttons have oxblood text and borders; the cards and tables are cream #FFFDF9 with ink text. Computed styles of these parts, the set of rendered colours and the fonts are identical at e3ef6294 and the head at both widths. The full page height is identical (13,814 px at 375, 10,008 px at 1440). The only pixel differences are in the animated score card in the hero, which also differs between two renders of the same commit. The changed tables sit in the hidden example answer. The screenshots are kept in the review session, not in this branch, because this branch adds one file only.

## Gate 5: audit and tests

npm audit and npm audit --omit=dev report 0 info, 0 low, 0 moderate, 0 high and 0 critical at both e3ef6294 and 47b654ae. package.json and package-lock.json do not change.

I ran npm test (node --test) at both commits in each profile, after building that profile. Node 22.24.

| Profile | Commit | Tests | Pass | Fail | Skipped | Todo |
|---|---|---|---|---|---|---|
| current | e3ef6294 | 12,133 | 12,042 | 23 | 67 | 1 |
| current | 47b654ae | 12,181 | 12,090 | 23 | 67 | 1 |
| slice | e3ef6294 | 12,133 | 12,042 | 23 | 67 | 1 |
| slice | 47b654ae | 12,181 | 12,090 | 23 | 67 | 1 |
| wave | e3ef6294 | 12,164 | 11,991 | 105 | 67 | 1 |
| wave | 47b654ae | 12,212 | 12,039 | 105 | 67 | 1 |

The failing test names and files are identical at e3ef6294 and the head in every profile, so no test that passed at e3ef6294 fails at the head. The head adds 48 passing tests: the 18 new wrong numbers tests and 30 parameterised cases.

The r2 build reported 21 accepted private data failures at e3ef6294. Confirmed: in current and slice, 21 of the 23 failures are private data (the in-field gate, 18 red team cases and 2 data file cases). The other 2 fail at both commits from a floating point last digit in this environment. The front door test shows capped LTV differing in the 14th significant digit. The missing input byte test fails on the digest of the same scale_paid_check answer, most likely for the same reason. Wave adds 82 failures at both commits. They are byte and inventory baselines pinned to the current profile (wave lists two more tools and widget metadata).

### Failing tests, current and slice (identical at both commits; row 2 is the todo, not counted)

| # | Test | File | Cause |
|---|---|---|---|
| 1 | scripts/test-in-field.mjs | scripts/test-in-field.mjs | missing private work folder (HELIX_WORK not set); private data |
| 2 | SaaS billing contract, paraphrase | tests/field-evals.test.mjs | TODO test, not counted as a failure |
| 3 | scale_paid_check preserves the bytes of a complete call | tests/missing-input-rule.test.mjs | floating point last digit in this environment (front door shows capped LTV differing in the 14th digit; the byte test is a digest of the same answer), same at both commits |
| 4 | all eighteen fixtures retain main figures with only W2/W3 verdict changes | tests/scale-paid-check-front-door.test.mjs | floating point last digit in this environment (front door shows capped LTV differing in the 14th digit; the byte test is a digest of the same answer), same at both commits |
| 5 | Spec Section 3 and Section 5 (rt01: leap day 29 Feb date arithmetic and cohort checkpoints) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 6 | Spec Section 2 and Section 4 (rt02: duplicate customer ID row rejection and paused/resumed status) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 7 | Spec Section 7 and Section 8 (rt03: single segment untagged group and whole base money block) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 8 | Spec Section 7 and Section 9 (rt04: group boundary at 5 customers vs under 5 too few to read) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 9 | Spec Section 5 and Section 6 (rt05: cohort maturity boundary with only one mature cohort) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 10 | Spec Section 4 and Section 6 (rt06: annual billing shape test skip and 89-day vs 90-day stop boundary) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 11 | Spec Section 2 (rt07: row checks rejecting zero and negative monthly_fee) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 12 | Spec Section 2 (rt08: row checks rejecting duplicate customer IDs after first occurrence) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 13 | Spec Section 2 (rt09: row checks rejecting invalid date formats and date ordering violations) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 14 | Spec Section 11 (rt10: churn_reasons splitting with commas in numbers, semicolons, and newlines) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 15 | Spec Section 8 and Section 9 (rt11: blended CAC contrast vs paid-only CAC payback verdict) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 16 | Spec Section 8 (rt12: test_cap smaller than one opportunity cost warning) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 17 | Spec Section 6 (rt13: stop rule shape test tie between months 1 to 6 and months 7 to 12) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 18 | Spec Section 7 (rt14: seasonal tag boundary at exactly half of max monthly_starts and untagged rows) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 19 | Spec Section 8 (rt15: zero window churn where kept equals base and monthly churn c equals 0) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 20 | Spec Section 5 and Section 6 (rt16: month-12 revenue kept diverging from logo retention) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 21 | Spec Section 4 and Section 5 (rt17: customers stopped before month 6 and resumed before month 9) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 22 | Spec Section 10 (rt18: metric definitions missing fields and churn vs retention disagreement) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 23 | 13. data/*.json files run without error and echo the rows received | tests/scale-paid-check.test.mjs | private data/*.json fixture absent (ENOENT); private data |
| 24 | 14. [company] churn_reasons produce three '\#\#\# Reason' headings in the playbook text matching the three interview hypotheses | tests/scale-paid-check.test.mjs | private data/*.json fixture absent (ENOENT); private data |

### Failing tests, wave (identical at both commits; the paraphrase row is the todo, not counted)

| # | Test | File | Cause |
|---|---|---|---|
| 1 | scripts/test-in-field.mjs | scripts/test-in-field.mjs | missing private work folder (HELIX_WORK not set); private data |
| 2 | listed names, descriptions and complete schemas match the base commit | tests/field-evals.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 3 | SaaS billing contract, paraphrase | tests/field-evals.test.mjs | TODO test, not counted as a failure |
| 4 | pmf_scorecard invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 5 | launch_commander invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 6 | customer_interview_kit invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 7 | retention_playbook invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 8 | partner_architect invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 9 | crisis_planner invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 10 | competitive_intel invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 11 | craft_gtm_analyzer invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 12 | scale_paid_check invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 13 | segment_and_seat_cut_check invalid input parity with e8a691d3 over stdio | tests/invalid-input-parity.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 14 | the live tool inventory and schema bytes match the base | tests/missing-input-rule.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 15 | launch_commander preserves the bytes of a complete call | tests/missing-input-rule.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 16 | partner_architect preserves the bytes of a complete call | tests/missing-input-rule.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 17 | craft_gtm_analyzer preserves the bytes of a complete call | tests/missing-input-rule.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 18 | scale_paid_check preserves the bytes of a complete call | tests/missing-input-rule.test.mjs | floating point last digit in this environment (front door shows capped LTV differing in the 14th digit; the byte test is a digest of the same answer), same at both commits |
| 19 | Tool definitions match live with the added results view links | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 20 | No region byte parity and three runs: launch_commander logistics-tech | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 21 | No region byte parity and three runs: launch_commander fintech | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 22 | No region byte parity and three runs: launch_commander saas | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 23 | No region byte parity and three runs: launch_commander vertical-saas | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 24 | No region byte parity and three runs: launch_commander ai-native | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 25 | No region byte parity and three runs: launch_commander ites | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 26 | No region byte parity and three runs: launch_commander telecom | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 27 | No region byte parity and three runs: launch_commander software | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 28 | No region byte parity and three runs: launch_commander cybersecurity | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 29 | No region byte parity and three runs: partner_architect logistics-tech | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 30 | No region byte parity and three runs: partner_architect fintech | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 31 | No region byte parity and three runs: partner_architect saas | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 32 | No region byte parity and three runs: partner_architect vertical-saas | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 33 | No region byte parity and three runs: partner_architect ai-native | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 34 | No region byte parity and three runs: partner_architect ites | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 35 | No region byte parity and three runs: partner_architect telecom | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 36 | No region byte parity and three runs: partner_architect software | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 37 | No region byte parity and three runs: partner_architect cybersecurity | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 38 | No region byte parity and three runs: craft_gtm_analyzer logistics-tech | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 39 | No region byte parity and three runs: craft_gtm_analyzer fintech | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 40 | No region byte parity and three runs: craft_gtm_analyzer saas | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 41 | No region byte parity and three runs: craft_gtm_analyzer vertical-saas | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 42 | No region byte parity and three runs: craft_gtm_analyzer ai-native | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 43 | No region byte parity and three runs: craft_gtm_analyzer ites | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 44 | No region byte parity and three runs: craft_gtm_analyzer telecom | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 45 | No region byte parity and three runs: craft_gtm_analyzer software | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 46 | No region byte parity and three runs: craft_gtm_analyzer cybersecurity | tests/p1-regions-integration.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 47 | RTM12 event_portfolio_plan.as_of placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 48 | RTM12 event_portfolio_plan.as_of denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 49 | RTM12 event_portfolio_plan.accepted_stage placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 50 | RTM12 event_portfolio_plan.accepted_stage denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 51 | RTM12 event_portfolio_plan.currency placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 52 | RTM12 event_portfolio_plan.currency denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 53 | RTM12 event_portfolio_plan.period placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 54 | RTM12 event_portfolio_plan.period denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 55 | RTM12 event_portfolio_plan.types.0.name placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 56 | RTM12 event_portfolio_plan.types.0.name denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 57 | RTM12 event_portfolio_plan.types.0.date placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 58 | RTM12 event_portfolio_plan.types.0.date denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 59 | RTM12 event_portfolio_plan.types.0.weekday placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 60 | RTM12 event_portfolio_plan.types.0.weekday denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 61 | RTM12 event_portfolio_plan.types.0.timezone placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 62 | RTM12 event_portfolio_plan.types.0.timezone denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 63 | RTM12 event_portfolio_plan.backward.type_name placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 64 | RTM12 event_portfolio_plan.backward.type_name denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 65 | RTM12 event_portfolio_plan.timeline.0.task placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 66 | RTM12 event_portfolio_plan.timeline.0.task denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 67 | RTM12 event_portfolio_plan.timeline.0.owner placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 68 | RTM12 event_portfolio_plan.timeline.0.owner denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 69 | RTM12 event_portfolio_plan.timeline.0.date placeholders | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 70 | RTM12 event_portfolio_plan.timeline.0.date denials | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 71 | RTM12 every listed tool with free text has a fixture and field coverage | tests/qfix-input-evidence.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 72 | structural fixtures cover the complete frozen and actual tools inventory exactly once | tests/release-answer-structure.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 73 | complete tools/list bytes equal the pinned reviewed production contract over HTTP | tests/release-contract.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 74 | complete tools/list bytes equal the pinned reviewed production contract over compiled stdio | tests/release-contract.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 75 | the tools with a required text field are counted for the built profile | tests/required-text.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 76 | event_portfolio_plan: as_of sent empty gets the missing-input refusal | tests/required-text.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 77 | event_portfolio_plan: as_of sent spaces gets the missing-input refusal | tests/required-text.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 78 | event_portfolio_plan: as_of sent tab and new line gets the missing-input refusal | tests/required-text.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 79 | all eighteen fixtures retain main figures with only W2/W3 verdict changes | tests/scale-paid-check-front-door.test.mjs | floating point last digit in this environment (front door shows capped LTV differing in the 14th digit; the byte test is a digest of the same answer), same at both commits |
| 80 | all 24 front-door fixtures preserve the original response bytes apart from the two approved results views | tests/scale-paid-check-front-door.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 81 | launch_commander front door carries the complete no-region answer in its view | tests/scale-paid-check-front-door.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 82 | launch_commander front door includes the requested region's notes in its view | tests/scale-paid-check-front-door.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 83 | Spec Section 3 and Section 5 (rt01: leap day 29 Feb date arithmetic and cohort checkpoints) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 84 | Spec Section 2 and Section 4 (rt02: duplicate customer ID row rejection and paused/resumed status) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 85 | Spec Section 7 and Section 8 (rt03: single segment untagged group and whole base money block) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 86 | Spec Section 7 and Section 9 (rt04: group boundary at 5 customers vs under 5 too few to read) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 87 | Spec Section 5 and Section 6 (rt05: cohort maturity boundary with only one mature cohort) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 88 | Spec Section 4 and Section 6 (rt06: annual billing shape test skip and 89-day vs 90-day stop boundary) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 89 | Spec Section 2 (rt07: row checks rejecting zero and negative monthly_fee) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 90 | Spec Section 2 (rt08: row checks rejecting duplicate customer IDs after first occurrence) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 91 | Spec Section 2 (rt09: row checks rejecting invalid date formats and date ordering violations) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 92 | Spec Section 11 (rt10: churn_reasons splitting with commas in numbers, semicolons, and newlines) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 93 | Spec Section 8 and Section 9 (rt11: blended CAC contrast vs paid-only CAC payback verdict) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 94 | Spec Section 8 (rt12: test_cap smaller than one opportunity cost warning) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 95 | Spec Section 6 (rt13: stop rule shape test tie between months 1 to 6 and months 7 to 12) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 96 | Spec Section 7 (rt14: seasonal tag boundary at exactly half of max monthly_starts and untagged rows) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 97 | Spec Section 8 (rt15: zero window churn where kept equals base and monthly churn c equals 0) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 98 | Spec Section 5 and Section 6 (rt16: month-12 revenue kept diverging from logo retention) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 99 | Spec Section 4 and Section 5 (rt17: customers stopped before month 6 and resumed before month 9) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 100 | Spec Section 10 (rt18: metric definitions missing fields and churn vs retention disagreement) | tests/scale-paid-check-redteam.test.mjs | private red team input file absent from the repository (ENOENT); private data |
| 101 | 13. data/*.json files run without error and echo the rows received | tests/scale-paid-check.test.mjs | private data/*.json fixture absent (ENOENT); private data |
| 102 | 14. [company] churn_reasons produce three '\#\#\# Reason' headings in the playbook text matching the three interview hypotheses | tests/scale-paid-check.test.mjs | private data/*.json fixture absent (ENOENT); private data |
| 103 | all existing tool definitions and all nine answers remain byte identical to the builder baseline | tests/segment-check-independent.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 104 | tools/list grows by exactly one and every existing tool is unchanged | tests/segment-check.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 105 | D2 event_portfolio_plan missing facts uses reader labels | tests/wave4-f6-craft-gtm-mcp.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |
| 106 | D2 hosted refusal gtm_motion_diagnostic | tests/wave4-reader-refusals.test.mjs | byte or inventory baseline pinned to the current profile; wave lists two more tools and widget metadata |

## Gate 6: tests first spot check

I copied the 7 new test files and the new helper into an e3ef6294 worktree. All 18 tests fail there, and all 18 pass at the head in current, slice and wave. Five were worked by hand:

1. "QA10 net retention skips the good band when the cap applies" (tests/wrong-numbers-a1.test.mjs). For smb_saas the retention bands are low 75, medium 85, high 92, and the net row raises high to 100. NRR 74 is below 75, so it scores 3, capped at 5, giving 3. NRR 75 reaches low, giving 5. NRR 96 reaches 92, giving 9, but below 100 the cap gives 5. NRR 100 reaches the raised high of 100, giving 9. Expected 3, 5, 5, 9: matches.
2. "QA32 four of five kept meets 80 percent, one more loss fails" (tests/wrong-numbers-a6.test.mjs). Five customers signed 1 Jan 2025 and one stopped 1 Jan 2026, so on 1 Oct 2026 4 of 5 (80%) are kept against a 0.8 line. One more loss gives 3 of 5 (60%), which fails: "1 loss to fail". The payback line is 1, so "1 month." The window starts 1 Oct 2025 with all 5 paying and loses 1: "1 customer lost". Matches.
3. "QA32 one sale pays back in one month at 500 per month" (tests/wrong-numbers-a6.test.mjs). ACV 6,000 divided by 12 is 500 a month, and CAC 500 divided by 500 is 1.0 month. The cycle is 1 day. A target of 1 customer at a CAC of 500 gives "1 customer at". Matches.
4. "QA29 individual costs are unscored, the ratio is four" (tests/wrong-numbers-a6.test.mjs). LTV 2,400 divided by CAC 600 is 4.0x. The LTV and CAC rows each carry three "not scored" cells, so the text splits into 3 parts. Matches.
5. "QA33 paid retention receives product and billing separately from churn" (tests/wrong-numbers-a5.test.mjs). 1 of 5 window base customers is lost, and 1 / 5 x 100 = 20, so server_loss_share_pct is 20. Matches. This test also pins the product handoff reported in F2.

## Gate 7: plain English in new user facing text

I scanned the 240 added lines under src and public. There are no em or en dashes, no hyphen used as a dash and no exclamation marks in new strings. There are no client or prospect names; the two descriptions that named a person ([person]'s example line) now name no one. No default or invented figure was added: the new band text prints the existing benchmark values and the PMF rules. Hyphenated compounds such as "window-base" are carried over from e3ef6294. The number display problems are F1 and F3. The wording slips are F4, F8 and F9.

## Gate 8: note for R, files changed by both branches

`git diff --name-only e3ef6294 47b654ae` lists 81 files. `git diff --name-only e3ef6294 c446e5ee` (codex/helix-paper-restyle-20261225) lists 119 files. Files in both:

* dist/build-profile.js
* src/build-profile.ts
* public/tools/pmf-scorecard/index.html

The two build-profile files are generated and only carry the build hash: regenerate them after the rebase. On the PMF page, the restyle changes hunks near lines 28 and 327, and this branch changes lines 446 to 459, so the hunks do not overlap. Nothing was merged.

## Gate 1: all 76 description replacements (before and after, by tool and field path)

The two new currency fields are listed under Gate 2. Each path is relative to the tool's entry in tools/list. All three profiles show the same changes.

D1. `competitive_intel` `inputSchema.properties.recent_losses.description`
   - Before: Why you lost deals to competitors: used as your gaps when none are given. Format is text. For example, "two deals paused after budget review".
   - After: Why you lost deals to competitors: used as your gaps when none are given. Format is text.

D2. `craft_gtm_analyzer` `inputSchema.properties.document_content.description`
   - Before: The GTM document or plan to analyze. Paste the full text: the tool reads it and scores it against the framework. Format is text. For example, "Launch invoice review services for manufacturers over six weeks, with a finance owner and weekly exception reviews.".
   - After: The GTM document or plan to analyze. Paste the full text: the tool reads it and scores it against the framework. Format is text.

D3. `crisis_planner` `inputSchema.properties.company.description`
   - Before: Company name. Format is text. For example, "invoice review service".
   - After: Your company name as text.

D4. `crisis_planner` `inputSchema.properties.company_size.description`
   - Before: Affects response team structure. Format is text using one of the listed labels. For example, "startup_under_50".
   - After: Affects response team structure. Format is text using one of the listed labels.

D5. `crisis_planner` `inputSchema.properties.compliance_requirements.description`
   - Before: Optional: Relevant compliance, comma-separated (for example ISO 27001, SOC 2, GDPR). Each item is named in the notification steps. Format is text.
   - After: Optional: Relevant compliance, comma-separated. Each item is named in the notification steps. Format is text.

D6. `crisis_planner` `inputSchema.properties.customer_base.description`
   - Before: Customer type affects communication approach. Format is text using one of the listed labels. For example, "b2b_enterprise".
   - After: Customer type affects communication approach. Format is text using one of the listed labels.

D7. `launch_commander` `description`
   - Before: Helps you decide your launch plan: it takes what you are launching, the launch type, your target segments and your goals, and returns a phased launch plan with tasks, a messaging table and success metrics. Give a date for a dated timeline, or 'TBD' or a quarter such as 'Q2 2027' for a flexible plan. Tasks and messaging follow the sector and business model read from your inputs, and each goal is filed under its own metric. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of craft_gtm_analyzer when you need to create a launch plan from a product, segments and goals.
   - After: Helps you decide your launch plan: it takes what you are launching, the launch type, your target segments and your goals, and returns a phased launch plan with tasks, a messaging table and success metrics. Give a date for a dated timeline, or 'TBD' or a quarter and year for a flexible plan. Tasks and messaging follow the sector and business model read from your inputs, and each goal is filed under its own metric. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of craft_gtm_analyzer when you need to create a launch plan from a product, segments and goals.

D8. `launch_commander` `inputSchema.properties.goals.description`
   - Before: Launch success metrics (for example '40 qualified meetings, $300K pipeline, 5 reference customers'). Format is text.
   - After: Launch success metrics as text. Give each goal with its count, percentage or amount and currency.

D9. `launch_commander` `inputSchema.properties.launch_date.description`
   - Before: Target launch date. Accepts: 'YYYY-MM-DD', 'Q1 2027', 'March 2027', or 'TBD' for planning mode. Format is text in YYYY-MM-DD form. For example, "2026-11-17".
   - After: Target launch date as text. Give a date in YYYY-MM-DD form, a quarter and year, a month and year, or TBD for planning mode.

D10. `launch_commander` `inputSchema.properties.target_segments.description`
   - Before: Target customer segments (comma-separated). Format is text. For example, "manufacturers with 200 to 500 employees".
   - After: Target customer segments (comma-separated). Format is text.

D11. `partner_architect` `description`
   - Before: Helps you decide what partner program to run and how to start it: it takes your company, product, partner model, partner goal and deal size, and returns a partner program with tiers, example commission amounts and KPIs. The structure differs for resellers, referrals, integrations, agencies, affiliates and white label, uses your existing partners when given, and names the partner types that fit your sector's buying committee. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of launch_commander when you need a partner program with tiers, commissions and KPIs.
   - After: Helps you decide what partner program to run and how to start it: it takes your company, product, partner model, partner goal and deal size, and returns a partner program with tiers and KPIs. Commission terms are left for you to confirm. The structure differs for resellers, referrals, integrations, agencies, affiliates and white label, uses your existing partners when given, and names the partner types that fit your sector's buying committee. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of launch_commander when you need a partner program with tiers and KPIs.

D12. `partner_architect` `inputSchema.properties.company.description`
   - Before: Your company name. Format is text. For example, "invoice review service".
   - After: Your company name as text.

D13. `partner_architect` `inputSchema.properties.partner_goals.description`
   - Before: Revenue/growth targets from partners (shown as the target of the first KPI row). Format is text. For example, "recruit three implementation partners in six months".
   - After: Revenue/growth targets from partners (shown as the target of the first KPI row). Format is text.

D14. `partner_architect` `inputSchema.properties.your_deal_size.description`
   - Before: Average deal size as one amount (e.g., '$5000 ACV', '$5K' or '$500/month'; a range is refused). It scales the example commission amounts; the example rates are fixed. Format is text.
   - After: Average deal size as text. Give one amount with its currency and billing period. A range is refused. Commission terms are left for you to confirm.

D15. `pmf_scorecard` `inputSchema.properties.current_metrics.description`
   - Before: Your current metrics, written as text (the tool reads the figures from it). Include any of: MRR, ARR, ACV, churn rate, NPS, CAC, LTV, retention rate, activation rate, DAU/MAU, trial conversion, revenue growth. Example: 'MRR: $50K, Churn: 3%, NPS: 45, CAC: $500, LTV: $3000, Retention: 92%'. A figure that no rule scores is listed as not scored. Format is text.
   - After: Your current metrics, written as text (the tool reads the figures from it). Include any of: MRR, ARR, ACV, churn rate, NPS, CAC, LTV, retention rate, activation rate, DAU/MAU, trial conversion, revenue growth. Give the unit and period with each value and the currency with each amount. A figure that no rule scores is listed as not scored. Format is text.

D16. `retention_playbook` `inputSchema.properties.current_churn_rate.description`
   - Before: Current churn rate (e.g., '5%' or '5% monthly'). Format is text.
   - After: Current churn rate as text. Give the percentage and measurement period.

D17. `retention_playbook` `inputSchema.properties.customer_segment.description`
   - Before: Customer segment to focus on. Format is text. For example, "manufacturers with 200 to 500 employees".
   - After: Customer segment to focus on. Format is text.

D18. `scale_paid_check` `inputSchema.properties.as_of.description`
   - Before: The date the list was pulled (YYYY-MM-DD). Format is text in YYYY-MM-DD form. For example, "2026-11-17".
   - After: The date the list was pulled (YYYY-MM-DD). Format is text in YYYY-MM-DD form.

D19. `scale_paid_check` `inputSchema.properties.blended_cac.description`
   - Before: Optional: blended CAC, shown for contrast only. Format is a JSON number. For example, 24000.
   - After: Optional: blended CAC in your own currency, shown for contrast only. Format is a JSON number.

D20. `scale_paid_check` `inputSchema.properties.customers.description`
   - Before: One row per customer (1 to 2000 items). Format is a JSON array. For example, [{"id":"account-001","signed":"2026-11-17","segment":"manufacturers with 200 to 500 employees","monthly_fee":24000}].
   - After: One row per customer (1 to 2000 items). Format is a JSON array.

D21. `scale_paid_check` `inputSchema.properties.customers.items.description`
   - Before: Format is a JSON object. For example, {"id":"account-001","signed":"2026-11-17","segment":"manufacturers with 200 to 500 employees","monthly_fee":24000}.
   - After: Customer record as a JSON object with an ID, signing date, segment and monthly fee.

D22. `scale_paid_check` `inputSchema.properties.customers.items.properties.id.description`
   - Before: An ID, never a name. Format is text. For example, "account-001".
   - After: An ID, never a name. Format is text.

D23. `scale_paid_check` `inputSchema.properties.customers.items.properties.monthly_fee.description`
   - Before: Monthly fee at signing (annual contracts: the yearly fee divided by 12). Format is a JSON number. For example, 24000.
   - After: Monthly fee at signing in your own currency (annual contracts: the yearly fee divided by 12). Format is a JSON number.

D24. `scale_paid_check` `inputSchema.properties.customers.items.properties.monthly_starts.description`
   - Before: Optional: activity in each of the 12 months before as_of (or before stopped), for the seasonal tag. Format is a JSON array. For example, [12,11,14,13,12,15,14,13,12,14,15,13].
   - After: Optional: activity in each of the 12 months before as_of (or before stopped), for the seasonal tag. Format is a JSON array.

D25. `scale_paid_check` `inputSchema.properties.customers.items.properties.monthly_starts.items.description`
   - Before: Format is a JSON number. For example, 12.
   - After: Activity count for the month. Format is a JSON number.

D26. `scale_paid_check` `inputSchema.properties.customers.items.properties.resumed.description`
   - Before: Optional: date they paid again, if they came back (YYYY-MM-DD). Format is text in YYYY-MM-DD form. For example, "2026-11-17".
   - After: Optional: date they paid again, if they came back (YYYY-MM-DD). Format is text in YYYY-MM-DD form.

D27. `scale_paid_check` `inputSchema.properties.customers.items.properties.segment.description`
   - Before: Segment label. Format is text. For example, "manufacturers with 200 to 500 employees".
   - After: Segment label. Format is text.

D28. `scale_paid_check` `inputSchema.properties.customers.items.properties.signed.description`
   - Before: Signing date (YYYY-MM-DD). Format is text in YYYY-MM-DD form. For example, "2026-11-17".
   - After: Signing date (YYYY-MM-DD). Format is text in YYYY-MM-DD form.

D29. `scale_paid_check` `inputSchema.properties.customers.items.properties.stopped.description`
   - Before: Optional: the first date a payment was due and not paid (for annual contracts, the renewal date they did not renew), YYYY-MM-DD. Format is text in YYYY-MM-DD form. For example, "2026-11-17".
   - After: Optional: the first date a payment was due and not paid (for annual contracts, the renewal date they did not renew), YYYY-MM-DD. Format is text in YYYY-MM-DD form.

D30. `scale_paid_check` `inputSchema.properties.gross_margin.description`
   - Before: Optional (0 to 1): gross margin needed for the money section. Format is a JSON number. For example, 0.8.
   - After: Optional (0 to 1): gross margin needed for the money section. Format is a JSON number.

D31. `scale_paid_check` `inputSchema.properties.metrics.description`
   - Before: Optional: each metric with its name, value, whether it counts customers or revenue, and its period. Format is a JSON array. For example, [{"name":"an approved anonymous manufacturer","value":12}].
   - After: Optional: each metric with its name, value, whether it counts customers or revenue, and its period. Format is a JSON array.

D32. `scale_paid_check` `inputSchema.properties.metrics.items.description`
   - Before: Format is a JSON object. For example, {"name":"an approved anonymous manufacturer","value":12}.
   - After: Metric as a JSON object with its name and numeric value.

D33. `scale_paid_check` `inputSchema.properties.metrics.items.properties.name.description`
   - Before: Metric name. Format is text. For example, "an approved anonymous manufacturer".
   - After: Name of the measure as text. Specify churn or retention when applicable.

D34. `scale_paid_check` `inputSchema.properties.metrics.items.properties.value.description`
   - Before: Metric value. Format is a JSON number. For example, 12.
   - After: Metric value in the stated unit. Give rates as percentages. Format is a JSON number.

D35. `scale_paid_check` `inputSchema.properties.paid_cac.description`
   - Before: Optional: paid-only CAC. Format is a JSON number. For example, 24000.
   - After: Optional: paid CAC in your own currency. Format is a JSON number.

D36. `scale_paid_check` `inputSchema.properties.payback_line_months.description`
   - Before: Optional (default 12): the longest acceptable paid payback in months. 12 is [person]'s example line for a $36,000 contract, not a benchmark. Format is a JSON number.
   - After: Optional: longest acceptable paid payback in months. Format is a JSON number.

D37. `scale_paid_check` `inputSchema.properties.stop_line.description`
   - Before: Optional (default 0.80): share of a cohort that must still pay at month 12. 0.80 is [person]'s example line for a $36,000 contract, not a benchmark. Format is a JSON number.
   - After: Optional: minimum share of the cohort still paying at month 12. Format is a JSON number from 0 to 1.

D38. `scale_paid_check` `inputSchema.properties.test_cap.description`
   - Before: Optional: all-in budget for a capped test. Format is a JSON number. For example, 12.
   - After: Optional: total budget for a capped test in your own currency. Format is a JSON number.

D39. `scale_paid_check` `inputSchema.properties.win_rate_floor.description`
   - Before: Optional (0 to 1): a win rate the buyer is confident paid can reach. Format is a JSON number. For example, 0.8.
   - After: Optional (0 to 1): a win rate the buyer is confident paid can reach. Format is a JSON number.

D40. `scale_paid_check` `inputSchema.properties.win_rate_target.description`
   - Before: Optional (0 to 1): the highest win rate the buyer would believe. Format is a JSON number. For example, 0.8.
   - After: Optional (0 to 1): the highest win rate the buyer would believe. Format is a JSON number.

D41. `segment_and_seat_cut_check` `description`
   - Before: Helps you decide which customer segment to back, and whether your pricing is safe if AI cuts seats: it takes each segment's ACV, sales cycle, accounts, deal source and CAC, its logo, gross and net retention, how you charge in your own words, and your seller ramp, cost and qualified demand, and returns one page per segment with payback, gross profit per dollar of CAC, seller capacity after ramp and cycle, and the renewal if customers cut a share of seats. Ask the person to confirm the segment split, their own win rate and what customers can cut before marking each as confirmed; anything not confirmed or not given is shown as missing, never guessed. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of scale_paid_check when you need segment economics, seller capacity and seat-reduction scenarios.
   - After: Helps you decide which customer segment to back, and whether your pricing is safe if AI cuts seats: it takes each segment's ACV, sales cycle, accounts, deal source and CAC, its logo, gross and net retention, how you charge in your own words, and your seller ramp, cost and qualified demand, and returns one page per segment with payback, gross profit per unit of CAC, seller capacity after ramp and cycle, and the renewal if customers cut a share of seats. Ask the person to confirm the segment split, their own win rate and what customers can cut before marking each as confirmed; anything not confirmed or not given is shown as missing, never guessed. Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of scale_paid_check when you need segment economics, seller capacity and seat-reduction scenarios.

D42. `segment_and_seat_cut_check` `inputSchema.properties.gross_margin_percent.description`
   - Before: Gross margin as a percent (for example 72). Needed for payback and every profit sum. Format is a JSON number.
   - After: Gross margin as a percent. Needed for payback and every profit sum. Format is a JSON number.

D43. `segment_and_seat_cut_check` `inputSchema.properties.segments.description`
   - Before: One item per customer segment (1 to 4). Split by who signs, how they find you, sales cycle and contract value. Format is a JSON array. For example, [{"name":"an approved anonymous manufacturer"}].
   - After: One item per customer segment (1 to 4). Split by who signs, how they find you, sales cycle and contract value. Format is a JSON array.

D44. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.description`
   - Before: Format is a JSON object. For example, {"name":"an approved anonymous manufacturer"}.
   - After: Segment as a JSON object with a name and the available measures.

D45. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.accounts.description`
   - Before: Number of accounts that could buy in this segment. Format is a JSON number. For example, 12.
   - After: Number of accounts that could buy in this segment. Format is a JSON number.

D46. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.acv.description`
   - Before: Average contract value per year, in dollars. Format is a JSON number. For example, 24000.
   - After: Average contract value per year, in your own currency. Format is a JSON number.

D47. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.arr_share_cutting_percent.description`
   - Before: Optional: the percent of this segment's revenue held by accounts that would make that cut (for example 32). Format is a JSON number.
   - After: Optional: the percent of this segment's revenue held by accounts that would make that cut. Format is a JSON number.

D48. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.buyer_cost_per_seat_per_year.description`
   - Before: Optional: what one seat costs the buyer in a year, in salary and overhead, in dollars. Format is a JSON number. For example, 24000.
   - After: Optional: what one seat costs the buyer in a year, in salary and overhead, in your own currency. Format is a JSON number.

D49. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.cac.description`
   - Before: Cost to win one customer in this segment, in dollars. Format is a JSON number. For example, 24000.
   - After: Cost to win one customer in this segment, in your own currency. Format is a JSON number.

D50. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.gross_retention_gate_percent.description`
   - Before: Optional: your own gross retention line for releasing more money (for example 90). Format is a JSON number.
   - After: Optional: your own gross retention line for releasing more money. Format is a JSON number.

D51. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.gross_retention_percent.description`
   - Before: Gross revenue retention as a percent: opening revenue less churn and downgrades, over opening revenue (for example 92). It cannot pass 100. Format is a JSON number.
   - After: Gross revenue retention as a percent: opening revenue less churn and downgrades, over opening revenue. It cannot pass 100. Format is a JSON number.

D52. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.icp_match_percent.description`
   - Before: Optional: percent of accounts that match your ideal customer profile, passed to the sizing first draft. Format is a JSON number. For example, 30.
   - After: Optional: percent of accounts that match your ideal customer profile, passed to the sizing first draft. Format is a JSON number.

D53. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.logo_retention_gate_percent.description`
   - Before: Optional: your own logo retention line (for example 85). Format is a JSON number.
   - After: Optional: your own logo retention line. Format is a JSON number.

D54. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.logo_retention_percent.description`
   - Before: Share of customers still paying after a year, as a percent (for example 89). Format is a JSON number.
   - After: Share of customers still paying after a year, as a percent. Format is a JSON number.

D55. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.monthly_logo_churn_percent.description`
   - Before: Optional: share of customers lost in a month, as a percent (for example 2.5). Used for the simple lifetime sum; left out, yearly logo retention is used. Format is a JSON number.
   - After: Optional: share of customers lost in a month, as a percent. Used for the simple lifetime sum; left out, yearly logo retention is used. Format is a JSON number.

D56. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.monthly_qualified_demand.description`
   - Before: Qualified opportunities assigned to sellers each month in this segment. Format is a JSON number. For example, 12.
   - After: Qualified opportunities assigned to sellers each month in this segment. Format is a JSON number.

D57. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.motion_score.description`
   - Before: Optional: the score of that lead motion, 1 to 10. Format is a JSON number. For example, 10.
   - After: Optional: the score of that lead motion, 1 to 10. Format is a JSON number.

D58. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.name.description`
   - Before: The segment in your own words (for example 'banks and insurers with 200 to 2,000 contact centre agents'). Format is text.
   - After: Segment label as text. Describe the buyer group and any size criteria.

D59. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.net_retention_gate_percent.description`
   - Before: Optional: your own net retention line (for example 100). Format is a JSON number.
   - After: Optional: your own net retention line. Format is a JSON number.

D60. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.net_retention_percent.description`
   - Before: Net revenue retention as a percent: gross retention plus expansion (for example 108). Format is a JSON number.
   - After: Net revenue retention as a percent: gross retention plus expansion. Format is a JSON number.

D61. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.ramped_deals_per_seller_per_year.description`
   - Before: Deals a fully ramped seller closes in a year in this segment, from your own record. Format is a JSON number. For example, 12.
   - After: Deals a fully ramped seller closes in a year in this segment, from your own record. Format is a JSON number.

D62. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.run_cost_per_unit.description`
   - Before: Optional: your cost to run one unit of work, in dollars. Format is a JSON number. For example, 24000.
   - After: Optional: your cost to run one unit of work, in your own currency. Format is a JSON number.

D63. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.sales_cycle_days.description`
   - Before: Days from first meeting to signature. Format is a JSON number. For example, 12.
   - After: Days from first meeting to signature. Format is a JSON number.

D64. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.seat_cut_percent.description`
   - Before: Optional: the percent of seats a customer could cut if AI does more of the work (for example 25). Used only when the person has confirmed it. Format is a JSON number.
   - After: Optional: the percent of seats a customer could cut if AI does more of the work. Used only when the person has confirmed it. Format is a JSON number.

D65. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.seat_share_of_acv_percent.description`
   - Before: Optional, for a mix of seats and usage: the percent of the contract billed on seats (for example 60). Format is a JSON number.
   - After: Optional, for a mix of seats and usage: the percent of the contract billed on seats. Format is a JSON number.

D66. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.seats_per_account.description`
   - Before: Optional: seats in an average account. Format is a JSON number. For example, 12.
   - After: Optional: seats in an average account. Format is a JSON number.

D67. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.seller_loaded_cost_per_year.description`
   - Before: Full yearly cost of one seller, in dollars. Format is a JSON number. For example, 24000.
   - After: Full yearly cost of one seller, in your own currency. Format is a JSON number.

D68. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.seller_ramp_months.description`
   - Before: Months before a new seller carries a full pipeline. Format is a JSON number. For example, 12.
   - After: Months before a new seller carries a full pipeline. Format is a JSON number.

D69. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.sizing_sam.description`
   - Before: Optional: SAM in dollars from the sizing calculator. Format is a JSON number. For example, 12.
   - After: Optional: SAM in your own currency from the sizing calculator. Format is a JSON number.

D70. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.sizing_som.description`
   - Before: Optional: year one SOM in dollars from the sizing calculator. Format is a JSON number. For example, 12.
   - After: Optional: year one SOM in your own currency from the sizing calculator. Format is a JSON number.

D71. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.sizing_tam.description`
   - Before: Optional: TAM in dollars from the sizing calculator on ICP Intelligence. Format is a JSON number. For example, 12.
   - After: Optional: TAM in your own currency from the sizing calculator on ICP Intelligence. Format is a JSON number.

D72. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.sizing_year_one_customers.description`
   - Before: Optional: customers needed in year one, from the sizing calculator. Format is a JSON number. For example, 12.
   - After: Optional: customers needed in year one, from the sizing calculator. Format is a JSON number.

D73. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.usage_price_per_unit.description`
   - Before: Optional: a price per unit of work you want to test, in dollars. Format is a JSON number. For example, 24000.
   - After: Optional: a price per unit of work you want to test, in your own currency. Format is a JSON number.

D74. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.win_rate_percent.description`
   - Before: Your own win rate: the percent of qualified opportunities you win in this segment, from your closed deals (for example 33). Used only when the person has confirmed it. Format is a JSON number.
   - After: Your own win rate: the percent of qualified opportunities you win in this segment, from your closed deals. Used only when the person has confirmed it. Format is a JSON number.

D75. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.year_one_customer_target.description`
   - Before: Optional: new customers you want from this segment in year one. Left out, the customer count from the sizing first draft is used. Format is a JSON number. For example, 12.
   - After: Optional: new customers you want from this segment in year one. Left out, the customer count from the sizing first draft is used. Format is a JSON number.

D76. `segment_and_seat_cut_check` `inputSchema.properties.segments.items.properties.year_one_share_percent.description`
   - Before: Optional: the year one share you assume, as a percent, passed to the sizing first draft. Format is a JSON number. For example, 30.
   - After: Optional: the year one share you assume, as a percent, passed to the sizing first draft. Format is a JSON number.
