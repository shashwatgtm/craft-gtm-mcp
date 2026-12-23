# CRAFT GTM MCP release check | 23 December 2026

Requested by the owner’s release watcher. Base `shashwatgtm/craft-gtm-mcp` at `e8a691d3db218bc2ee81a7acbd77a9c62dd359cf` on `origin/main`. Report branch `codex/release-check-craft-gtm-mcp-20261223`.

**The full suite failed.** All 10 default tools answered over local stdio. The default build uses one fixed panel address, which worked before and after rebuilding. Five additional addresses appear only in the optional wave build. All five include a build hash and all five failed when replayed on the default server. No live endpoint was contacted.

## Build and tests

Node `v24.19.0`, npm `11.9.0`, package `2.2.25`. The remote branch matched the requested commit before checkout and again after testing. The initial checkout lacked a local `origin/main` reference. Fetching that ref resolved the lookup error. The new branch started clean at the pinned commit.

The README gives a global package install for consumers at `README.md:29–45`. To test the pinned source, I used the locked install from `.github/workflows/field-evals.yml:17` and the scripts in `package.json`. The first install could not create the npm cache (`ENOENT`), leaving TypeScript unavailable for the first build. Retrying with cache access installed 165 packages. The build then passed. No network block remained.

| Full suite | Passed | Failed | Skipped | TODO | Cancelled |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 8,984 | 8,852 | 64 | 67 | 1 | 0 |

`npm test` ran `node --test` in 267.47 seconds. The TODO, `SaaS billing contract, paraphrase` at `tests/field-evals.test.mjs:127`, got `unclear` instead of `seat`. Node reports it separately. Of the skips, 63 were marked SKIP and four concerned tools absent from this connector.

* **21 failures involved missing inputs.** The field suite needs private run20, run21 and run22 inputs through `HELIX_WORK` or `HELIX_POOL_DIR`. Eighteen tests could not open independent copies under `../out/redteam-inputs/`. Two could not open `../data/firstwork.json`. No substitutes were supplied.
* **26 failures compared response hashes.** There were 25 regional baseline mismatches and one Scale Paid front door mismatch.
* **17 other assertions failed.** These included scoring, text, metric parsing, schema descriptions and capitalisation. For example, `tests/q13-fixes.test.mjs:37` got `undefined` where it expected 92. The complete first errors appear below.

`npm run check:current-dist` passed. It built the current profile internally and confirmed all 240 committed dist files matched the fresh build. The final default build returned the working tree to its original state. The diff against HEAD was empty and status showed no changes before this report was added.

## Local tools and calls

The stdio client started `node dist/index.js` as specified by the start script. The first ten rows are the default `tools/list` in order. The optional wave build listed the same ten plus the final two, for 12. Each unique tool received one explicit fixture call across the two profiles. Pass means the call returned nonempty text without an MCP error or `isError`. No call required a key or network access. The PMF response opened with a benchmark mismatch warning and included the scorecard.

| # | Tool | Fixture | Call | Default panel | Wave panel |
| ---: | --- | --- | --- | --- | --- |
| 1 | `pmf_scorecard` | A, case 1 | pass | Shared | Shared |
| 2 | `launch_commander` | A, case 2 | pass | Shared | Hashed |
| 3 | `customer_interview_kit` | A, case 3 | pass | None | None |
| 4 | `retention_playbook` | A, case 4 | pass | None | None |
| 5 | `partner_architect` | A, case 5 | pass | None | Hashed |
| 6 | `crisis_planner` | A, case 6 | pass | None | None |
| 7 | `competitive_intel` | A, case 7 | pass | Shared | Shared |
| 8 | `craft_gtm_analyzer` | A, case 8 | pass | None | Hashed |
| 9 | `scale_paid_check` | A, case 9 | pass | None | None |
| 10 | `segment_and_seat_cut_check` | B | pass | None | None |
| 11 | `gtm_motion_diagnostic` | C, normal | pass | Absent | Hashed |
| 12 | `event_portfolio_plan` | C, normal | pass | Absent | Hashed |

* A uses `cases[].args` by tool in `tests/fixtures/segment-check/existing-tool-responses.json` (tool keys on lines 5, 15, 30, 39, 50, 64, 75, 85 and 95).
* B uses `tests/fixtures/segment-check/guide-29-inputs.json` without `_note`, as in `tests/segment-check.test.mjs:22`.
* C uses each additional tool’s `normal` input in `tests/fixtures/wave2-widgets.json`.

## Panel reads and rebuilds

Both metadata fields, `_meta.ui.resourceUri` and `_meta['openai/outputTemplate']`, agreed for every tool. The union of those fields and `resources/list` gave **six distinct addresses** across both profiles. There were no templates or additional legacy aliases in the handlers. All six passed in the profile advertising them. Each read checked the returned URI and nonempty HTML. The MIME column describes successful reads. Errors returned no MIME type.

| Address | Default | Wave, both builds | MIME type | Build hash or variable part |
| --- | --- | --- | --- | --- |
| `ui://helix/results/v1.html` | Pass twice | Pass twice | `text/html;profile=mcp-app` | No, fixed v1 path |
| `ui://helix-wave3-cda89208e55a/event_portfolio_plan.html` | Replay only, `-32602 Unknown result resource` | Pass twice | `text/html;profile=mcp-app` | Yes, 12 hex digits |
| `ui://helix-wave3-cda89208e55a/gtm_motion_diagnostic.html` | Replay only, `-32602 Unknown result resource` | Pass twice | `text/html;profile=mcp-app` | Yes, 12 hex digits |
| `ui://helix-wave3-cda89208e55a/launch_commander.html` | Replay only, `-32602 Unknown result resource` | Pass twice | `text/html;profile=mcp-app` | Yes, 12 hex digits |
| `ui://helix-wave3-cda89208e55a/partner_architect.html` | Replay only, `-32602 Unknown result resource` | Pass twice | `text/html;profile=mcp-app` | Yes, 12 hex digits |
| `ui://helix-wave3-cda89208e55a/craft_gtm_analyzer.html` | Replay only, `-32602 Unknown result resource` | Pass twice | `text/html;profile=mcp-app` | Yes, 12 hex digits |

The five replay errors reproduce the failure message when changing profiles. No default tool advertised a broken address. A client holding an old wave URI would need an alias to keep it working. This local check does not establish that any live client has cached one.

* **Default** uses `current`, `meta`, domain off, as in `netlify.toml:9–13`. Both explicit builds produced `de20c23ec867`. The shared address has no hash. The set of addresses changed by zero.
* **Wave** uses `HELIX_PROFILE=wave` with the other settings unchanged. Both builds produced `cda89208e55a`. All six addresses and both metadata fields were identical across the two builds. The second server read all first build addresses.
* **Why the risk remains.** `scripts/build-profile.mjs:8–16` derives the hash from profile, payload, domain setting and TypeScript source contents. Identical inputs reproduce it. A source or setting change can change it. `src/server.ts:177–180,324–326` selects the handlers. `src/widget-layer.ts:15–18,36–39,65–83` uses exact current hash equality for the five names in `src/widget-registry.ts:1–7`. `src/helix-results.ts:15–25,73–81` keeps the fixed address. No handler preserves previous wave hashes. The unknown URI in `tests/wave2-widgets.test.mjs:36` is a rejection test, not a retained alias.

## Where the counts agree and differ

The public figure supplied for this check is **10**. The default `tools/list` matches it. The two names missing most often are `scale_paid_check` and `segment_and_seat_cut_check`.

| Source at the base commit | Count | Comparison with the default server |
| --- | ---: | --- |
| `README.md:48–62,66–187` | 9 | Both the table and the input sections omit `segment_and_seat_cut_check`. |
| `public/docs/index.html:7,14,22,186,357–477` | 8 | The descriptions say 8. The reference covers the first eight tools only. Line 291 links separately to Scale Paid Check, bringing page coverage to 9. Segment and Seat Cut Check is absent. Line 351 describes the earlier 2.2.24 release. |
| `public/terms/index.html:7,14,22,157,227` | 8 | Both the descriptions and the terms omit the two checks. |
| `public/connect/index.html:299,357,369,462` versus `:370–371` | 10 / 8 | The count is right. The Tools list omits both checks. |
| `public/faq/index.html:208,321,325` versus `:318–320` | 10 / 8 | The count is right. The audience examples link to eight tools, omitting both checks. These are examples. |
| `public/assistant/tool-next.json:4–169` | 8 | The CRAFT routing records omit both checks. This file covers multiple connectors. |
| `public/index.html:7,14,22,185,200,218–228,248,319,322,324,328,330–340` | 10 | The descriptions, feature list and tool links agree. The three suggested starting points are a subset. |
| `public/llms.txt:3,18–29,35` | 10 | All ten titles and links appear. Line 20 omits the machine name `scale_paid_check`, leaving nine explicit identifiers. |
| `public/sitemap.xml:4–14`, `public/_redirects:4–23,28–47` | 10 | All ten tool paths. The older duplicate redirect block at `public/_redirects:55–62` covers eight and omits both checks. |
| `docs/live-tools-list-20261201.json:1` | 10 | All names match in order. The saved metadata shows the shared panel on PMF only. The local build also uses it for Launch Commander and Competitive Intel. |
| `server.json:1–20`, `glama.json:1–4` | None | Neither declares a count or catalog. No tracked `manifest.json` exists. |
| `src/tools.ts:25–363`, `src/server.ts:177–180` | 10 | Default definitions agree. The optional wave profile extends this list. |
| `tests/fixtures/field-eval-contract.json:4–13`, `tests/fixtures/p1-regions-no-region-baseline.json:7–1008`, `tests/fixtures/release-production-tools.json:6–1001` | 10 | The stored inventories agree. |
| `SRC-RESTORE-REPORT.md:18,20`, `check-29-20261111/CHECK-REPORT.md:17` | 10 | Historical totals agree. |

Each page under `public/tools/<slug>/index.html` links to the other nine tools. The lists are at `pmf-scorecard:546`, `launch-commander:544`, `customer-interview-kit:568`, `retention-playbook:514`, `partner-architect:527`, `crisis-planner:569`, `competitive-intel:542`, `craft-gtm-analyzer:542`, `scale-paid-check:319` and `segment-and-seat-cut-check:320`.

Historical subsets have a narrower scope. `discovery-20261111/REPORT.md:5,51–59` describes eight prior facts and nine edited tool pages. `check-29-20261111/state.json:10` and `tests/fixtures/segment-check/existing-tool-responses.json:5–95` cover nine tools predating the segment check. `tests/fixtures/round5-reader-cases.json:3–85` has nine cases by tool and `tests/fixtures/scale-paid-check/main-ec13f3f-other-tools.json:3–243` covers the original eight. These are historical comparisons. Counts for all Helix products and individual test scenarios are outside the CRAFT inventory.

## Proposed fixes

1. Give each wave panel a fixed URI and keep permanent read aliases for the old hash paths of the five known names. Update `src/widget-layer.ts`, `src/widget-registry.ts`, `src/server.ts` and `tests/wave2-widgets.test.mjs` to verify old reads across builds and profiles without advertising extra default tools.
2. Align the ten names and counts in `README.md`, `public/{docs,terms,connect,faq}/index.html`, `public/llms.txt` and `public/assistant/tool-next.json`. Check these lists against `tools/list` to catch future omissions.
3. Provision the independent data in the test workflow and document prerequisites in `README.md`, `.github/workflows/field-evals.yml`, `scripts/test-in-field.mjs` and the two affected Scale Paid tests so missing inputs are explicit before the suite starts.
4. Compare changed responses with the approved contracts in `tests/p1-regions-integration.test.mjs`, `tests/scale-paid-check-front-door.test.mjs` and `tests/segment-check*.test.mjs`. Correct regressions and refresh only reviewed baselines in `tests/fixtures/`.
5. Reconcile PMF parsing, scoring, business model wording and schema hints in `src/pmf-metrics.ts`, `src/pmf-scorecard.ts`, `src/interview-kit.ts`, `src/crisis-planner.ts`, `src/tools.ts` and the failing assertion files below. Verify the numeric cases before changing expected wording.

No fixes were applied.

## All 64 failing tests

Locations identify the test declaration. Each row gives the first error line from the Node summary. The field script also printed its own diagnostic.

| # | Location | Test | First error line |
| ---: | --- | --- | --- |
| 1 | `scripts/test-in-field.mjs:1` | <code>scripts/test-in-field.mjs</code> | <code>'test failed'</code><br>In-field suite requires HELIX_WORK pointing to the private work folder with the run20, run21 and run22 fixtures. Missing fixtures fail this release gate. |
| 2 | `tests/host-review-20261029.test.mjs:19` | <code>pmf_scorecard: a strong score is a rule score, not proof, and with a dimension missing it does not advise scaling</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /&#92;&#42;&#92;&#42;Strong PMF&#92;&#42;&#92;&#42;/. Input:</code> |
| 3 | `tests/host-review-20261029.test.mjs:27` | <code>pmf_scorecard: with every dimension scored, a strong score still asks for a check before scaling</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /Check them against your own history and customer evidence before you scale&#92;./. Input:</code> |
| 4 | `tests/host-review-20261029.test.mjs:32` | <code>pmf_scorecard: 'activation rate 70%', 'churn rate 3%' and 'retention rate 92%' are read as figures (W6 eval finding 1)</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /&#92;&#124; Monthly Churn &#92;&#124; 3% &#92;&#124;/. Input:</code> |
| 5 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard logistics-tech</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 6 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard fintech</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 7 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard saas</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 8 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard vertical-saas</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 9 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard ai-native</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 10 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard ites</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 11 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard telecom</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 12 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard software</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 13 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard cybersecurity</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 14 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit logistics-tech</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 15 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit fintech</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 16 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit ai-native</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 17 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit ites</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 18 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit telecom</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 19 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit software</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 20 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit cybersecurity</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 21 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner logistics-tech</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 22 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner fintech</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 23 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner saas</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 24 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner vertical-saas</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 25 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner ai-native</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 26 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner ites</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 27 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner telecom</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 28 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner software</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 29 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner cybersecurity</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 30 | `tests/q13-fixes.test.mjs:34` | <code>RC-19 and RC-22: readPMFMetrics parses word-number metrics and parenthetical actual values after negated bounds</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly equal:</code> |
| 31 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 0 responses is an unscored early signal</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /39% very disappointed is below the 40% comparison line/. Input:</code> |
| 32 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 1 responses is an unscored early signal</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /39% very disappointed is below the 40% comparison line/. Input:</code> |
| 33 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 12 responses is an unscored early signal</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /39% very disappointed is below the 40% comparison line/. Input:</code> |
| 34 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 29 responses is an unscored early signal</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /39% very disappointed is below the 40% comparison line/. Input:</code> |
| 35 | `tests/qfix-focused.test.mjs:25` | <code>RTM05 disappointment 39% uses the 40% boundary</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /39% very disappointed (?:is )?below the 40% comparison line/. Input:</code> |
| 36 | `tests/qfix-focused.test.mjs:25` | <code>RTM05 disappointment 40% uses the 40% boundary</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /40% very disappointed (?:is )?meets the 40% comparison line/. Input:</code> |
| 37 | `tests/qfix-focused.test.mjs:25` | <code>RTM05 disappointment 41% uses the 40% boundary</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /41% very disappointed (?:is )?meets the 40% comparison line/. Input:</code> |
| 38 | `tests/qfix-focused.test.mjs:32` | <code>RTM05 response count takes precedence over the size of the customer base</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /40% very disappointed meets the 40% comparison line/. Input:</code> |
| 39 | `tests/round4-owner-quality.test.mjs:4` | <code>Part 1d customer_interview_kit unstated model</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /Business model: not stated&#92;. Tell us how you charge and the plan will adjust&#92;./. Input:</code> |
| 40 | `tests/run20-text-numbers.test.mjs:34` | <code>tools/list: no ALL-CAPS word in any tool description or field hint (real acronyms excepted)</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly deep-equal:</code> |
| 41 | `tests/run22-r2-cgw2.test.mjs:140` | <code>crisis: a telecom company with only a name is not told it sells per-site connectivity</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: The input did not match the regular expression /Business model: not stated&#92;. Tell us how you charge and the plan will adjust&#92;./. Input:</code> |
| 42 | `tests/scale-paid-check-front-door.test.mjs:100` | <code>all 24 front-door fixtures preserve the original response bytes apart from the two approved results views</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: pmf_scorecard</code> |
| 43 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 3 and Section 5 (rt01: leap day 29 Feb date arithmetic and cohort checkpoints)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt01-stop-on-feb29-leap-day.json'</code> |
| 44 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 and Section 4 (rt02: duplicate customer ID row rejection and paused/resumed status)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt02-stopped-and-resumed-twice.json'</code> |
| 45 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 7 and Section 8 (rt03: single segment untagged group and whole base money block)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt03-single-segment-all-customers.json'</code> |
| 46 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 7 and Section 9 (rt04: group boundary at 5 customers vs under 5 too few to read)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt04-group-exactly-five-customers.json'</code> |
| 47 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 5 and Section 6 (rt05: cohort maturity boundary with only one mature cohort)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt05-only-one-mature-cohort.json'</code> |
| 48 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 4 and Section 6 (rt06: annual billing shape test skip and 89-day vs 90-day stop boundary)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt06-annual-stop-89-days-pending.json'</code> |
| 49 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 (rt07: row checks rejecting zero and negative monthly_fee)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt07-monthly-fee-zero-and-negative.json'</code> |
| 50 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 (rt08: row checks rejecting duplicate customer IDs after first occurrence)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt08-duplicate-customer-ids.json'</code> |
| 51 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 (rt09: row checks rejecting invalid date formats and date ordering violations)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt09-invalid-date-formats.json'</code> |
| 52 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 11 (rt10: churn_reasons splitting with commas in numbers, semicolons, and newlines)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt10-churn-reasons-numbers-semicolons.json'</code> |
| 53 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 8 and Section 9 (rt11: blended CAC contrast vs paid-only CAC payback verdict)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt11-blended-cac-below-paid-cac.json'</code> |
| 54 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 8 (rt12: test_cap smaller than one opportunity cost warning)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt12-test-cap-smaller-than-one-cac.json'</code> |
| 55 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 6 (rt13: stop rule shape test tie between months 1 to 6 and months 7 to 12)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt13-shape-test-tie-months-7-to-12.json'</code> |
| 56 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 7 (rt14: seasonal tag boundary at exactly half of max monthly_starts and untagged rows)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt14-seasonal-boundary-exact-half.json'</code> |
| 57 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 8 (rt15: zero window churn where kept equals base and monthly churn c equals 0)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt15-zero-window-churn-c-equals-zero.json'</code> |
| 58 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 5 and Section 6 (rt16: month-12 revenue kept diverging from logo retention)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt16-revenue-vs-logo-retention-skew.json'</code> |
| 59 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 4 and Section 5 (rt17: customers stopped before month 6 and resumed before month 9)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt17-resumed-between-checkpoints.json'</code> |
| 60 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 10 (rt18: metric definitions missing fields and churn vs retention disagreement)</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/out/redteam-inputs/rt18-metrics-missing-fields-and-disagreement.json'</code> |
| 61 | `tests/scale-paid-check.test.mjs:521` | <code>13. data/&#42;.json files run without error and echo the rows received</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/data/firstwork.json'</code> |
| 62 | `tests/scale-paid-check.test.mjs:548` | <code>14. Firstwork churn_reasons produce three '### Reason' headings in the playbook text matching the three interview hypotheses</code> | <code>Error: ENOENT: no such file or directory, open '/workspace/data/firstwork.json'</code> |
| 63 | `tests/segment-check-independent.test.mjs:161` | <code>all existing tool definitions and all nine answers remain byte identical to the builder baseline</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: Expected values to be strictly deep-equal:</code> |
| 64 | `tests/segment-check.test.mjs:358` | <code>tools/list grows by exactly one and every existing tool is unchanged</code> | <code>AssertionError &#91;ERR_ASSERTION&#93;: pmf_scorecard description</code> |

## Command log

The table records the top level shell invocations for the check in start order, including retries. The first ran in `/workspace`, the rest in `/workspace/craft-gtm-mcp`. Exit codes refer to each shell command or pipeline. The suite ran while I inspected the catalog and queried the first local server. The inline clients record MCP failures separately from process exits. The script bodies follow the table.

| # | Command | Exit |
| ---: | --- | ---: |
| 1 | <code>find /workspace -maxdepth 3 -name craft-gtm-mcp -type d</code> | 0 |
| 2 | <code>git remote get-url origin</code> | 0 |
| 3 | <code>git ls-remote origin refs/heads/main refs/heads/codex/release-check-craft-gtm-mcp-20261223</code> | 0 |
| 4 | <code>git rev-parse HEAD origin/main</code> | 128 |
| 5 | <code>git status --short --branch</code> | 0 |
| 6 | <code>git ls-files "&#42;AGENTS.md"</code> | 0 |
| 7 | <code>git branch --list codex/release-check-craft-gtm-mcp-20261223</code> | 0 |
| 8 | <code>git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main</code> | 0 |
| 9 | <code>git rev-parse origin/main</code> | 0 |
| 10 | <code>git switch -c codex/release-check-craft-gtm-mcp-20261223 e8a691d3db218bc2ee81a7acbd77a9c62dd359cf</code> | 0 |
| 11 | <code>git rev-parse HEAD</code> | 0 |
| 12 | <code>git status --short --branch</code> | 0 |
| 13 | <code>git ls-files "&#42;AGENTS.md"</code> | 0 |
| 14 | <code>cat package.json</code> | 0 |
| 15 | <code>cat -n README.md</code> | 0 |
| 16 | <code>git ls-files &#124; grep -Ev "^(dist&#124;node_modules&#124;assets)/"</code> | 0 |
| 17 | <code>cat scripts/build-profile.mjs scripts/check-current-dist.mjs</code> | 0 |
| 18 | <code>rg -n "npm (ci&#124;install&#124;test&#124;run build)" .github</code> | 0 |
| 19 | <code>node --version</code> | 0 |
| 20 | <code>npm --version</code> | 0 |
| 21 | <code>npm ci --no-audit --no-fund</code> | 254 |
| 22 | <code>cat src/index.ts src/resource-handlers.ts src/widget-registry.ts server.json glama.json</code> | 0 |
| 23 | <code>rg -n 'ui://&#124;resourceUri&#124;outputTemplate&#124;&#91;aA&#93;lias' src tests -g '&#42;.ts' -g '&#42;.mjs' --max-columns 240</code> | 0 |
| 24 | <code>rg -n 'fetch&#92;(&#124;https?&#92;.request&#124;https?&#92;.get&#92;(&#124;execFileSync&#92;(&#124;npm run build' tests -g '&#42;.mjs' --max-columns 200</code> | 0 |
| 25 | <code>cat -n src/widget-layer.ts</code> | 0 |
| 26 | <code>rg -n 'PROFILE&#124;tools:&#124;Tools&#124;RESERVE&#124;Resource&#124;Widget&#124;widget' src/server.ts src/helix-results.ts --max-columns 220</code> | 0 |
| 27 | <code>npm run build</code> | 1 |
| 28 | <code>npm ci --no-audit --no-fund</code> | 0 |
| 29 | <code>npm run build</code> | 0 |
| 30 | <code>cat src/build-profile.ts</code> | 0 |
| 31 | <code>git status --short</code> | 0 |
| 32 | <code>npm test</code> | 1 |
| 33 | <code>rg -in --no-heading -o '.{0,48}&#92;b(ten&#124;nine&#124;eight&#124;eleven&#124;twelve&#124;&#91;0-9&#93;+&#124;all) (&#92;w+ ){0,3}(tools&#124;checks&#124;tool names&#124;forms)&#92;b.{0,50}&#124;.{0,24}(toolCount&#124;tool_count&#124;numberOfItems).{0,40}' -g '!&#42;.map' -g '!dist/&#42;&#42;' -g '!public/assets/ga/&#42;&#42;' -g '!package-lock.json' -g '!tests/fixtures/&#42;&#42;'</code> | 0 |
| 34 | <code>rg -n 'name: "&#124;name: &#92;x27' src/tools.ts &#124; head -20</code> | 0 |
| 35 | <code>head -c 500 docs/live-tools-list-20261201.json</code> | 0 |
| 36 | <code>head -c 500 tests/fixtures/segment-check/existing-tool-responses.json</code> | 0 |
| 37 | <code>head -c 500 tests/fixtures/segment-check/guide-29-inputs.json</code> | 0 |
| 38 | <code>head -c 500 tests/fixtures/field-eval-cases.json</code> | 0 |
| 39 | <code>rg -n 'segment&#124;tools&#92;b' src/tools.ts --max-columns 200</code> | 0 |
| 40 | <code>node -e "for(const f of &#91;'docs/live-tools-list-20261201.json','tests/fixtures/segment-check/existing-tool-responses.json','tests/fixtures/release-production-tools.json','tests/fixtures/wave2-widgets.json'&#93;){let a=require('./'+f);console.log(f,Object.keys(a).slice(0,14),(a.result?.tools??a.cases??a.tools??&#91;&#93;).map(t=&gt;t.name??t.tool))}"</code> | 0 |
| 41 | <code>cat tests/wave2-widgets.test.mjs</code> | 0 |
| 42 | <code>rg -n -i -o '.{0,35}&#92;b(eight&#124;nine&#124;ten&#124;8&#124;9&#124;10&#124;pmf_scorecard&#124;segment_and_seat_cut_check&#124;scale_paid_check)&#92;b.{0,65}' public/{docs,faq,connect,terms,privacy}/index.html public/index.html public/llms.txt -g '&#42;.html'</code> | 0 |
| 43 | <code>rg -n -i 'pmf.scorecard&#124;segment.and.seat.cut.check&#124;scale.paid.check&#124;craft.gtm.analyzer&#124;launch.commander&#124;&lt;h&#91;23&#93;&#124;eight&#124;nine&#124;ten tools&#124;&#92;b(8&#124;9&#124;10) tools' public/docs/index.html public/llms.txt public/assistant/{sites,tool-next}.json public/assets/app.js public/sitemap.xml &#124; cut -c1-140</code> | 0 |
| 44 | <code>rg -n 'tools_list&#124;name": "pmf_scorecard&#124;name": "scale_paid_check&#124;name": "segment_and_seat_cut_check' tests/fixtures/release-production-tools.json --max-columns 110</code> | 0 |
| 45 | <code>rg -n 'guide-29-inputs&#124;_note&#124;existing-tool-responses' tests/&#42;segment&#42;</code> | 0 |
| 46 | <code>rg -n 'name:&#124;name&#92;x22:&#124;^&#91; &#93;&#42;&#91;a-z_&#93;+: ?&#92;{&#124;^export' src/reserve-tools.ts src/wave2-checkers.ts &#124; cut -c1-150</code> | 0 |
| 47 | <code>rg -n '^      "tool":&#124;count&#124;total' public/assistant/tool-next.json &#124; head -19</code> | 0 |
| 48 | <code>rg -n 'CRAFT GTM&#124;CRAFT&lt;/&#124;craft-gtm' public/assistant/sites.json &#124; cut -c1-120 &#124; head -20</code> | 0 |
| 49 | <code>rg -n '(^&#124;&#91;^a-zA-Z&#93;)(eight&#124;nine&#124;ten&#124;8&#124;9&#124;10)&#92;b.{0,70}(tool&#124;check&#124;form&#124;planning&#124;GTM)' public -i -g '&#42;.html' -g '&#42;.txt' -o &#124; grep -ivE '(&#91;0-9&#93;+px&#124;width=&#124;viewbox&#124;svg&#124;planning tools&#124;all 10 tools&#124;8 CRAFT&#124;hosted tools&#124;10 tools&#124;GTM planning tools)' &#124; cut -c1-145 &#124; head -35</code> | 0 |
| 50 | <code>cat src/reserve-tools.ts</code> | 0 |
| 51 | <code>rg -n 'scale_paid_check&#124;segment_and_seat_cut_check&#124;craft-gtm-mcp' public/assistant/tool-next.json &#124; head -25</code> | 0 |
| 52 | <code>rg -n 'event_portfolio_plan&#124;gtm_motion_diagnostic&#124;wave2-widgets' tests -g '&#42;.mjs' &#124; cut -c1-160 &#124; head -18</code> | 0 |
| 53 | <code>node -e "let a=require('./tests/fixtures/wave2-widgets.json');console.log(Object.entries(a).map((&#91;k,v&#93;)=&gt;&#91;k,Object.keys(v)&#93;));console.log(require('./tests/fixtures/release-production-tools.json').tools_list.tools.map(x=&gt;x.name))"</code> | 0 |
| 54 | <code>ps -C node -o pid,etimes,pcpu,rss,args --sort=-pcpu &#124; head -12</code> | 0 |
| 55 | <code>head -c 510 tests/reserve-motion.test.mjs</code> | 0 |
| 56 | <code>rg -n 'scale.paid.check&#124;segment.and.seat.cut.check&#124;pmf.scorecard&#124;craft.gtm.analyzer' public/index.html public/faq/index.html public/terms/index.html public/connect/index.html public/assistant/sites.json public/assets/app.js public/_redirects -i -o &#124; sort -u &#124; head -65</code> | 0 |
| 57 | <code>sed -n '365,375p;454p' public/connect/index.html &#124; sed -E 's/&lt;&#91;^&gt;&#93;&#42;&gt;/ /g' &#124; cut -c1-660</code> | 0 |
| 58 | <code>sed -n '317,325p;333p' public/faq/index.html &#124; sed -E 's/&lt;&#91;^&gt;&#93;&#42;&gt;/ /g' &#124; cut -c1-470</code> | 0 |
| 59 | <code>sed -n '50,75p' public/_redirects</code> | 0 |
| 60 | <code>sed -n '217,229p;346p' public/index.html &#124; cut -c1-460</code> | 0 |
| 61 | <code>rg -n -i 'pmf scorecard&#124;competitive intel&#124;launch commander&#124;CRAFT GTM Analyzer&#124;scale paid&#124;segment and seat&#124;interview kit' public/{privacy,terms,faq,connect}/index.html &#124; cut -c1-126 &#124; head -60</code> | 0 |
| 62 | <code>ps -eo comm,etimes,pcpu,rss --sort=-pcpu &#124; head -20</code> | 0 |
| 63 | <code>rg -n 'a revenue churn percentage&#124;sector advice does not turn&#124;withdrawn support receives' tests -g '&#42;.mjs'</code> | 0 |
| 64 | <code>cat /sys/fs/cgroup/cpu.max /sys/fs/cgroup/memory.current /sys/fs/cgroup/memory.max</code> | 0 |
| 65 | <code>git status --short</code> | 0 |
| 66 | <code>node --input-type=module - all &lt;&lt;'JS'</code> | 0 |
| 67 | <code>python3 - &lt;&lt;'PY'</code> | 0 |
| 68 | <code>rg -n 'HELIX_PROFILE&#124;WAVE_PAYLOAD&#124;WIDGET_UI_DOMAIN&#124;buildHash' .github netlify.toml tests -g '!&#42;.json' &#124; cut -c1-140 &#124; head -25</code> | 0 |
| 69 | <code>rg -n -o 'ui://&#91;a-zA-Z0-9_./$&#92;{&#92;}-&#93;+' src dist netlify docs -g '!&#42;.map' &#124; head -45</code> | 0 |
| 70 | <code>ps -C MainThread -o etimes,pcpu,args &#124; cut -c1-160 &#124; head -10</code> | 0 |
| 71 | <code>sed -n '291,296p;357,359p' public/docs/index.html &#124; cut -c1-530</code> | 0 |
| 72 | <code>sed -n '45,64p' discovery-20261111/REPORT.md &#124; cut -c1-115</code> | 0 |
| 73 | <code>sed -n '13,26p;72,84p' src/helix-results.ts</code> | 0 |
| 74 | <code>rg -n -i 'tools.{0,34}(length&#124;count)&#124;length.{0,18}tools&#124;tool.count&#124;&#92;b(8&#124;9&#124;10)&#92;s+(CRAFT&#124;hosted&#124;production&#124;current&#124;listed&#124;registered&#124;MCP&#124;public&#124;available)&#92;b' -g '!dist/&#42;&#42;' -g '!public/&#42;&#42;' -g '!&#42;.json' &#124; cut -c1-175 &#124; head -35</code> | 0 |
| 75 | <code>node -e "const j=require('./docs/live-tools-list-20261201.json');console.log(j.result.tools.map(x=&gt;&#91;x.name,x._meta?.ui?.resourceUri,x._meta?.&#91;'openai/outputTemplate'&#93;&#93;))"</code> | 0 |
| 76 | <code>rg -n -i 'list&#124;tools&#124;check&#124;scale paid' public/llms.txt &#124; cut -c1-118 &#124; head -45</code> | 0 |
| 77 | <code>rg -n 'featureList&#124;itemListElement&#124;name.&#42;(PMF Scorecard&#124;Scale Paid Check&#124;Segment and Seat Cut Check)&#124;Tools:&#124;&lt;h&#91;23&#93;&#91;^&gt;&#93;&#42;&gt;&#91;^&lt;&#93;&#42;(tool&#124;Tool)' public -g '&#42;.html' &#124; grep -v '/tools/' &#124; cut -c1-115 &#124; head -38</code> | 0 |
| 78 | <code>sed -n '546p' public/tools/pmf-scorecard/index.html &#124; cut -c1-520</code> | 0 |
| 79 | <code>ps -C MainThread -o etimes,pcpu,args &#124; awk '{print $1,$2,$NF}'</code> | 0 |
| 80 | <code>sed -n '1,24p' netlify.toml</code> | 0 |
| 81 | <code>rg -n '^(#&#124;.&#42;&#91;tT&#93;ools&#124;.&#42;&#91;Cc&#93;heck)' check-29-20261111/CHECK-REPORT.md &#124; cut -c1-150 &#124; head -26</code> | 0 |
| 82 | <code>rg -n -i 'eight&#124;nine&#124;ten&#124;&#92;b(8&#124;9&#124;10)&#92;b' public/connect/index.html public/docs/index.html public/faq/index.html public/terms/index.html &#124; grep -iE 'craft&#124;tool' &#124; cut -c1-90 &#124; head -52</code> | 0 |
| 83 | <code>rg -in -o '.{0,28}&#92;b(ten&#124;nine&#124;eight&#124;10&#124;9&#124;8)&#92;b.{0,30}&#92;b(tool&#124;tools)&#92;b.{0,22}' -g '&#42;.md' -g '&#42;.yml' -g '&#42;.txt' -g '&#42;.json' -g '!package-lock.json' -g '!tests/fixtures/&#42;&#42;' -g '!docs/&#42;.json' &#124; head -36</code> | 0 |
| 84 | <code>rg -n -i '(eight&#124;nine&#124;ten&#124;8&#124;9&#124;10) (tool&#124;planning&#124;free&#124;craft&#124;hosted)&#124;&#91;Tt&#93;ool(s)? (count&#124;list)' public/tools -g '&#42;.html' -o &#124; head -23</code> | 0 |
| 85 | <code>sed -n '227p' public/terms/index.html</code> | 0 |
| 86 | <code>rg -n '(^.&#42;"tool":&#124;^.&#42;"name":)' tests/fixtures/segment-check/existing-tool-responses.json &#124; cut -c1-75 &#124; head -12</code> | 0 |
| 87 | <code>ps -C MainThread -o etimes,pcpu,args &#124; awk '{print $1,$2,$NF}'</code> | 0 |
| 88 | <code>python3 - &lt;&lt;'PY'</code> | 0 |
| 89 | <code>head -n 8 discovery-20261111/REPORT.md</code> | 0 |
| 90 | <code>ps -C MainThread -o etimes,pcpu,args &#124; awk '{print $1,$2,$NF}'</code> | 0 |
| 91 | <code>rg -n 'timeout&#124;^test&#92;(&#124;^for&#92;(' tests/run40s-escape.test.mjs tests/run40s2-tool-side.test.mjs &#124; cut -c1-155 &#124; head -21</code> | 0 |
| 92 | <code>rg -n 'test&#92;(&#124;^for ' tests/run40s-escape.test.mjs &#124; tail -9 &#124; cut -c1-125</code> | 0 |
| 93 | <code>rg -n 'HELIX_WORK&#124;run2&#91;012&#93;&#124;redteam-inputs&#124;data/&#124;readFileSync' tests/scale-paid-check&#42;.test.mjs scripts/test-in-field.mjs &#124; head -22 &#124; cut -c1-165</code> | 0 |
| 94 | <code>npm run check:current-dist</code> | 0 |
| 95 | <code>git status --short</code> | 0 |
| 96 | <code>HELIX_PROFILE=wave npm run build</code> | 0 |
| 97 | <code>node --input-type=module - extra &lt;&lt;'JS'</code> | 0 |
| 98 | <code>HELIX_PROFILE=wave npm run build</code> | 0 |
| 99 | <code>node --input-type=module - read ui://helix-wave3-cda89208e55a/event_portfolio_plan.html ui://helix-wave3-cda89208e55a/gtm_motion_diagnostic.html ui://helix-wave3-cda89208e55a/launch_commander.html ui://helix-wave3-cda89208e55a/partner_architect.html ui://helix-wave3-cda89208e55a/craft_gtm_analyzer.html ui://helix/results/v1.html &lt;&lt;'JS'</code> | 0 |
| 100 | <code>npm run build</code> | 0 |
| 101 | <code>node --input-type=module - read ui://helix-wave3-cda89208e55a/event_portfolio_plan.html ui://helix-wave3-cda89208e55a/gtm_motion_diagnostic.html ui://helix-wave3-cda89208e55a/launch_commander.html ui://helix-wave3-cda89208e55a/partner_architect.html ui://helix-wave3-cda89208e55a/craft_gtm_analyzer.html ui://helix/results/v1.html &lt;&lt;'JS'</code> | 0 |
| 102 | <code>git status --short</code> | 0 |
| 103 | <code>git diff --exit-code HEAD -- dist src tests package-lock.json</code> | 0 |
| 104 | <code>git ls-remote origin refs/heads/main refs/heads/codex/release-check-craft-gtm-mcp-20261223</code> | 0 |
| 105 | <code>rg -n 'tools.length&#124;list.length&#124;&#92;.length, ?(9&#124;10)&#124;nine&#124;ten tools' tests/segment-check&#42;.test.mjs &#124; cut -c1-140</code> | 0 |
| 106 | <code>git status --porcelain=v1 --untracked-files=all</code> | 0 |
| 107 | <code>cat RELEASE-CHECK-20261223.md</code> | 0 |
| 108 | <code>git status --short --untracked-files=all</code> | 0 |
| 109 | <code>git add -- RELEASE-CHECK-20261223.md</code> | 0 |
| 110 | <code>git diff --cached --check</code> | 0 |
| 111 | <code>git diff --cached --name-status</code> | 0 |
| 112 | <code>git status --short --untracked-files=all</code> | 0 |
| 113 | <code>git rev-parse HEAD</code> | 0 |
| 114 | <code>git branch --show-current</code> | 0 |

### Inline client for commands 66, 97, 99 and 101

```js
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {BUILD_PROFILE as build} from './dist/build-profile.js';
import {readFileSync} from 'node:fs';
const json = path => JSON.parse(readFileSync(path,'utf8'));
const fixtures = Object.fromEntries(json('tests/fixtures/segment-check/existing-tool-responses.json').cases.map(t=>[t.tool,t.args]));
fixtures.segment_and_seat_cut_check=json('tests/fixtures/segment-check/guide-29-inputs.json');
delete fixtures.segment_and_seat_cut_check._note;
for (const [k,v] of Object.entries(json('tests/fixtures/wave2-widgets.json'))) fixtures[k] ??= v.normal;
const c=new Client({name:'local-release-check',version:'1'});
const transport=new StdioClientTransport({command:process.execPath,args:['dist/index.js']});
const [mode,...prior]=process.argv.slice(2);
const result={build,tools:[],calls:{},reads:{}};
try {
 await c.connect(transport);
 const {tools,nextCursor}=await c.listTools();
 const {resources,nextCursor:more}=await c.listResources();
 if(nextCursor||more) throw Error('Incomplete list');
 result.templates=(await c.listResourceTemplates()).resourceTemplates;
 result.resources=resources.map(r=>r.uri);
 const uris=new Set([...result.resources,...prior]);
 for(const {name,_meta:m} of tools){
   const pair=[m?.ui?.resourceUri,m?.['openai/outputTemplate']];
   result.tools.push([name,...pair]);
   for(const u of pair) if(u) uris.add(u);
   if(mode==='all'||(mode==='extra'&&['event_portfolio_plan','gtm_motion_diagnostic'].includes(name))){
     try{
       if(!fixtures[name]) throw Error('No fixture');
       const r=await c.callTool({name,arguments:fixtures[name]});
       const s=r.content.map(x=>x.text??'').join('\n').trim();
       result.calls[name]=r.isError||!s?['error',s.split('\n')[0]]:['pass',s.length,s.slice(0,48)];
     }catch(e){result.calls[name]=['error',e.message.split('\n')[0]]}
   }
 }
 for(const uri of uris){
   try{const x=(await c.readResource({uri})).contents.find(x=>x.uri===uri);
   result.reads[uri]=[x?.text?.length?'pass':'empty or URI mismatch',x?.mimeType,x?.text?.length]}
   catch(e){result.reads[uri]=[e.message.split('\n')[0]]}
 }
 console.log(JSON.stringify(result));
}finally{await c.close()}
JS
```

### Standard input for command 67

```python
import subprocess,json,re
names=[t['name'] for t in json.load(open('docs/live-tools-list-20261201.json'))['result']['tools']]
for f in subprocess.check_output(['git','ls-files'],text=True).splitlines():
 if f.startswith(('dist/','public/assets/ga/')) or not f.endswith(('.html','.mjs','.ts','.js','.md','.json','.txt','.xml','.yml')):continue
 lines=open(f).read().lower().replace(' ','_').replace('-','_').splitlines()
 hits=[next((i for i,l in enumerate(lines,1) if n in l),0) for n in names]
 if sum(map(bool,hits))>=7:print(f, sum(map(bool,hits)), *hits)
PY
```

### Standard input for command 88

```python
from pathlib import Path
import re
for f in sorted(Path('public').rglob('*.html')):
 lines=f.read_text().splitlines()
 links=set(re.findall(r'href="/tools/([a-z-]+)/"', '\n'.join(lines)))
 if links:print(f,len(links),sorted(links) if len(links)<9 else '')
PY
```
