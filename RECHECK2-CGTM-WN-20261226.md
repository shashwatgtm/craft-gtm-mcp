# CRAFT GTM final recheck

26 December 2026

**READY** with **0 blockers, 0 majors and 0 minors** open. Both findings are closed. No new test failure remained after isolated reruns.

## Scope and method

The first `git ls-remote` check found `codex/craft-gtm-wrong-numbers-20261225` at `bf9e5fb5` and no `claude/cgtm-wn-recheck2-20261226` branch. I read `RECHECK-CGTM-WN-20261226.md` at `6a209544` with `git show`. The two fixes since `9536a8f5` are `10b542c9` for measured loss and `bf9e5fb5` for list markers. The regression baseline is `47b654ae`.

I opened separate local MCP SDK sessions identifying as ChatGPT and Claude, verified the client identity at the server and sent real `tools/list` and `tools/call` requests over paired memory transports. I checked both sessions on current, slice and wave. These are connector tests. They do not cover the hosted application interfaces.

## Findings from the first recheck

| Finding | Grade | Status | Evidence in both sessions |
| --- | --- | --- | --- |
| R1 | Major | Closed | All three severity boundaries match the exact loss counts with either billing cadence. Two losses in three now display 8.7% monthly. The annual text remains 66.7%. |
| R2 | Minor | Closed | The original compact comma list gives two standalone reasons and two paid reasons with two matching hypotheses. The semicolon case also gives two of each. Empty numbered markers disappear while actual numbered statements and grouped quantities survive. |

### R1 · Calculated severity

I used distinct rows with the same January 2025 start and fee, stopped the indicated number in January 2026 and left the others paying at the October 2026 cutoff. For both annual and monthly invoices I checked the numeric handoffs against the counts. I calculated monthly churn independently as `100 * (1 - (1 - lost / base) ** (1 / 12))`. The strict thresholds apply to the result before rounding.

| Lost / base | Annual display | Monthly from counts | At 9536a8f5 | At bf9e5fb5 |
| --- | ---: | ---: | --- | --- |
| 19 / 62 | 30.6% | 3.00343% | LOW | MODERATE |
| 74 / 161 | 46% | 4.99982% | HIGH | MODERATE |
| 43 / 68 | 63.2% | 8.00040% | HIGH | CRITICAL |
| 2 / 3 | 66.7% | 8.74852% | 8.8% monthly | 8.7% monthly |
| 1 / 19 | 5.3% | 0.44955% | 0.5% monthly | 0.4% monthly |

Two losses in six still show 33.3% annually. With a starting base, zero losses yield LOW and total loss yields CRITICAL. With no starting base, the rate stays missing, the two numeric handoff values stay null and no severity appears. Five standalone rate controls retained their results.

The paid check now passes the measured share separately at `src/scale-paid-check.ts` lines 934 to 952. The playbook uses the share before formatting at `src/rw-launch.ts` lines 1037 to 1041 and 1117 to 1119. No new public input is required.

### R2 · Reasons and hypotheses

The exact compact control in `tests/run40s2-tool-side.test.mjs` line 100 previously produced four reasons and three paid hypotheses. Only alpha and beta remain. The earlier semicolon example with `1.` and `2)` between two causes previously produced four of each. The two valid causes now appear in the same order in both handoffs. Newline separators and longer numeric markers passed too.

I checked that the paid reason list matches the interview hypothesis list item by item. Examples with 1,250 orders, 1,250,000 requests and 1,250.50 in fees kept each quantity together. A second cause beginning with 12 orders now stays separate after a comma without a following space. Substantive numbered claims survived in the standalone interview kit. The relevant checks are in `src/utils.ts` lines 397 to 400 and `src/scale-paid-check.ts` lines 267 to 274.

## Regression checks

Each session ran 53 targeted calls and 65 earlier probes on each head build. All three builds and both clients agreed. Against `9536a8f5`, 35 of the 53 targeted answers changed, 10 for R1 and 25 for R2. Seven of the 65 earlier answers changed, four for R1 and three for R2. These probe sets overlap and are separate from the replay below.

### Replay against 47b654ae

I combined the distinct serialized requests captured from the current suites at the baseline and final head. This gave 17,261 requests per client. I added 90 controls unique to the intermediate revision to retain the earlier coverage. I called the final server for every request, reused 2,366 saved baseline responses from the first recheck and called the baseline server for the rest. The comparison includes error responses.

Of the 17,261 endpoint requests, 2,381 changed. Four of the 90 extra controls changed under F6 and F7. Across all 17,351 requests per client, 14,966 complete responses matched and 2,385 changed. Both clients produced identical sets of changed requests and responses. Counts within a row can overlap.

| Tool | Replayed | Changed | Findings explaining the differences |
| --- | ---: | ---: | --- |
| `scale_paid_check` | 2,374 | 754 | F1 rounded amounts in 523, F2 removal of the nested product in 754 including 166 sector changes, F3 annual rate text in 10, F5 currency in 13, F7 and R2 reasons in 4, F9 wording in 753 |
| `segment_and_seat_cut_check` | 2,353 | 911 | F1 precision in 898 including 867 formatted comparison notes, F5 currency labels in 13 |
| `retention_playbook` | 1,871 | 683 | F4 article in 2, F7 and R2 reason filtering in 27, F9 wording in 655. One response contains both F4 and F7. |
| `customer_interview_kit` | 1,071 | 37 | F6 grouping and filtering, including R2 empty numbered markers |
| Remaining requests | 9,682 | 0 | Other tools and unknown names |

I checked the paid text around the nested drafts, the handoff fields and the dated actions separately. Billing cadence, monthly equivalent and severity agree with the baseline. R1 restores that behavior while retaining the F3 display fix. I found no unrelated structured value change. The 661 requests for tools advertised only in wave also matched when replayed against the wave builds.

### Discovery, build and text

Live `tools/list` responses match `9536a8f5` exactly in every profile. Current and slice list 10 tools each and wave lists 12. Against `47b654ae` the only differences are the two F5 currency descriptions and the F8 metric value description. The new loss share is internal.

All 256 committed dist files matched a fresh current build. Both `npm audit` and `npm audit --omit=dev` returned zero vulnerabilities. No dependency, public page, styling, widget or rendering template changed. The changes introduce no invented figure, default currency or dash punctuation in user facing text. Omitted and null currency agree and neither supplies a currency. Supplied currency labels remain intact.

### Tests

I ran the full suite in each head build on Node 24.19.0. I compared test names, failure files and dispositions with the saved full runs at `47b654ae` from the first recheck, using the same runtime and lock file. All eight new R1 and R2 cases failed by assertion on `9536a8f5` and passed on `bf9e5fb5` in every profile. The two punctuation controls changed their filler characters. Their actual inputs and assertions remain intact.

The three suites and the replay ran concurrently. I then reran the timing checks and affected API files serially without changing any limits or inputs. The verified counts below replace each affected result once and include every test in the files that timed out at startup.

| Build | Run | Total | Pass | Fail | Skip | TODO |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| current | Baseline | 12,181 | 12,092 | 21 | 67 | 1 |
| current | Head first run | 12,203 | 12,112 | 23 | 67 | 1 |
| current | Head verified | 12,203 | 12,114 | 21 | 67 | 1 |
| slice | Baseline | 12,181 | 12,092 | 21 | 67 | 1 |
| slice | Head first run | 12,187 | 12,094 | 25 | 67 | 1 |
| slice | Head verified | 12,203 | 12,114 | 21 | 67 | 1 |
| wave | Baseline | 12,212 | 12,041 | 103 | 67 | 1 |
| wave | Head first run | 12,234 | 12,061 | 105 | 67 | 1 |
| wave | Head verified | 12,234 | 12,063 | 103 | 67 | 1 |

The initial runs had two CPU check failures each in current and slice and one in wave. Both timing checks passed in isolation on both revisions in all three builds. The escape code, timing tests and limits are byte identical across revisions. Two slice files timed out at initialization, so the runner initially reported two file failures in place of 18 cases. One wave tool call also timed out. Both affected API files passed all 18 cases serially in each head build.

After those reruns the failure sets exactly matched the baseline. The 21 shared failures require private inputs unavailable in the workspace. Wave retains 82 additional baseline failures involving inventory, widget payloads and contract expectations. All 22 tests added since the baseline pass in each build. No existing test was dropped, newly skipped or weakened.
