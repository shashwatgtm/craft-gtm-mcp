# Request 23

12 December 2026

This branch includes the missing input rule from request 17. All 10 missing field calls now request specific evidence. Nine complete replies stayed identical. The complete PMF example had monthly churn of 0.5% and annual retention of 93%. Compounding gives about 94.2% retained. The gap exceeds the 1 point tolerance, so the previous 7.4 out of 10 became a withheld score with a conflict explanation.

With 81% gross and 96% net retention, the earlier 5 out of 10 now leads with a direction to fix retention. The risk line reports 26 months of payback against an 18 month warning, growth of 19% and a 70% paid share against a 50% warning. The result labels the default thresholds. It distinguishes a measured reason to wait from missing evidence.

I checked the arithmetic and decision rules before updating 13 PMF response digests. The 3 currency and 9 healthy controls have updated names and verify the revised rules. The 378 feedback cases check all 4 scored dimensions and the withheld total. The amount checks now verify that 2 lakh divided by 40000 and 1 crore divided by 2000000 each give 5 in the same currency. Different currencies remain incomparable.

## Verification

The offline checks from request 18 run here so this branch can be tested on its own. The starting commit was `850e9ad`. Node 24.19.0 ran the full suite. All 8345 passing checks on main still pass. No checks were newly skipped.

| Check | Main | This branch |
| --- | ---: | ---: |
| Passed | 8345 | 8973 |
| Failed | 69 | 0 |
| Skipped | 67 | 67 |
| TODO | 1 | 1 |
| Cancelled | 0 | 0 |
| JavaScript files checked | 64 | 66 |
| Tools listed | 10 | 10 |
| Tool calls | 51 | 51 |

The live tree has no TypeScript source. I checked the syntax of every runtime and function file and ran the local HTTP function directly. Both `initialize` calls returned version 2.2.25. The entire `tools/list` response matched, including schemas and result links. Both runs listed and read 1 results resource and returned 0 templates.

I sent the same 51 requests to each function. 32 full responses matched byte for byte and 19 changed. The table shows answer text in UTF8 bytes. The last column compares the whole response, including metadata.

| Tool | Input | Main | This branch | Result |
| --- | --- | ---: | ---: | --- |
| `pmf_scorecard` | Complete | 7024 | 7247 | Changed |
| `launch_commander` | Complete | 9314 | 9314 | Same |
| `customer_interview_kit` | Complete | 9953 | 9953 | Same |
| `retention_playbook` | Complete | 9383 | 9383 | Same |
| `partner_architect` | Complete | 8277 | 8277 | Same |
| `crisis_planner` | Complete | 5462 | 5462 | Same |
| `competitive_intel` | Complete | 5033 | 5033 | Same |
| `craft_gtm_analyzer` | Complete | 6521 | 6521 | Same |
| `scale_paid_check` | Complete | 21704 | 21704 | Same |
| `segment_and_seat_cut_check` | Complete | 19338 | 19338 | Same |
| `pmf_scorecard` | One field omitted | 94 | 52 | Changed |
| `launch_commander` | One field omitted | 93 | 44 | Changed |
| `customer_interview_kit` | One field omitted | 102 | 50 | Changed |
| `retention_playbook` | One field omitted | 102 | 58 | Changed |
| `partner_architect` | One field omitted | 96 | 48 | Changed |
| `crisis_planner` | One field omitted | 96 | 54 | Changed |
| `competitive_intel` | One field omitted | 94 | 44 | Changed |
| `craft_gtm_analyzer` | One field omitted | 100 | 54 | Changed |
| `scale_paid_check` | One field omitted | 87 | 74 | Changed |
| `segment_and_seat_cut_check` | One field omitted | 100 | 38 | Changed |

## Seen, not touched

The sample was updated only on the scorecard page in this repository. The canonical site and registry were not changed.

The 67 existing skips and 1 existing TODO remain. Private release files were unavailable. No release ran.
