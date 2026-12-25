# CRAFT GTM wrong numbers recheck

26 December 2026

**NOT READY** with **0 blockers, 1 major and 1 minor** open.

The original annual rate now displays cleanly. The nested playbook also uses that rounded text to calculate monthly churn. This changes the severity in both client sessions. Retain the measured fraction for calculations and round only the rendered values.

## Scope

The initial `git ls-remote` returned `codex/craft-gtm-wrong-numbers-20261225` at `9536a8f5` and no `claude/cgtm-wn-recheck-20261226`. I fetched both source and review refs and read `REVIEW-CRAFT-GTM-WRONG-NUMBERS-20261225.md` with `git show` at `09a90898`. The comparison starts at `47b654ae`. The five commits are `b3f4ec26`, `09392933`, `82ed028f`, `7efa3519` and `9536a8f5`. I used `e3ef6294` to verify release precision, discovery paths and the page citation.

The server has three build profiles. I opened separate local MCP SDK sessions identifying as ChatGPT and Claude, checked the negotiated client identity and sent real `tools/list` and `tools/call` requests over paired memory transports. The same server serves both clients. This checks the connector responses. It does not exercise either hosted application or its rendering.

## Original findings

| ID | Grade | Status | Evidence in both sessions |
| --- | --- | --- | --- |
| F1 | Major | Closed | The review inputs give capped LTV 18,661, CAC ceiling 11,075 and monthly revenue 3,333 on 40,000 annual revenue. A new case with four fees of 100.125 displays 401 and retains 400.5 in the numeric echo. A unit price of 0.987654321 prints 0.98765432. An ACV of 12,000.98765 prints 12,000.988 in the sizing handoff. All match release precision. |
| F2 | Major | Closed | The fleet title uses the segment. The operations draft signs off with “Your account team” and requests the missing product again. In a new comparison I switched between payroll and scheduling products while holding the segment fixed. The entire nested title, sector and draft became byte identical for each cadence. Annual and monthly still reach the text and handoff. The retention arguments omit product. |
| F3 | Major | Closed for the reported display defect | Two losses in six now print 33.3% in the input echo and rate string. One in seven prints 14.3%. Both numeric fields retain the measured fraction times 100. An empty starting window stays missing with null losses. New boundary cases expose R1 below. |
| F4 | Minor | Closed | The usage model reads “on a usage based model” in the retention answer. |
| F5 | Minor | Closed | Both checks retain US$, Rs., dollars, the Arabic abbreviation and a currency name with spaces in the text and currency field. XYZ and aed remain literal labels. There is no currency validation or conversion promise. Omission and null agree. Empty and blank values carry the missing input notice. |
| F6 | Minor | Closed | The five freight keywords including ETA yield one hypothesis instead of five. Three short claims yield three with either semicolons or newlines. Punctuation after a real claim adds no hypothesis. |
| F7 | Minor | Closed for punctuation alone | Alpha followed by a minus sign, plus sign and hash yields one reason instead of four. Three actual causes still yield three. The 1,250 quantity stays intact. Two causes mixed with punctuation produce two reasons and two hypotheses through the paid check. R2 covers numbered markers. |
| F8 | Minor | Closed | The metric value hint names percentages, counts and period. The schema has those supporting properties and no unit field. |
| F9 | Minor | Closed | One loss in five now gives “You report 20% annual customer churn.” The word churn appears once. |
| F10 | Minor | Left with reason | The correction belongs to the earlier build report, which is absent from this source tree. I verified the citation here. The PMF example changes 1, 7, 1 and 1 cells on lines 446, 450, 454 and 459 respectively against the release. The fix round leaves the page untouched. |

## Open findings

### R1 · Major · Rounded text changes churn severity

At `src/scale-paid-check.ts` lines 933 to 950 the measured percentage passes through `pct` before the playbook call. At `src/rw-launch.ts` lines 1037 to 1059 and 1110 to 1112 the playbook parses the string, compounds it and applies strict monthly thresholds. The two numeric fields at lines 1380 and 1381 of the paid check both copy the exact server value. Agreement between those fields cannot detect the error.

To reproduce, use the paid helper defaults with annual billing. Give every row a distinct ID, the same segment and fee, and the same January 2025 start. Stop the indicated number in January 2026 and leave the others paying at the October 2026 cutoff. Compute monthly percentage as `100 * (1 - (1 - lost / base) ** (1 / 12))`.

| Lost / base | Monthly from counts | Annual text at head | Monthly from text | Baseline severity | Head severity |
| --- | ---: | ---: | ---: | --- | --- |
| 19 / 62 | 3.00343% | 30.6% | 2.99816% | MODERATE | LOW |
| 74 / 161 | 4.99982% | 46% | 5.00528% | MODERATE | HIGH |
| 43 / 68 | 8.00040% | 63.2% | 7.99305% | CRITICAL | HIGH |

Two losses in three also change the printed monthly equivalent from 8.7% to 8.8%. The exact monthly rate is about 8.74852%. Keep the display fix and test the monthly equivalent and all three thresholds against the counts.

### R2 · Minor · Numbered fragments become reasons

The shorter F7 example passes. In the longer review control with alpha, four punctuation markers, `1.`, `1)` and beta, standalone retention still produces four reasons. The paid check produces four reasons and three hypotheses when the commas have no spaces. With just two real causes and `1.` and `2)` separated by semicolons, both revisions produce four reasons and four hypotheses. This is a residual issue. The digit test in `src/utils.ts` accepts both markers. The paid splitter at `src/scale-paid-check.ts` line 267 also preserves a comma before any digit. Check for an otherwise empty numbered marker while retaining quantities such as 1,250.

## Answer comparison

I captured the requests reaching the MCP handler during the two current suites. The baseline produced 20,668 requests and the head produced 20,692. Combining them and deduplicating the serialized parameters gave 17,246 requests. This is a fresh corpus. The earlier review used a different starting revision.

I replayed the union against both current builds in each client session. Per client, 14,880 complete responses matched byte for byte and 2,366 changed. The sets of changed requests and both versions of their responses were identical between clients. No transport exceptions occurred. Error responses were included. A response can reflect several findings.

| Tool | Calls | Changed | Trace |
| --- | ---: | ---: | --- |
| `scale_paid_check` | 2,353 | 743 | F1 amounts in 523, F2 product removal in 743 including 166 sector changes, F3 rate in 2, F5 currency in 13, F7 reasons in 1, F9 wording in 742 |
| `segment_and_seat_cut_check` | 2,345 | 911 | F1 formatting in 898 including 867 changes to text in comparison notes, F5 labels in 13 |
| `retention_playbook` | 1,856 | 678 | F4 article in 2, F7 reason count in 22 and F9 wording in 655. One answer has both F4 and F7. |
| `customer_interview_kit` | 1,064 | 34 | F6 hypothesis grouping and fragment filtering |
| Remaining requests | 9,628 | 0 | Six other current tools, two wave tools requested from current and unknown names |

I also replayed the 661 requests for the two extra wave tools on both wave builds. All 661 responses matched per client, including 543 error responses.

I compared the structured fields and the paid text before and after each nested draft. Billing stayed fixed. The only changed structured paths held currency, formatted comparison notes and the retention or interview handoff fields listed above. The segment text matched after accounting for labeled numbers. The annual rounding changed no severity in this captured set.

Separately, each client ran 65 focused calls per revision and build. Of the 53 changes, 36 were paid, 9 segment, 6 retention and 2 interview. The four changes in monthly equivalents or severity described in R1 came from these probes. The longer marker controls in R2 were additional calls. These sets are separate from the replay totals.

## Discovery and presentation

The current build exposes 10 tools, slice 10 and wave 12. The original review lists 76 description paths and two optional currency properties against `e3ef6294`. The live current comparison covers exactly that set. Against `47b654ae`, three descriptions changed within that scope. Both currency hints now allow a name, code, abbreviation or symbol under F5. The paid metric value hint changed under F8. No type, requirement, tool name, order, metadata or other schema change appeared.

No public file, style, widget or rendering template changed in this round. The added user facing strings contain no invented figure, default currency or dash punctuation. The numeric changes in R1 come from the supplied counts. No dependency or lock file changed. Both `npm audit` and `npm audit --omit=dev` returned zero at every severity. The repository dist check rebuilt current and matched all 256 committed files at both revisions.

## Tests

I ran the full Node test runner in separate worktrees with Node 24.19.0 and the locked dependencies. These counts belong to build profiles. The client sessions above are additional protocol checks.

| Build | Revision | Total | Passed | Failed | Skipped | TODO |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| current | 47b654ae | 12,181 | 12,092 | 21 | 67 | 1 |
| current | 9536a8f5 | 12,195 | 12,106 | 21 | 67 | 1 |
| slice | 47b654ae | 12,181 | 12,092 | 21 | 67 | 1 |
| slice | 9536a8f5 | 12,195 | 12,106 | 21 | 67 | 1 |
| wave | 47b654ae | 12,212 | 12,041 | 103 | 67 | 1 |
| wave | 9536a8f5 | 12,226 | 12,055 | 103 | 67 | 1 |

The failure names and files matched in every pair. There were no new failures, skips, cancellations or TODOs. All builds share 21 failures requiring unavailable private inputs. These comprise one field suite, 18 red team cases and two data cases. Wave also has 82 baseline failures involving the extra tools, widget payloads and contract expectations. The two precision failures in the earlier Node 22 review did not recur here on either revision.

I ran the four new test files unchanged against both revisions in every profile. All 14 cases failed by assertion on the baseline and all 14 passed at the head in each profile. That is four F1 cases, one each for F2, F3 and F4, two for F5, one for F6, two for F7 and one each for F8 and F9.

The existing QA33 test replaced product equality with required absence and retained the cadence and loss assertions. The revenue contract now checks exact rounded MRR. Its tamper test remains. The punctuation comparisons changed the harmless controls to middle dots while keeping the marker inputs and the same assertions. No test was removed, disabled or relaxed. The 18 saved figure objects match after removing only the nested product and rounding the textual annual rate. The other changed fixtures update discovery, retention and paid responses.
