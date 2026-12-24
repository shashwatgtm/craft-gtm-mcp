# CRAFT GTM r2 release review, 24 December 2026

Reviewer: Watcher T scheduled review, read only.
Branch under review: `release/craft-gtm-mcp-20261224-r2` at `533e9791f1fc9571434de1da9d21a1cb11ef7754` (confirmed with git ls-remote; the head had not moved).
Live: `e8a691d3`. Release fix: `432cf8ef`. Hardening: `0c3aab2e`. Both `432cf8ef` and `0c3aab2e` are ancestors of the head, so the branch is reviewable.
Toolchain: Node v24.24.0, npm 11.21.3, HELIX_PROFILE unset.

## Verdict: NOT READY

| Severity | Count |
|---|---|
| BLOCKER | 1 |
| MAJOR | 5 |
| MINOR | 0 |
| NOISE (old failures with harness only evidence) | 21 |

None of the findings was introduced by the five commits after `432cf8ef`. The head is clean on scope, trace commits, merge resolution, generated files, parity, panels, outbound paths and safety. It is NOT READY because the dependency gate fails (3 high advisories in the full audit) and because Watcher W's rule makes five old failures that touch tools/list or tool output MAJOR.

## Findings

| ID | Severity | Area | Finding | Introduced by |
|---|---|---|---|---|
| B1 | BLOCKER | Dependency gate | Full `npm audit` at the head shows 3 high (domutils, htmlparser2, linkedom), 1 moderate, 1 low. The gate needs 0 high. All three come from the devDependency `linkedom` 0.18.15 (pinned); the production audit has 0 high. | Already at live `e8a691d3`; not cleared |
| M1 | MAJOR | Old failure, tool output | `tests/round4-owner-quality.test.mjs:4` "Part 1d customer_interview_kit unstated model": customer_interview_kit output no longer has the line "Business model: not stated. Tell us how you charge and the plan will adjust." | Fails at e8a691d3, 432cf8ef, 0c3aab2e and head |
| M2 | MAJOR | Old failure, tool output | `tests/run22-r2-cgw2.test.mjs:140` "crisis: a telecom company with only a name is not told it sells per-site connectivity": crisis_planner output for a name only telecom company ([company]) lacks the same "Business model: not stated" line. | Fails on all four |
| M3 | MAJOR | Old failure, tools/list | `tests/run20-text-numbers.test.mjs` "tools/list: no ALL-CAPS word in any tool description or field hint": 13 field hints in scale_paid_check (customers, metrics, stop_line, payback_line_months, gross_margin, paid_cac, blended_cac, test_cap, win_rate_floor, win_rate_target) and segment_and_seat_cut_check (gross_margin_percent, segments, confirmed) contain "JSON", which the test's acronym list does not except. | Fails on all four |
| M4 | MAJOR | Old failure, tools/list | `tests/segment-check-independent.test.mjs:161` "all existing tool definitions and all nine answers remain byte identical to the builder baseline": the pmf_scorecard description differs from the stored baseline. | Fails on all four |
| M5 | MAJOR | Old failure, tools/list | `tests/segment-check.test.mjs` "tools/list grows by exactly one and every existing tool is unchanged": same pmf_scorecard description drift against the baseline. | Fails on all four |

M1 to M5 are classed MAJOR under Watcher W's rule because each touches tools/list or a tool's output. "Same failures as before" is not a pass reason. Each needs either a source fix or a cited, intended baseline update.

## 1. Scope (INT)

`git diff 432cf8ef..533e9791` covers 65 files: the hardening merge `aecbafe` (40 files, tests and src), the rebuild `3066cb5` (dist and `src/build-profile.ts`), trace commits `780754d` (1 test line) and `0b2a613` (2 snapshots), and the pattern commit `533e979` (`src/widget-layer.ts`, `src/build-profile.ts`, dist, `tests/wave3-panel-addresses.test.mjs`). No report files, receipts or archives outside tests. `tests/hardening-20261224/INVENTORY.md` is a test inventory inside tests, which is allowed. PASS.

## 2. Trace commits

* `780754d` changes the expected pmf_scorecard heading from "# Product-Market Fit Scorecard" to "# Product Market Fit Scorecard". Cause confirmed: `03b06f4` ("Distinguish PMF evidence gaps from measured blockers and show replaceable defaults") changes that heading in `src/pmf-scorecard.ts`. The commit message cites it. The assertion is still an exact heading match.
* `0b2a613` refreshes `pmf_scorecard.txt` and `pmf_scorecard.dom.txt`. Causes confirmed: `03b06f4` adds "Fix retention first", "MISSING: analysis date", "Scale supported by the supplied figures: No." and the RETENTION priority action; `5f4c6ce` ("Compare PMF figures over stated periods") replaces the churn versus retention disagreement with "Confirm the retention period before comparing this figure with churn." when no retention period is stated. The message cites both. The snapshot test is still an exact comparison.
* `533e979` is the wave3 pattern commit (see section 7).
* No test deleted, no assertion loosened, no skip or todo added. The skipped count is 67 and todo is 1 at all four commits. PASS.

## 3. Merge with conflicts

Replaying `git merge --no-ff 0c3aab2e` onto `432cf8ef` conflicts only in generated files: `src/build-profile.ts`, `dist/build-profile.js` and four dist source maps. `src/server.ts` and `src/scale-paid-check.ts` merged automatically. The src and tests trees of `aecbafe` are byte identical to the automatic merge (apart from `src/build-profile.ts`, resolved to the 432cf8ef side and then regenerated in `3066cb5`). Both parents' intents are kept. PASS.

## 4. Generated files

`npm ci` then `npm run build` at the head leaves `git status` clean.

```
> node scripts/check-current-dist.mjs
PASS 252 committed dist files equal a fresh current build
```

`git status` is still clean after the check. PASS.

## 5. Tests (`node --test`, Node 24)

| Commit | Tests | Pass | Fail | Skipped | Todo |
|---|---|---|---|---|---|
| e8a691d3 (live) | 8984 | 8852 | 64 | 67 | 1 |
| 432cf8ef (release fix) | 9277 | 9183 | 26 | 67 | 1 |
| 0c3aab2e (hardening) | 11801 | 11669 | 64 | 67 | 1 |
| 533e9791 (head) | 12123 | 12029 | 26 | 67 | 1 |

The 26 head failures are a subset of the failures on both parents (and on live). No test that passes on either parent fails at the head. The 38 extra failures on `0c3aab2e` (p1 regions byte parity, qfix RTM05, q13 RC-19, host review, front door bytes) are 432cf8ef side fixes that the hardening branch lacked, and they pass at the head.

## 6. Parity (Watcher R)

`git rev-list e8a691d3 ^533e9791` is empty.

Over stdio (`node dist/index.js`), at `e8a691d3` and the head: initialize (protocol 2025-06-18), tools/list, resources/list and one tools/call per tool using `tests/hardening-20261224/fixtures.mjs` (fixtures from the head, applied to both).

* initialize: identical (craft-gtm-mcp 2.2.25).
* tools/list: identical, 10 tools, every definition byte equal.
* resources/list: identical, `ui://helix/results/v1.html` only.
* tools/call: 9 of 10 identical. pmf_scorecard differs: new heading, "Fix retention first" call with example defaults and risk line, "MISSING: analysis date", a benchmark comparison table without the disagreement row, "Scale supported by the supplied figures: No.", the churn analysis capped at Good above 1.5%, "Confirm the retention period before comparing this figure with churn." and a RETENTION priority action. All of it is the same at `432cf8ef`, so it comes from `03b06f4` and `5f4c6ce` (intended fixes), not from the new commits. The head output equals the refreshed snapshot.
* Head against 432cf8ef: tools/list and every tools/call identical.

## 7. Panels

The history (`git log -p -S "ui://" --all`) shows these served address families: `ui://helix/results/v1.html`, `ui://helix/<tool>/v1.html`, the five permanent aliases `ui://helix-wave3-cda89208e55a/<tool>.html`, and `ui://helix-wave3-<buildHash>/<tool>.html` for every build hash ever committed in `src/build-profile.ts` (41 distinct hashes, including live wave `de20c23ec867`). The other ui:// strings are test only negatives.

At the head, in each profile (current, slice, wave), every panel tool (event_portfolio_plan, gtm_motion_diagnostic, launch_commander, partner_architect, craft_gtm_analyzer) resolves under all 41 historic hashes, the alias hash and the current build hash, each returning the current view with the requested uri (215 reads), plus every advertised uri and the results view. Zero failures.

The code applies `^ui://helix-wave3-[0-9a-f]{12}/([^/]+)\.html$` and then `Object.hasOwn(WIDGETS, name)`, which is the strict pattern with today's panel tools.

resources/list sizes:

| Profile | e8a691d3 | head |
|---|---|---|
| current | 1 | 1 |
| slice | 1 | 1 |
| wave | 6 (5 wave3 hashed plus results) | 6 (5 `ui://helix/<tool>/v1.html` plus results) |

No `ui://helix-wave3-` address is listed at the head in any profile. The wave profile switch to fixed addresses comes from `f0c6f2c`, before 432cf8ef.

Refusals with "Unknown result resource" (code -32602) are covered in `tests/wave3-panel-addresses.test.mjs`, and all pass at the head: 11 hex, 13 hex, uppercase hex, a tool without a panel, an inherited property, the Wave 2 prefix with a hash, path traversal, an extra path segment, a query string and a fragment. PASS.

## 8. Outbound paths

`git grep -n 'fetch(' -- src ':!src/vendor'`: no matches. `git grep -n 'lookup(' -- src`: no matches. No http, https, net, dns or tls imports in src. Outside src the only outbound paths are Netlify Blobs writes and reads (`netlify/lib/usage-count.mjs`, `netlify/edge-functions/ai-bot-counter.js`, `ai-bot-visits.js`) through the platform client, plus the operator script `scripts/check-panel-addresses`, which uses fetch and is not part of the runtime. None of them was changed in this range. No DNS rebinding pattern. PASS.

## 9. Old failures at the head (26)

| # | Test | File | Cause | Class |
|---|---|---|---|---|
| 1 | Part 1d customer_interview_kit unstated model | tests/round4-owner-quality.test.mjs:4 | Output lacks the "Business model: not stated" line | MAJOR (M1) |
| 2 | crisis: a telecom company with only a name is not told it sells per-site connectivity | tests/run22-r2-cgw2.test.mjs:140 | Output lacks the "Business model: not stated" line | MAJOR (M2) |
| 3 | tools/list: no ALL-CAPS word in any tool description or field hint | tests/run20-text-numbers.test.mjs | 13 field hints contain "JSON" | MAJOR (M3) |
| 4 | all existing tool definitions and all nine answers remain byte identical to the builder baseline | tests/segment-check-independent.test.mjs:161 | pmf_scorecard description drifted from the baseline | MAJOR (M4) |
| 5 | tools/list grows by exactly one and every existing tool is unchanged | tests/segment-check.test.mjs | pmf_scorecard description drifted from the baseline | MAJOR (M5) |
| 6 | scripts/test-in-field.mjs | scripts/test-in-field.mjs:7 to 10 | HELIX_WORK (or HELIX_POOL_DIR) unset; the script reads it at line 7 and exits 1 at line 10 with "In-field suite requires HELIX_WORK pointing to the private work folder" | NOISE (private data) |
| 7 | 13. data/*.json files run without error and echo the rows received | tests/scale-paid-check.test.mjs | ENOENT `../../data/[company].json`; dataDir set at line 15 outside the repo, files listed from line 523 | NOISE (private data) |
| 8 | 14. [company] churn_reasons produce three Reason headings | tests/scale-paid-check.test.mjs:549 | ENOENT `../../data/[company].json` read at line 549 | NOISE (private data) |
| 9 to 26 | Spec Section rt01 to rt18 (18 tests) | tests/scale-paid-check-redteam.test.mjs | ENOENT `../../out/redteam-inputs/rtNN-*.json`; redteamSourceDir at line 13 points outside the repo, read at line 93 | NOISE (missing private folder) |

The fold's count holds: 26 = 18 redteam + 5 known assertions + 3 private data. The 18 redteam rows are: rt01 leap day, rt02 stopped and resumed twice, rt03 single segment, rt04 group of exactly five, rt05 one mature cohort, rt06 annual 89 day stop, rt07 fee zero and negative, rt08 duplicate IDs, rt09 invalid dates, rt10 churn reasons with numbers and semicolons, rt11 blended below paid CAC, rt12 test cap below one CAC, rt13 shape test tie, rt14 seasonal half boundary, rt15 zero window churn, rt16 revenue against logo retention, rt17 resumed between checkpoints, rt18 metrics missing fields. Also: one todo (SaaS billing contract paraphrase in tests/field-evals.test.mjs) is reported as todo, not as a failure.

## 10. Dependency gate

| Audit | e8a691d3 | head |
|---|---|---|
| full | 0 critical, 3 high, 1 moderate, 1 low | 0 critical, 3 high, 1 moderate, 1 low |
| omit dev | 0 critical, 0 high, 1 moderate, 1 low | 0 critical, 0 high, 1 moderate, 1 low |

Every live advisory remains, because package.json and package-lock.json are byte identical between e8a691d3 and the head (no bumps, so none need a reason):

* domutils (high, via linkedom and htmlparser2, dev only): remaining. npm offers only a semver major change of linkedom as a fix.
* htmlparser2 (high, dev only): remaining, same chain.
* linkedom 0.18.15 (high, devDependency, pinned): remaining.
* semver 7.0.0 to 7.8.5 ReDoS (moderate, production tree): remaining, fix available.
* hono below 4.13.26 Lambda Host header path confusion (low, production tree through the MCP SDK): remaining, fix available.

The head fails the gate (3 high), which is B1. Lock entries with a libc field: 0 at e8a691d3 and 0 at the head; none lost.

## 11. Safety

The lines the new commits add in src contain no secrets, no client or prospect names, no dashes used as punctuation and no exclamation marks in user facing text. The new user facing strings are "Give each metric a name and a numeric value." and "These numbers are too large for reliable sums. Check the amounts and units." The new tests and snapshots add no client or prospect names. PASS.

## Not done

Nothing was merged, tagged, deployed or published. No netlify command was run.
