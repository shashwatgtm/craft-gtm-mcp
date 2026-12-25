# CRAFT GTM r2 short recheck, 25 December 2026

Reviewer: Watcher T scheduled recheck, read only.
Branch under review: `release/craft-gtm-mcp-20261224-r2` at `755c45414869e60577ed4cd05610b497e87187cd` (confirmed with git ls-remote; the head had not moved).
Previous review: `REVIEW-CRAFT-GTM-R2-20261224.md` on `claude/craft-gtm-r2-review-20261224` at `a3a3490b`, which reviewed `533e9791` and was NOT READY.
Live: `e8a691d3`. Range rechecked: `533e9791..755c4541` (eeb8155, 5844b25, 9369827, 8488bdb, 1f87ffd, 7a4d2dd, cfde181, 755c454).
Toolchain: Node v24.24.0, npm 11.21.3, HELIX_PROFILE unset.

## Verdict: READY WITH MINORS

| Severity | Count |
|---|---|
| BLOCKER | 0 |
| MAJOR | 0 |
| MINOR | 2 |
| NOISE (expected private data cases) | 21 |

B1 and M1 to M5 are closed. Parity against live holds apart from the two accepted differences and the region line. The two minors are about how fixes are evidenced, not about tool output.

## Findings

| ID | Severity | Area | Status or finding | Evidence |
|---|---|---|---|---|
| B1 | BLOCKER (previous) | Dependency gate | CLOSED | `npm audit` and `npm audit --omit=dev` at the head: 0 info, 0 low, 0 moderate, 0 high, 0 critical. Overrides in eeb8155; linkedom stays 0.18.15. |
| M1 | MAJOR (previous) | customer_interview_kit output | CLOSED (cited baseline update) | 5844b25 replaces the stale expectation with the owner rule of 13 Nov in `src/pricing-lines.ts` (arrived in 850e9ad): tools outside `PRICED_TOOLS` keep the sector line and drop "Business model: not stated". New assertion is an anchored exact match of the sector line plus a negative match. Passes at the head. |
| M2 | MAJOR (previous) | crisis_planner output | CLOSED (cited baseline update) | Same rule and same commit; anchored match `^\*Sector: telecom \(from your choice\)\.\*$` plus a negative match. Passes at the head. |
| M3 | MAJOR (previous) | tools/list text test | CLOSED (accepted), see N1 | 9369827 lets "JSON" through in field hints only, not in tool descriptions. The 13 hints are live text at e8a691d3 and come from d92b693b (owner commit "docs: clarify Glama tool descriptions and input formats"). |
| M4 | MAJOR (previous) | tools/list baseline | CLOSED | 8488bdb repins `tests/fixtures/release-production-tools.json` to e8a691d3 (cites d92b693b). The pinned tools_list equals the live e8a691d3 tools/list over stdio byte for byte once `_meta` is dropped (the fixture format never held `_meta`; it is absent at 533e9791 too). |
| M5 | MAJOR (previous) | tools/list baseline | CLOSED | Same pin as M4; `tests/segment-check.test.mjs` passes at the head. |
| N1 | MINOR | Test strictness | 9369827 widens an assertion's exception set (adds `FORMAT_ACRONYMS = {JSON}` for field hints). It is narrow and matches live owner text, but it is a loosening and its message gives a reason without citing d92b693b, the commit that put JSON in the hints. | `tests/run20-text-numbers.test.mjs` lines 25 to 43. |
| N2 | MINOR | Fix evidence | None of the six fixes has a test that fails at its parent source and passes at the head. M1 to M5 are test or fixture updates with no source change: the head versions of the five test files and two fixtures, run against the 533e9791 source, give 73 pass and 0 fail (the 533e9791 versions give 68 pass, 5 fail). B1 has no test; only the audit gate guards the overrides. Acceptable for cited baseline updates as the previous review allowed, recorded so it is visible. | Run in a scratch worktree of 533e9791, then restored. |

## 1. B1 and M1 to M5

See the table. No test deleted, no skip or todo added (skipped 67 and todo 1 at both 533e9791 and the head). The only assertion widened is N1. Changed pins and the commits they cite:

* 8488bdb: tools_list and nine answer hashes; cites d92b693b and says the answers were captured at 533e9791. Checked: every 533e9791 answer hash equals the 8488bdb pin.
* cfde181: answer hashes, 18 snapshots, `missing-input-baseline.json`, `main-ec13f3f-other-tools.json` and the region assertion in `tests/run19-d80.test.mjs`; cites 1f87ffd. Checked: every head answer, with the region line swapped back to the old wording, hashes to its 533e9791 value (table in section 2).

## 2. Accepted differences against live e8a691d3

Hash = sha256 of `JSON.stringify` of the in process tools/call result, with the inputs in `tests/fixtures/segment-check/existing-tool-responses.json`. "Head normalised" = head result with "Western Europe or North America?" replaced by "Western Europe or the United States?".

| Case | e8a691d3 | 533e9791 | head | head normalised | head pin |
|---|---|---|---|---|---|
| pmf_scorecard | 5ca7a4d2 | c604f950 | b499e84a | c604f950 | b499e84a |
| scale_paid_check | 1c8f5fd2 | ea705fd2 | ea705fd2 | ea705fd2 | ea705fd2 |
| launch_commander | bcb02fdd | bcb02fdd | 904313c6 | bcb02fdd | 904313c6 |
| customer_interview_kit | 1ea2de8d | 1ea2de8d | b57e0a21 | 1ea2de8d | b57e0a21 |
| retention_playbook | 61a9ab84 | 61a9ab84 | 58969fbe | 61a9ab84 | 58969fbe |
| partner_architect | 752c5502 | 752c5502 | ea8f57f9 | 752c5502 | ea8f57f9 |
| crisis_planner | b4e517f5 | b4e517f5 | 66f31db3 | b4e517f5 | 66f31db3 |
| competitive_intel | d7dba1e1 | d7dba1e1 | 2ee6a051 | d7dba1e1 | 2ee6a051 |
| craft_gtm_analyzer | e7023fb7 | e7023fb7 | c94b3f8c | e7023fb7 | c94b3f8c |

* pmf_scorecard: byte identical at 533e9791 and the head apart from the region line. The difference from live traces to 03b06f4 ("Fix retention first", replaceable example defaults, "MISSING: analysis date", "Scale supported by the supplied figures: No."), 43ec458 (missing evidence lines such as "MISSING: time in market" and "MISSING: lifetime value to acquisition cost ratio") and 5f4c6ce (stated periods; the retention period sentence). Each string was located with `git log -S` in `e8a691d3..533e9791`.
* scale_paid_check: byte identical at 533e9791 and the head (no region line in this answer). Live gives "Small capped test" from example lines (CAPPED_TEST); r2 gives "Not enough data yet" with "MISSING: stop line" and "MISSING: payback line months" (NO_VERDICT), as `tests/missing-input-rule.test.mjs` "an incomplete spending decision cannot authorize a capped test for a small cohort" requires. Traced to 43ec458 (`git log -S "Set your keep line before making a spending decision"`).

## 3. Region

* e8a691d3 `src/region-reader.ts:4`: `Region context: Which region applies: India, Southeast Asia, Middle East and Africa, UK, Western Europe or the United States? Add it to your description and rerun.`
* 533e9791 `src/region-reader.ts:4`: same as e8a691d3.
* head `src/region-reader.ts:4`: `Region context: Which region applies: India, Southeast Asia, Middle East and Africa, UK, Western Europe or North America? Add it to your description and rerun.`
* revenue-enablement-mcp at ff574201752f94131b98567276778d622f64bc57 `src/region-reader.ts:4` (read through the GitHub API): `Region context: Which region applies: India, Southeast Asia, Middle East and Africa, UK, Western Europe or North America? Add it to your description and rerun.` The head line is identical.

The line ends "Western Europe or North America?". The United States becomes North America, which contains it: a widening, not a narrowing. In 533e9791..head the only src change in this area is that one line (`git diff --stat 533e9791 HEAD -- src/regions.ts dist/regions.js` is empty; `src/regions.ts` sha256 prefix 91b4ccefc281d0d2 at both). No country data or mapping changed. The earlier `src/regions.ts` change between e8a691d3 and 533e9791 (d83dd9f, CCPA wording and data hash) was in the previously reviewed range.

## 4. Parity over stdio

`node dist/index.js` at e8a691d3 and the head, using the head's `tests/hardening-20261224/fixtures.mjs` for both.

| Request | e8a691d3 | head | Result |
|---|---|---|---|
| initialize | 811c1d1b | 811c1d1b | equal |
| tools/list | 660f6479 | 660f6479 | equal (10 tools) |
| resources/list | fa5c03eb | fa5c03eb | equal |
| pmf_scorecard | 127a5ab8 | 977808dd (normalised 3046b05b, equal to 533e9791) | accepted difference |
| launch_commander | bf4c0647 | 3d2e0604 (normalised bf4c0647) | region line only |
| customer_interview_kit | 74df01c0 | 4a80e1c2 (normalised 74df01c0) | region line only |
| retention_playbook | 748f88f6 | d2fdf903 (normalised 748f88f6) | region line only |
| partner_architect | f6bc0991 | 5e1b4417 (normalised f6bc0991) | region line only |
| crisis_planner | d54c599a | 8d9caacb (normalised d54c599a) | region line only |
| competitive_intel | 78208fb9 | 9198cd2a (normalised 78208fb9) | region line only |
| craft_gtm_analyzer | 200a37ec | f6504ae9 (normalised 200a37ec) | region line only |
| scale_paid_check | 96fd76d7 | 96fd76d7 | equal (this fixture supplies both lines) |
| segment_and_seat_cut_check | 40fd4ba0 | 40fd4ba0 | equal |

A text diff of launch_commander and crisis_planner shows exactly one changed line, the region question. No other difference, so no parity MAJOR.

## 5. Public page change in 755c454

```
--- a/public/tools/pmf-scorecard/index.html
+++ b/public/tools/pmf-scorecard/index.html
@@ -491,7 +491,7 @@
-<p>Region context: Which region applies: India, Southeast Asia, Middle East and Africa, UK, Western Europe or the United States? Add it to your description and rerun.</p></div></details>
+<p>Region context: Which region applies: India, Southeast Asia, Middle East and Africa, UK, Western Europe or North America? Add it to your description and rerun.</p></div></details>
```

One line, only the saved example's region question. No finding.

## 6. Dependency gate

| Audit | 533e9791 | head |
|---|---|---|
| full | 0 critical, 3 high, 1 moderate, 1 low | 0 at every severity |
| omit dev | 0 critical, 0 high, 1 moderate, 1 low | 0 at every severity |

package.json and package-lock.json changes since 533e9791, all in eeb8155 (reason: B1):

* package.json adds `overrides`: domutils `^4.1.2`, htmlparser2 `11.0.0`, semver `7.8.6`, hono `4.13.26`.
* Lock: domutils 3.2.2 to 4.1.2, htmlparser2 10.1.0 to 11.0.0, dom-serializer 2.0.0 to 3.2.0, domhandler 5.0.3 to 6.0.1, domelementtype 2.3.0 to 3.0.0, entities 4.5.0 to 9.0.0 (and the htmlparser2 nested entities 7.0.1 to 8.1.0); the five `css-select/node_modules/*` duplicates removed because the hoisted versions now satisfy css-select; semver 7.8.5 to 7.8.6 (moderate ReDoS); hono 4.13.23 to 4.13.26 (low Host header advisory). linkedom unchanged at 0.18.15. All dev parser packages now need Node 20.19 or later, which Node 24 meets.
* Lock entries with a libc field: 0 at e8a691d3, 533e9791 and the head. None lost.

The parser bumps are major versions under linkedom; the full test run (section 9) shows no new failure.

## 7. Panels

* resources/list over stdio is byte equal to e8a691d3 (fa5c03eb), `ui://helix/results/v1.html` only, in the current profile. No widget source changed in this range; only `buildHash` moved (8a8fa50a2d78 to df913b371889 in 7a4d2dd).
* `tests/wave3-panel-addresses.test.mjs` at the head: 29 tests, 29 pass, 0 fail, including "invalid Wave 3 addresses return the normal unknown resource error" and the cached read tests in the current, slice and wave profiles.

## 8. Generated files

`npm ci` then `npm run build` (HELIX_PROFILE unset) at the head leaves `git status` clean.

```
> node scripts/check-current-dist.mjs
PASS 252 committed dist files equal a fresh current build
```

`git status` stayed clean after the check and after the full test run.

## 9. Tests (`node --test`, Node 24)

| Commit | Tests | Pass | Fail | Skipped | Todo |
|---|---|---|---|---|---|
| 533e9791 | 12123 | 12029 | 26 | 67 | 1 |
| head | 12123 | 12034 | 21 | 67 | 1 |

No test that passes at 533e9791 fails at the head. The five that now pass are the M1 to M5 tests. Failures at the head:

| # | Test | File | Cause | Class |
|---|---|---|---|---|
| 1 | scripts/test-in-field.mjs | scripts/test-in-field.mjs | HELIX_WORK unset: "In-field suite requires HELIX_WORK pointing to the private work folder" | NOISE (private data) |
| 2 | 13. data/*.json files run without error and echo the rows received | tests/scale-paid-check.test.mjs | ENOENT `../../data/[company].json`, outside the repo | NOISE (private data) |
| 3 | 14. [company] churn_reasons produce three Reason headings | tests/scale-paid-check.test.mjs | ENOENT `../../data/[company].json` | NOISE (private data) |
| 4 to 21 | Spec Section rt01 to rt18 (18 tests) | tests/scale-paid-check-redteam.test.mjs | ENOENT `../../out/redteam-inputs/rtNN-*.json`, outside the repo | NOISE (private data) |

These are the 21 expected private data cases. The todo is "SaaS billing contract, paraphrase" in tests/field-evals.test.mjs and is not a failure.

## 10. Safety and text

* Added lines in 533e9791..head: no secrets, tokens, keys or email addresses; no new client or prospect names (test names that already held a company name are written here as [company]).
* New user facing text is the region question only: no dashes as punctuation, no exclamation marks.
* All eight commit messages end with `[skip netlify] [skip ci]`.

## Not done

Nothing was merged, tagged, deployed or published. No netlify command or deploy script was run. revenue-enablement-mcp was read through the GitHub API only.
