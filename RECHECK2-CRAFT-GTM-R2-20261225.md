# CRAFT GTM r2 short recheck 2, 25 December 2026

Reviewer: scheduled read only recheck (T-377).
Branch under review: `release/craft-gtm-mcp-20261224-r2` at `e3ef6294` (confirmed with git ls-remote before and after the run; the head had not moved).
Previous recheck: `RECHECK-CRAFT-GTM-R2-20261225.md` on `claude/craft-gtm-r2-recheck-20261225` at `8afc1b0b`, READY WITH MINORS 0/0/2 on `755c4541`.
Live: `e8a691d3`. Range: `755c4541..e3ef6294` (`8e9385d4`, `8294519d`, `e3ef6294`).
Toolchain: Node v24.24.0, npm 11.21.3, HELIX_PROFILE unset. Every commit was checked out in its own worktree with `npm ci`.

## Verdict: READY WITH MINORS

| Severity | Count |
|---|---|
| BLOCKER | 0 |
| MAJOR | 0 |
| MINOR | 2 (N1 and N2, both carried over, unchanged) |
| NOISE (expected private data cases) | 21 |

The invalid input regression found in the draft compare is fixed. Every invalid input answer at the head is byte equal to live or differs only in a way its cited commit names on purpose. Valid answers and tools/list are byte equal to `755c4541`.

## Findings

| ID | Severity | Area | Status or finding | Evidence |
|---|---|---|---|---|
| R1 | (draft compare) | Invalid input on segment_and_seat_cut_check and scale_paid_check | CLOSED | Both cases are byte equal to live at the head (section 1). |
| C1 | none | Citations in `tests/fixtures/invalid-input-parity.json` | All accepted, none rejected | 132 kept differences, 9 cited commits opened; each commit message or diff names the behaviour (section 2). |
| N1 | MINOR | Test strictness | STILL OPEN, unchanged | `tests/run20-text-numbers.test.mjs` is not changed in this range; `FORMAT_ACRONYMS` still widens the field hint exception set and no commit in the range cites `d92b693b`. |
| N2 | MINOR | Fix evidence | STILL OPEN, unchanged for the earlier fixes | The earlier fixes M1 to M5 still have no test that fails at their parent source. This round is better: the 10 new parity tests fail at `755c4541` and pass at the head (section 4). |
| I1 | info | Dead code | not counted | `src/missing-input.ts` and `dist/missing-input.js` are no longer imported by the server or the web form; only `tests/missing-input-rule.test.mjs` still imports the helper. Harmless; could be removed later. |

## 1. Trace

`43ec458a` ("Identify missing evidence and preserve live PMF scoring and currencies") is the commit that changed the validation and its wording:

* `src/server.ts`: replaced the top level required check (message "Missing required input for <tool>: <field>. Provide it and call the tool again.") with `requiredInputMessages(args, tool.inputSchema)`, a recursive check from the new `src/missing-input.ts` that runs before each tool's own errors and prints "MISSING: <field>" lines, including entries inside lists.
* `netlify/functions/api.mjs`: the web form changed from "<field> is required." to the same helper.

`8e9385d4` undoes both. `src/server.ts` at the head restores the pre `43ec458a` required check word for word, keeps the type guard from `5893b35a` but skips it for `as_of` and `segments` entry names so the dedicated validators answer first, and lets scale_paid_check customer rows through to the row checks. `netlify/functions/api.mjs` is now byte equal to live.

Answers (stdio, text of the result):

| Case | e8a691d3 (live) | 755c4541 | e3ef6294 (head) |
|---|---|---|---|
| segment_and_seat_cut_check, segments `[{}]` | isError true, structured content present: "Segment and Seat Cut Check cannot run yet:" then "- Segment 1 has no name. Name each segment in your own words." | isError true, no structured content: "MISSING: segments entry 1 name" then "Supply the segments entry 1 name." | equal to live, byte for byte |
| scale_paid_check, schema sample inputs | isError true: "Scale Paid Check: Give the check date as a real date in year-month-day order, for example 2026-09-30." | isError true: 9 MISSING blocks (customers entries 1 and 2: id, signed, segment, monthly fee; then metrics) | equal to live, byte for byte |

## 2. Invalid input parity over stdio

Method: `node dist/index.js` at `e8a691d3` and at the head, one session each, sha256 and text of `JSON.stringify(result)` compared per call. Cases: the 362 cases of `tests/helpers/invalid-input-cases.mjs`, plus 366 of my own: a number and a list for every text field at every depth, text for every number, a negative number, text for every boolean, text for every list, two empty entries in every list, each required field of a list entry removed in turn, an extra unknown field, a list as the whole arguments, and segments `[{}]` alone.

| Tool | Builder cases | Equal to live | Kept (commits) | Own cases | Own equal | Own differing (cause) | Citations rejected |
|---|---|---|---|---|---|---|---|
| pmf_scorecard | 23 | 14 | 9 (5893b35 x8; c73730f+03b06f4+43ec458+5f4c6ce+1f87ffd x1) | 16 | 1 | 15 (14 type guard 5893b35; 1 accepted PMF answer difference plus region line) | 0 |
| launch_commander | 33 | 19 | 14 (5893b35 x12; 1f87ffd x1; c73730f+1f87ffd x1) | 24 | 1 | 23 (22 type guard; 1 region line) | 0 |
| customer_interview_kit | 25 | 15 | 10 (5893b35 x9; 1f87ffd x1) | 18 | 1 | 17 (16 type guard; 1 region line) | 0 |
| retention_playbook | 26 | 14 | 12 (5893b35 x11; 1f87ffd x1) | 22 | 1 | 21 (20 type guard; 1 region line) | 0 |
| partner_architect | 33 | 21 | 12 (5893b35 x11; 1f87ffd x1) | 22 | 1 | 21 (20 type guard; 1 region line) | 0 |
| crisis_planner | 30 | 19 | 11 (5893b35 x10; 1f87ffd x1) | 20 | 1 | 19 (18 type guard; 1 region line) | 0 |
| competitive_intel | 23 | 10 | 13 (5893b35 x12; 1f87ffd x1) | 24 | 1 | 23 (22 type guard; 1 region line) | 0 |
| craft_gtm_analyzer | 18 | 10 | 8 (5893b35 x7; c73730f+1f87ffd x1) | 14 | 1 | 13 (12 type guard; 1 region line) | 0 |
| scale_paid_check | 86 | 55 | 31 (94edac5 x12; fd6b40e x9; 5893b35 x6; 1e80649 x4) | 69 | 40 | 29 (11 type guard; 8 row identity, segment or fee 94edac5; 4 monthly activity 1e80649; 6 metrics fd6b40e) | 0 |
| segment_and_seat_cut_check | 65 | 53 | 12 (5893b35 x12) | 137 | 116 | 21 (type guard 5893b35) | 0 |
| Total | 362 | 230 | 132 | 366 | 164 | 202 | 0 |

Builder totals confirmed: 362 cases, 230 equal, 132 kept, and every kept case at the head hashes to its pinned expected value. No case pinned as equal differs and no case pinned as kept is equal.

Citation check, each commit opened:

* `5893b35a` (98 builder cases, 176 own): message "Validate string, boolean and container types before dispatch for all ten current tools"; the diff adds exactly the "<field> must be text / true or false / a list / an object" refusal. All 274 differences are that refusal (checked by pattern, isError true). Where live differed, it either crashed with an internal error text (88 own cases) or answered normally on a value of the wrong type (88 own cases). Covered on purpose.
* `94edac57` (12): "Reject scale_paid_check customer rows missing required identity, segment or fee"; the diff stops using the row number as a stand in id, rejects a missing segment and a missing or non numeric fee. The differences are rows rejected for id, segment or fee and the verdict that follows. Covered.
* `1e806490` (4): "Reject invalid scale_paid_check monthly activity before seasonal classification"; the diff rejects monthly starts that are not a list of nonnegative counts. The differences are exactly those rows. Covered.
* `fd6b40e8` (9): "Require a name and finite value for scale_paid_check metrics"; the diff returns "Give each metric a name and a numeric value." The differences are that refusal (one live case was an internal error text). Covered.
* `c73730f9` (3): "Flag impossible plan and assessment dates"; the differences are the impossible date lines in launch_commander goals, craft_gtm_analyzer timeline and the pmf_scorecard assessment date line. Covered.
* `1f87ffd5` (9 builder cases, 7 own): the region question widened to North America; in those cases it is the only changed line or is combined with another cited change. Covered.
* `03b06f41`, `43ec458a`, `5f4c6ced` (1): the pmf_scorecard answer with a bad date in the metrics is the accepted PMF answer difference confirmed in T-345. Covered.

The pmf_scorecard line "MISSING: analysis date" from `03b06f41` is still present in the valid answer at the head.

## 3. Valid input

Inputs: the ten fixtures in `tests/hardening-20261224/fixtures.mjs` plus every tool call found in `tests/fixtures` (field eval booking, region baseline, round 5 reader cases, the scale paid other tools set and the segment check existing responses): 127 calls, of which 2 name retired tools and get the same unknown tool answer everywhere.

| Request | e8a691d3 | 755c4541 | head |
|---|---|---|---|
| initialize | 811c1d1b | 811c1d1b | 811c1d1b |
| tools/list | 660f6479 | 660f6479 | 660f6479 |
| resources/list | fa5c03eb | fa5c03eb | fa5c03eb |

All 127 tool answers at the head are byte equal to `755c4541`. Against live, with the region line swapped back, the eight region tools are equal; pmf_scorecard (16 calls) and scale_paid_check (2 of 3 calls) carry the accepted differences.

Segment check existing responses (sha256 prefix of the stdio result; same values as the T-345 table):

| Case | e8a691d3 | 755c4541 | head |
|---|---|---|---|
| pmf_scorecard | 5ca7a4d2 | b499e84a | b499e84a |
| scale_paid_check | 1c8f5fd2 | ea705fd2 | ea705fd2 |
| launch_commander | bcb02fdd | 904313c6 | 904313c6 |
| customer_interview_kit | 1ea2de8d | b57e0a21 | b57e0a21 |
| retention_playbook | 61a9ab84 | 58969fbe | 58969fbe |
| partner_architect | 752c5502 | ea8f57f9 | ea8f57f9 |
| crisis_planner | b4e517f5 | 66f31db3 | 66f31db3 |
| competitive_intel | d7dba1e1 | 2ee6a051 | 2ee6a051 |
| craft_gtm_analyzer | e7023fb7 | c94b3f8c | c94b3f8c |

* pmf_scorecard keeps "Fix retention first", "MISSING: analysis date" and "Scale supported by the supplied figures: No." (03b06f4, 43ec458, 5f4c6ce).
* scale_paid_check keeps "Not enough data yet" with "MISSING: stop line" and "MISSING: payback line months".
* The region line still reads "Western Europe or North America?".

## 4. Tests (`node --test`, Node 24)

| Commit | Tests | Pass | Fail | Skipped | Todo |
|---|---|---|---|---|---|
| 533e9791 | 12123 | 12029 | 26 | 67 | 1 |
| 755c4541 | 12123 | 12034 | 21 | 67 | 1 |
| head | 12133 | 12044 | 21 | 67 | 1 |

* The 10 new tests in `tests/invalid-input-parity.test.mjs` (one per tool): copied with their helper and fixture onto `755c4541`, 0 pass and 10 fail; at the head, 10 pass.
* No test that passes at `533e9791` or `755c4541` fails at the head; the head passes every test `755c4541` passes plus the 10 new ones.
* No test deleted, no skip, todo or only added (skipped 67 and todo 1 at all three commits).
* Five existing tests changed their expected text back to the live wording: `tests/live-missing.test.mjs`, `tests/missing-input-rule.test.mjs`, `tests/required-text.test.mjs`, `tests/wave4-reader-refusals.test.mjs`, `tests/whitespace-boundary.test.mjs`. Each now asserts the exact live refusal (mostly full string equality, which is stricter than before); one adds a new negative assertion. None is loosened.

Failures at the head (the same 21 as at `755c4541`):

| # | Test | File | Cause | Class |
|---|---|---|---|---|
| 1 | scripts/test-in-field.mjs | scripts/test-in-field.mjs | private work folder variable not set | NOISE (private data) |
| 2 | 13. data/*.json files run without error and echo the rows received | tests/scale-paid-check.test.mjs | file not found under `../../data/`, outside the repo | NOISE (private data) |
| 3 | 14. [company] churn_reasons produce three Reason headings | tests/scale-paid-check.test.mjs | file not found under `../../data/` | NOISE (private data) |
| 4 to 21 | Spec Section rt01 to rt18 (18 tests) | tests/scale-paid-check-redteam.test.mjs | file not found under `../../out/redteam-inputs/`, outside the repo | NOISE (private data) |

The todo is "SaaS billing contract, paraphrase" in `tests/field-evals.test.mjs` and is not a failure.

## 5. Minors from 8afc1b0b

* N1: still open, unchanged. The test file and its exception set are untouched in this range and no commit cites `d92b693b`.
* N2: still open, unchanged for M1 to M5. This round's own fix does have parent failing tests (section 4).

## 6. Dependency gate

`npm audit` and `npm audit --omit=dev` at the head: 0 info, 0 low, 0 moderate, 0 high, 0 critical. `package.json` and `package-lock.json` are unchanged since `755c4541`.

## 7. Generated files

`npm ci` then `npm run build` (HELIX_PROFILE unset) at the head leaves `git status` clean. `npm run check:current-dist` prints "PASS 252 committed dist files equal a fresh current build". `git status` stayed clean after the check and after the full test run.

## 8. Panels

* resources/list over stdio is byte equal to live (`fa5c03eb`) at `755c4541` and the head.
* `tests/wave3-panel-addresses.test.mjs` at the head: 29 tests, 29 pass, including "invalid Wave 3 addresses return the normal unknown resource error".

## 9. Safety and text

* Added lines in `755c4541..e3ef6294`: no secret looking values, no email addresses, no client or prospect names. The new fixture holds hashes and commit subjects only; the new helper uses the word Example as filler.
* New user facing text: none. The restored refusals ("Missing required input for ...", "<field> is required.") are live text, with no dashes as punctuation and no exclamation marks.
* All three commit messages end with `[skip netlify] [skip ci]` (for `8e9385d4`, both subject and body end with it).

## Not done

Nothing was merged, tagged, deployed or published. No netlify command or deploy script was run. The builder's 135 valid fixture calls were not reproduced as a set; I used my own 127 call set, all equal to `755c4541`.
