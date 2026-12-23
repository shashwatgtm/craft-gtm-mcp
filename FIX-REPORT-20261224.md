# CRAFT GTM MCP fix report | 24 December 2026

**12 of the 17 tests now pass.** Five have conflicting expectations. The same 47 failures outside this fix remain. One additional timing check failed on both builds. No new test failed. All 240 tracked distribution files matched a fresh current build.

The remote head of `codex/release-check-craft-gtm-mcp-20261223` and the fetched commit both matched `bdd0564d71a143cd3fffb80c5ddc1fbfdb88d163`. The branch `codex/craft-gtm-mcp-fix-1-20261224` starts there. The tested code and distribution are at `5f4c6ced79db865c51b072a0f36271bf1d12e749`. The final commit adds only this report.

## Results

Node `v24.19.0`, npm `11.9.0`, package `2.2.25`. Both full runs used `npm test`. The focused runs also selected one passing telecom control. Row numbers refer to [the release check](RELEASE-CHECK-20261223.md).

| Run | Total | Pass | Fail | Skip | TODO | Cancelled | Seconds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Release check | 8984 | 8852 | 64 | 67 | 1 | 0 | 267.47 |
| Base | 8984 | 8851 | 65 | 67 | 1 | 0 | 919.66 |
| Fixed | 8984 | 8863 | 53 | 67 | 1 | 0 | 868.12 |
| Focused base | 18 | 1 | 17 | 0 | 0 | 0 | 28.16 |
| Focused fixed | 18 | 13 | 5 | 0 | 0 | 0 | 23.43 |

Node counts the TODO separately. I compared the failing names in both full logs against all 64 rows of the release check and verified the 12 passes in both final logs.

### Additional timing check

The test `the escape pass: every escaped value is inert by itself (unit)` at `tests/run40s-escape.test.mjs:80` requires processing for each sample of about 200,000 characters to finish in less than 250 ms at line 94. The unchanged base exceeded that limit on <code>&quot;[](&quot;</code>. The final run exceeded it on <code>&quot;\\`&lt;!&quot;</code>. Isolated runs on the unchanged base also exceeded the limit on different inputs. The same isolated test failed on the fixed build as well. The time limit and escape implementation are unchanged.

## The 17 assertions

| Row | Location | Test | Cause and result | Before | After |
| --- | --- | --- | --- | --- | --- |
| 2 | `tests/host-review-20261029.test.mjs:19` | <code>pmf_scorecard: a strong score is a rule score, not proof, and with a dimension missing it does not advise scaling</code> | `src/pmf-scorecard.ts` treated 92% retention as annual without a stated period. The 8/10 result now shows **Strong PMF** and asks for the missing dimension before scaling. | Fail | Pass |
| 3 | `tests/host-review-20261029.test.mjs:27` | <code>pmf_scorecard: with every dimension scored, a strong score still asks for a check before scaling</code> | `src/pmf-scorecard.ts` compared 95% with 78.5% implied annual retention without a stated period. The 8.6/10 result asks for a check against history and customer evidence. | Fail | Pass |
| 4 | `tests/host-review-20261029.test.mjs:32` | <code>pmf_scorecard: 'activation rate 70%', 'churn rate 3%' and 'retention rate 92%' are read as figures (W6 eval finding 1)</code> | `src/pmf-scorecard.ts` put an annual estimate inside the monthly value cell. The table now shows 3% churn, 70% activation and 92% retention. All five dimensions score. The estimate stays in the analysis. | Fail | Pass |
| 30 | `tests/q13-fixes.test.mjs:34` | <code>RC-19 and RC-22: readPMFMetrics parses word-number metrics and parenthetical actual values after negated bounds</code> | `src/pmf-metrics.ts` parsed 92 as `grossRetention` only. The general field `retentionRate` now also holds 92 when gross is the sole measure. Line 37 and the remaining assertions pass. | Fail | Pass |
| 31 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 0 responses is an unscored early signal</code> | `src/pmf-scorecard.ts` gave only the band. It now says 39% is below 40%. NPS stays unscored for 0 responses. | Fail | Pass |
| 32 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 1 responses is an unscored early signal</code> | `src/pmf-scorecard.ts` gave only the band. It now says 39% is below 40%. NPS stays unscored for 1 response. | Fail | Pass |
| 33 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 12 responses is an unscored early signal</code> | `src/pmf-scorecard.ts` gave only the band. It now says 39% is below 40%. NPS stays unscored for 12 responses. | Fail | Pass |
| 34 | `tests/qfix-focused.test.mjs:21` | <code>RTM05 NPS from 29 responses is an unscored early signal</code> | `src/pmf-scorecard.ts` gave only the band. It now says 39% is below 40%. NPS stays unscored for 29 responses. | Fail | Pass |
| 35 | `tests/qfix-focused.test.mjs:25` | <code>RTM05 disappointment 39% uses the 40% boundary</code> | `src/pmf-scorecard.ts` omitted the threshold comparison. The text says 39% is below the line. NPS is scored with 30 responses. | Fail | Pass |
| 36 | `tests/qfix-focused.test.mjs:25` | <code>RTM05 disappointment 40% uses the 40% boundary</code> | `src/pmf-scorecard.ts` omitted the threshold comparison. The text says 40% meets the line. NPS is scored with 30 responses. | Fail | Pass |
| 37 | `tests/qfix-focused.test.mjs:25` | <code>RTM05 disappointment 41% uses the 40% boundary</code> | `src/pmf-scorecard.ts` omitted the threshold comparison. The text says 41% meets the line. NPS is scored with 30 responses. | Fail | Pass |
| 38 | `tests/qfix-focused.test.mjs:32` | <code>RTM05 response count takes precedence over the size of the customer base</code> | `src/pmf-scorecard.ts` omitted the comparison. The 40% share meets the line. Twelve responses still take precedence over 5,000 customers. | Fail | Pass |
| 39 | `tests/round4-owner-quality.test.mjs:4` | <code>Part 1d customer_interview_kit unstated model</code> | `src/pricing-lines.ts` removes the charging prompt from the interview kit. | Fail | Fail, see below |
| 40 | `tests/run20-text-numbers.test.mjs:34` | <code>tools/list: no ALL-CAPS word in any tool description or field hint (real acronyms excepted)</code> | `src/tools.ts` uses JSON in 13 hints. The test omits JSON from its acronym list. | Fail | Fail, see below |
| 41 | `tests/run22-r2-cgw2.test.mjs:140` | <code>crisis: a telecom company with only a name is not told it sells per-site connectivity</code> | `src/pricing-lines.ts` removes the charging prompt from the crisis plan. | Fail | Fail, see below |
| 63 | `tests/segment-check-independent.test.mjs:161` | <code>all existing tool definitions and all nine answers remain byte identical to the builder baseline</code> | `src/tools.ts` and server metadata follow a different contract from the builder fixture. | Fail | Fail, see below |
| 64 | `tests/segment-check.test.mjs:358` | <code>tools/list grows by exactly one and every existing tool is unchanged</code> | `src/tools.ts` includes reviewed descriptions and field formats absent from the older fixture. | Fail | Fail, see below |

The scorecard compares churn and customer retention over the stated month, quarter or year. An unstated period prompts a check. A difference above ten percentage points over a stated period still blocks a verdict. Customer churn alone cannot determine revenue retention because spending can change. The 35% to 45% survey band still earns 5/10. The text also reports the comparison with 40%.

## Expectation questions

No tests or expectations were changed.

### Rows 39 and 41 | Should these two tools ask how the customer charges?

Both tests expect `Business model: not stated. Tell us how you charge and the plan will adjust.`

| Row | Test | Actual output |
| --- | --- | --- |
| 39 | `tests/round4-owner-quality.test.mjs:4` | The kit shows `Sector: read from your inputs as fintech, spend and expense.` and omits the prompt. |
| 41 | `tests/run22-r2-cgw2.test.mjs:140` | The plan shows `Sector: telecom (from your choice).` and omits the prompt. It does not infer per site billing. |

The owner rule recorded in `src/pricing-lines.ts:1` limits this prompt to priced offers or commercial plans. Neither tool is on that list. Both pass through `src/server.ts:300`. Restoring the prompt would reverse that rule for these two tools.

### Row 40 | Should the acronym list include JSON?

`tests/run20-text-numbers.test.mjs:34` expects an empty list. The actual list contains 13 instances of `JSON`, one in each hint below. JSON is the standard acronym for JavaScript Object Notation. The test exempts acronyms but omits this one. The passing HTTP and stdio contract tests require these exact hints.

| Tool | Fields returning JSON |
| --- | --- |
| `scale_paid_check` | `customers`, `metrics`, `stop_line`, `payback_line_months`, `gross_margin`, `paid_cac`, `blended_cac`, `test_cap`, `win_rate_floor`, `win_rate_target` |
| `segment_and_seat_cut_check` | `gross_margin_percent`, `segments`, `confirmed` |

### Rows 63 and 64 | Which tool list should govern?

Both tests use `tests/fixtures/release-production-tools.json`. The passing tests in `tests/release-contract.test.mjs` require the exact bytes from `docs/live-tools-list-20261201.json` with the approved results views. The same tool list cannot equal both versions.

| Row | Test | Expected | Actual |
| --- | --- | --- | --- |
| 63 | `tests/segment-check-independent.test.mjs:161` | Exact equality for nine older tool definitions, then nine response digests. The PMF product hint is `Product name and brief description`. | All nine descriptions and schemas differ. The PMF hint reads `Product name and brief description. Format is text. For example, "invoice review service".` PMF, Launch and Competitive Intel also carry view metadata. The assertion fails before the digest loop. Eight of nine answers already differed on the base. |
| 64 | `tests/segment-check.test.mjs:358` | The existing nine descriptions and schemas remain unchanged. The PMF description ends at `quotes and answers your customer feedback.` | The count passes. The first description appends the text below. |

> Read-only for business data. It needs no sign-in and stores no inputs or outputs. Hosted usage metadata is recorded. Missing required fields or invalid values return an error naming what to supply or correct. Use this instead of scale_paid_check when you need a broad PMF assessment against the tool's example benchmarks.

### Additional timing question outside the 17

Should the 250 ms limit in `tests/run40s-escape.test.mjs:94` be measured on a designated runner? The assertion expected `true` and got `false` on both builds. The inputs are listed under Additional timing check. This is the only failure beyond the 47 and the five questions from the original release check.

## The 47 failures outside this fix

### Missing inputs | 21

Row 1 needs private run20, run21 and run22 data. Rows 43 through 60 need independent red team files. Rows 61 and 62 need `../data/firstwork.json`. No substitute inputs were supplied.

| Row | Location | Test |
| --- | --- | --- |
| 1 | `scripts/test-in-field.mjs:1` | <code>scripts/test-in-field.mjs</code> |
| 43 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 3 and Section 5 (rt01: leap day 29 Feb date arithmetic and cohort checkpoints)</code> |
| 44 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 and Section 4 (rt02: duplicate customer ID row rejection and paused/resumed status)</code> |
| 45 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 7 and Section 8 (rt03: single segment untagged group and whole base money block)</code> |
| 46 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 7 and Section 9 (rt04: group boundary at 5 customers vs under 5 too few to read)</code> |
| 47 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 5 and Section 6 (rt05: cohort maturity boundary with only one mature cohort)</code> |
| 48 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 4 and Section 6 (rt06: annual billing shape test skip and 89-day vs 90-day stop boundary)</code> |
| 49 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 (rt07: row checks rejecting zero and negative monthly_fee)</code> |
| 50 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 (rt08: row checks rejecting duplicate customer IDs after first occurrence)</code> |
| 51 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 2 (rt09: row checks rejecting invalid date formats and date ordering violations)</code> |
| 52 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 11 (rt10: churn_reasons splitting with commas in numbers, semicolons, and newlines)</code> |
| 53 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 8 and Section 9 (rt11: blended CAC contrast vs paid-only CAC payback verdict)</code> |
| 54 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 8 (rt12: test_cap smaller than one opportunity cost warning)</code> |
| 55 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 6 (rt13: stop rule shape test tie between months 1 to 6 and months 7 to 12)</code> |
| 56 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 7 (rt14: seasonal tag boundary at exactly half of max monthly_starts and untagged rows)</code> |
| 57 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 8 (rt15: zero window churn where kept equals base and monthly churn c equals 0)</code> |
| 58 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 5 and Section 6 (rt16: month-12 revenue kept diverging from logo retention)</code> |
| 59 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 4 and Section 5 (rt17: customers stopped before month 6 and resumed before month 9)</code> |
| 60 | `tests/scale-paid-check-redteam.test.mjs:91` | <code>Spec Section 10 (rt18: metric definitions missing fields and churn vs retention disagreement)</code> |
| 61 | `tests/scale-paid-check.test.mjs:521` | <code>13. data/&#42;.json files run without error and echo the rows received</code> |
| 62 | `tests/scale-paid-check.test.mjs:548` | <code>14. Firstwork churn_reasons produce three '### Reason' headings in the playbook text matching the three interview hypotheses</code> |

### Response comparisons | 26

| Row | Location | Test |
| --- | --- | --- |
| 5 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard logistics-tech</code> |
| 6 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard fintech</code> |
| 7 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard saas</code> |
| 8 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard vertical-saas</code> |
| 9 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard ai-native</code> |
| 10 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard ites</code> |
| 11 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard telecom</code> |
| 12 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard software</code> |
| 13 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: pmf_scorecard cybersecurity</code> |
| 14 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit logistics-tech</code> |
| 15 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit fintech</code> |
| 16 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit ai-native</code> |
| 17 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit ites</code> |
| 18 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit telecom</code> |
| 19 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit software</code> |
| 20 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: customer_interview_kit cybersecurity</code> |
| 21 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner logistics-tech</code> |
| 22 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner fintech</code> |
| 23 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner saas</code> |
| 24 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner vertical-saas</code> |
| 25 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner ai-native</code> |
| 26 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner ites</code> |
| 27 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner telecom</code> |
| 28 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner software</code> |
| 29 | `tests/p1-regions-integration.test.mjs:21` | <code>No region byte parity and three runs: crisis_planner cybersecurity</code> |
| 42 | `tests/scale-paid-check-front-door.test.mjs:100` | <code>all 24 front-door fixtures preserve the original response bytes apart from the two approved results views</code> |

## Response hashes

I replayed all 105 cases using the response projection from each test, including cases beyond the first failure. All 13 changes were PMF responses that already differed from the fixture. The other 92 actual digests were unchanged. No matching response stopped matching. No fixture changed.

| Fixture under `tests/fixtures/` | Cases | Mismatches before | Mismatches after | Changed actual hashes |
| --- | --- | --- | --- | --- |
| `p1-regions-no-region-baseline.json` | 72 | 25 | 25 | 9 |
| `scale-paid-check/main-ec13f3f-other-tools.json` | 24 | 9 | 9 | 3 |
| `segment-check/existing-tool-responses.json` | 9 | 8 | 8 | 1 |

The three front door changes belong to a single test. The segment comparison belongs to row 63. Positions below start at one in each file. Each entry shows the saved SHA256 followed by the actual values before and after.

```text
regional 1  pmf_scorecard logistics-tech
  saved   8f987f4639c32df5dcd2292eb1673ab4bdb5c92f5aac4448246e2ae6a3c88020
  before  0e908fac23a3cf29e4c6d0950a67b11d43720dbc63c44ef8b2f844c8d3f838c3
  after   cd507c98598b2b30c215761c6843e3dc069ab40c83995679c5e69ddceaf36e32

regional 2  pmf_scorecard fintech
  saved   16c7bf22ce1c6f5bb37239e5f92e99aca39888800b7c3299b987a5f8d7848a62
  before  4f8bc02dc9cb60cca675a428ff243f87d3b549ce1a6699fc32d65dcf6a3fd27e
  after   2e1d2bb35ceabb070ece66a69caee0adef78e98fdb70f0dc51da0ce1530eee97

regional 3  pmf_scorecard saas
  saved   3ab5f1fc2668450ab6e856a9a2d6b73ba030d832a3f7f6881e497e6dcfae7643
  before  396549085892d669f8ecb26b06f6a3411d6934a7b77b4542e8a9c7d330635851
  after   2c68c48fde1ee459a3a8ca4da2ae369aa6c5e4c296098d02d6f1ca0da4f33b4a

regional 4  pmf_scorecard vertical-saas
  saved   2129ca9007c20e48c58cbad4e3b4c18b2ba619f52ffa924fa5b52b4e7c4189b8
  before  748a5bf2758be91ea59b2dc502f52d88e1f828bd72bca3c28bdb53fd5c17b3f7
  after   2c3f2e734a7f5986baa2e8028039cb8265643680cfd83c356910e9835049a95b

regional 5  pmf_scorecard ai-native
  saved   6fa9083d69646dff6ab2585ea0f968f55a2fbead97433e0a1f58799c0e3b3a58
  before  bb1378a3a077724d012fb114d5dc8117af4341c83874280516be2799c82787fd
  after   913258591aa4bb98b29b40a9fc31044e991bda034e1e66588bfc550407179a7b

regional 6  pmf_scorecard ites
  saved   b941e28da13478f5b7b16f00081d892c51a0c347f30847870ea773d570c2f8f2
  before  cde6ca1a97523a2a102eec506bf6d09727cd225816c5d7cf461157f054f20b97
  after   c920c401bdf44c2ef57574d6c3fac79ea8e0d28de6361b52bec7037695467baf

regional 7  pmf_scorecard telecom
  saved   79e56c6786f414e5183fa33e6194c449e17e58da7331ce881077a7388c386c40
  before  f99b424afcbebbdeab64ecc365a3d4211d6828e032db951f5c5195a07a3e0cfb
  after   48f5148eff2d937360f52b11272875f2b6e5eac775e30c430636d596b046eee1

regional 8  pmf_scorecard software
  saved   0856c7cc19c5508f3bb5607aa026498519b9ab5d65479bdb3004eaf8e3c0456c
  before  cb5ed11ce604f16a6125f4daa2de5b5a3cabffcedf4a773867d182c4b97eb6b5
  after   3c413fda37fad433409216abef6c22235cc9edefccc466371d4c3c4e7d17659c

regional 9  pmf_scorecard cybersecurity
  saved   e3bdf1bc583775d9dfd30a2616b9185acc3151f27e47de577dec21bf3ac40aec
  before  4ffdca8046158f66729bacbfb2a23f64a644598a5c8623ee2ea97be2216424a2
  after   1a23497771b875f385c80b7e8e0f1ef7da6f47a5858aaf78f14f324a58d57ebd

front 1  pmf_scorecard
  saved   3efae6dffe85a281a1e1bb33d614b24b82106f0254576bbba567643c45630baf
  before  5ca7a4d26291cf57dfddd0c12fea1fff001f3314cf5d277867d52b0a549e35ee
  after   0be42f7df8b2dadd03133fabecbdbe78df79cb353f38c2121b07bd7a244e7851

front 2  pmf_scorecard
  saved   cd5c668c0b6a39695f71c022c37139aeba29cf5e6e22ccfcf762978a949cead7
  before  576dbbd1f09216ffe4817703c57995bb9b2e6111c9664fc1eecdaaf8e9431025
  after   5599f9a070c0ac4011c2719aed9b081c5541270f398cbe114c7cd13cccba71e2

front 3  pmf_scorecard
  saved   4e315636ccc59dc7f4d3092dc91181bb085d5e7489adb82f91f74bb3fb04243a
  before  7b11b25b2b13997667df0d1a083a57c06f9d00570663da375fa23b711acb3754
  after   d197439eae125b4a80b9efdb0b321a99d846fc66d7ef38e6756ed449c2a933cc

segment 1  pmf_scorecard
  saved   df9d516f291029db43b2c6491c1ba2688d63babe1d38eb622529304d7f686205
  before  5ca7a4d26291cf57dfddd0c12fea1fff001f3314cf5d277867d52b0a549e35ee
  after   0be42f7df8b2dadd03133fabecbdbe78df79cb353f38c2121b07bd7a244e7851
```

## Build and test command log

Commands ran from the repository root unless a directory is shown. The untracked logs and scratch compilation stayed in the local Git directory. The table includes the failed attempts. The distribution check used the committed build because the script compares every file to HEAD.

| Stage | Command | Exit |
| --- | --- | ---: |
| Remote | `git ls-remote --heads origin refs/heads/codex/release-check-craft-gtm-mcp-20261223 refs/heads/codex/craft-gtm-mcp-fix-1-20261224` | 0 |
| Base | `git fetch --no-tags origin refs/heads/codex/release-check-craft-gtm-mcp-20261223` | 0 |
| Base | `test "$(git rev-parse FETCH_HEAD)" = bdd0564d71a143cd3fffb80c5ddc1fbfdb88d163` | 0 |
| Branch | `git switch -c codex/craft-gtm-mcp-fix-1-20261224 bdd0564d71a143cd3fffb80c5ddc1fbfdb88d163` | 0 |
| Runtime | `node -v`, `npm -v` | 0 each |
| Install | `npm ci --no-audit --no-fund --cache .git/npm-cache` | 0 |
| Base | `npm run build` | 0 |
| Base | `git diff --exit-code HEAD -- dist src` | 0 |
| Base | `npm test > .git/before.log 2>&1` | 1 |
| Tool comparisons and sample scores | `node --input-type=module`, two inline inspections | 0 each |
| Base digest replay | `node --input-type=module > .git/before-hashes.json`, body below | 0 |
| Focused base | First focused command below | 1 |
| Scratch compilation in `.git/pmf-check` | `../../node_modules/.bin/tsc -p tsconfig.json` | 0 |
| Scratch output probe during compilation | `ls .git/pmf-check/dist/pmf*` before emission | 2 |
| Scratch assertions and adjacent metric probe | `node --input-type=module`, bodies below | 0 each |
| Revised scratch compilation in `.git/pmf-check` | `../../node_modules/.bin/tsc -p tsconfig.json` | 0 |
| Revised scratch assertions and adjacent metric probe | `node --input-type=module` | 0 each |
| Expected count guard | `grep -q '^ℹ fail 64$' .git/before.log` stopped the automatic rebuild | 1 |
| Initial comparison of names | `python3 -` checking exactly 64 failures, identified the extra timing test | 1 |
| Isolated timing on base | Four commands below, same 250 ms limit | 1 each |
| Base verification | `git diff --exit-code HEAD -- src dist` | 0 |
| Apply the two tested sources | `cp .git/pmf-check/src/{pmf-metrics,pmf-scorecard}.ts src/` | 0 |
| Rebuild | `npm run build` | 0 |
| Focused fixed | Second focused command below | 1 |
| Fixed digest replay | `node --input-type=module > .git/after-hashes.json`, same body | 0 |
| Fixed PMF assertions | `node --input-type=module`, body below | 0 |
| Scope | `git diff --exit-code -- src/widget-layer.ts src/widget-registry.ts tests docs public` | 0 |
| Staging | `git add` with explicit paths reported ignored dist directory, then `git add -u -- src dist` | 1, 0 |
| Patch check | `git diff --cached --check` | 0 |
| Committed build | `npm run check:current-dist` | 0 |
| Standalone digest summary | `python3 -` first lacked the Counter import, then ran with it | 1, 0 |
| Full fixed | `npm test > .git/after.log 2>&1` | 1 inferred |
| Isolated timing on fixed build | First isolated timing command below, repeated after the full run | 1 |
| Log verification | `python3 .git/report.py --preview` then `python3 .git/report.py` | 0 each |

The Cloud session reconnected while the final suite was running. The process continued and wrote its summary. The original shell status was unavailable, so the final suite exit is inferred from the failing Node tests. The verification script compared the multiset of failing names in each log with the release table, checked all 12 passing names in the final runs and compared the saved and actual hashes in each position.

### Focused runs

```bash
node --test --test-name-pattern='^(pmf_scorecard: (a strong score|with every dimension|.activation rate 70)|RC-19 and RC-22:|RTM05 (NPS from|disappointment|response count)|Part 1d customer_interview_kit unstated model|tools/list: no ALL-CAPS|crisis: a telecom company with only a name|all existing tool definitions and all nine answers|tools/list grows by exactly one)' tests/{host-review-20261029,q13-fixes,qfix-focused,round4-owner-quality,run20-text-numbers,run22-r2-cgw2,segment-check-independent,segment-check}.test.mjs > .git/before-focus.log 2>&1
node --test --test-name-pattern='^(pmf_scorecard: (a strong score|with every dimension|.activation rate 70)|RC-19 and RC-22:|RTM05 (NPS from|disappointment|response count)|Part 1d customer_interview_kit unstated model|tools/list: no ALL-CAPS|crisis: a telecom company with only a name|all existing tool definitions and all nine answers|tools/list grows by exactly one)' tests/{host-review-20261029,q13-fixes,qfix-focused,round4-owner-quality,run20-text-numbers,run22-r2-cgw2,segment-check-independent,segment-check}.test.mjs > .git/after-focus.log 2>&1
```

### Isolated timing runs

```bash
node --test --test-name-pattern='^the escape pass: every escaped value is inert by itself' tests/run40s-escape.test.mjs
NODE_OPTIONS=--max-semi-space-size=64 node --test --test-name-pattern='^the escape pass: every escaped value is inert by itself' tests/run40s-escape.test.mjs
node --min-semi-space-size=32 --max-semi-space-size=64 --test --test-name-pattern='^the escape pass: every escaped value is inert by itself' tests/run40s-escape.test.mjs
node --min-semi-space-size=64 --max-semi-space-size=64 --no-concurrent-recompilation --test --test-name-pattern='^the escape pass: every escaped value is inert by itself' tests/run40s-escape.test.mjs
```

An additional `node --input-type=module` probe timed each of the 14 repeated strings individually and exited 0. This diagnostic did not assert a pass.

### Digest replay body

```js
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from './dist/server.js';
import handler from './netlify/functions/mcp.mjs';
import {rpc} from './tests/p1-regions-cases.mjs';
import {NO_REGION_SUFFIX} from './dist/region-reader.js';
import {withoutAdditionalResultsProjection as original} from './tests/results-view-contract.mjs';
const load = path => JSON.parse(readFileSync('tests/fixtures/'+path+'.json'));
const strip = v => typeof v === 'string' ? (v.endsWith(NO_REGION_SUFFIX) ? v.slice(0,-NO_REGION_SUFFIX.length) : v) : Array.isArray(v) ? v.map(strip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k,x])=>[k,strip(x)])) : v;
const rows = [];
const call = createServer()._requestHandlers.get('tools/call');
for (const [set,cases] of Object.entries({regional:load('p1-regions-no-region-baseline').rows,front:load('scale-paid-check/main-ec13f3f-other-tools'),segment:load('segment-check/existing-tool-responses').cases})) {
 for (const [i,c] of cases.entries()) {
  const params={name:c.tool,arguments:structuredClone(c.args)};
  const result=set==='regional'? await rpc(handler,'tools/call',params) : await (set==='segment'?createServer()._requestHandlers.get('tools/call'):call)({method:'tools/call',params});
  const data=set==='segment'? result : set==='regional'?strip(original(c.tool,result)):original(c.tool,result);
  rows.push({set,row:i+1,tool:c.tool,vertical:c.vertical,expected:c.sha256,actual:createHash('sha256').update(JSON.stringify(data)).digest('hex')});
 }
}
console.log(JSON.stringify(rows));
```

### PMF assertions

```js
import assert from 'node:assert/strict';
import {readPMFMetrics as read} from './dist/pmf-metrics.js';
import {generatePMFScorecard as score} from './dist/pmf-scorecard.js';
const card = current_metrics => score({product:'Workflow software',target_market:'smb_saas',current_metrics});
const common='NPS 65; CAC $500; LTV $3000; activation 75%; ';
for (const pair of ['monthly churn 3%; retention 92%', 'monthly churn 3% and retention 92%', '3% monthly churn, 92% retention']) {
  assert.equal(read(pair).retentionMonths,undefined,pair);
  assert.match(card(common+pair),/Strong PMF/);
  assert.match(card(common+pair),/Confirm the retention period/);
}
for (const period of ['annual','yearly','twelve-month','12 month']) {
  const pair='monthly churn 3%; '+period+' logo retention 92%';
  assert.equal(read(pair).retentionMonths,12);
  assert.match(card(common+pair),/No verdict/);
  assert.match(card(common+pair),/69.4% of customers over a year/);
}
assert.match(card(common+'monthly churn 3%; quarterly retention 92%'),/Strong PMF/);
assert.match(card(common+'monthly churn 3%; retention 70% per quarter'),/No verdict/);
assert.match(card(common+'monthly churn 3%; monthly retention 97%'),/Strong PMF/);
assert.match(card(common+'monthly churn 3%; monthly retention 76%'),/No verdict/);
assert.match(card(common+'monthly churn 3%; annual retention 92%; quarterly retention 92%'),/Cannot score/);
assert.match(card('churn 3% monthly and annual'),/Cannot score/);
assert.match(card('churn 3%; annual retention 92%'),/Period not supplied/);
assert.match(card('monthly churn 3%; retention 92%'),/Too early to call/);
assert.match(card(common+'monthly churn 3%; retention 92%; 12 customers'),/Too early to call/);
assert.match(card(common+'monthly churn 3%; retention 92%'),/30.6% of customers lost in a year/);
for (const gross of [0,92,100]) {
 const text='GRR '+gross+'%';
 assert.equal(read(text).values.retentionRate,gross);
 assert.equal(read(text).retentionBasis,'gross_revenue');
 assert.equal(read(text+'; NRR 110%').values.retentionRate,110);
 assert.equal(read(text+'; logo retention 89%').values.retentionRate,89);
 assert.match(card(text+'; NRR 110%'),new RegExp('Gross Revenue Retention \\| '+gross+'%'));
 assert.match(card(text+'; NRR 110%'),/Net revenue retention you gave: 110%/);
}
for (const share of [35,39,39.9,40,41,45]) {
 const out=card(common+share+'% of users very disappointed');
 assert.match(out,/5\/10 \| BORDERLINE/);
 assert.ok(out.includes(share+'% very disappointed '+(share<40?'is below':'meets')+' the 40% comparison line'));
}
assert.match(card('34% very disappointed'),/3\/10 \| CRITICAL/);
assert.match(card('46% very disappointed'),/7\/10 \| MEETS 40% LINE/);
console.log('Passed retention periods, disagreement checks, small samples, gross and net values, survey boundaries');
```

### Adjacent metric probe

```js
import {readPMFMetrics as read} from './dist/pmf-metrics.js';
for(const s of ['monthly churn 3% annual retention 92%', 'annual retention 92% monthly churn 3%', 'monthly churn 3% and annual retention 92%', 'churn 3% monthly and retention 92%', 'annual retention 92% and churn 3%', 'monthly churn 3%, retention 92%', '3% monthly churn and 92% annual retention','3% monthly churn 92% annual retention','monthly churn 3% annual logo retention 92%','retention 92% and churn 3% monthly', 'monthly churn 3%; retention 92% annual']) {
 const r=read(s);
 console.log(s, r.churnMonths, r.retentionMonths, r.issues);
}
```
