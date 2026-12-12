# Request 17

12 December 2026

All 10 tools now identify each missing required field and say what to supply. The 10 calls with one required field omitted went from 0 to 10 explicit MISSING replies. All 10 complete calls returned exactly the same bytes. A missing annual contract value requests the amount and currency together.

With the keep and payback limits omitted, 4 of 5 customers remained and payback stayed at 8 months. The recommendation changed from a capped test to no verdict. A count of 15 with gross retention of 89% and net retention of 96% still produced an early verdict and kept those three facts separate. The 35% to 45% survey band and conflicting churn checks still apply. I checked the missing prompts before revising the affected PMF and paid response digests.

## Verification

The offline checks from request 18 run here so this branch can be tested on its own. The starting commit was `850e9ad`. Node 24.19.0 ran the full suite. All 8345 passing checks on main still pass. No checks were newly skipped.

| Check | Main | This branch |
| --- | ---: | ---: |
| Passed | 8345 | 8943 |
| Failed | 69 | 0 |
| Skipped | 67 | 67 |
| TODO | 1 | 1 |
| Cancelled | 0 | 0 |
| JavaScript files checked | 64 | 65 |
| Tools listed | 10 | 10 |
| Tool calls | 51 | 51 |

The live tree has no TypeScript source. I checked the syntax of every runtime and function file and ran the local HTTP function directly. Both `initialize` calls returned version 2.2.25. The entire `tools/list` response matched, including schemas and result links. Both runs listed and read 1 results resource and returned 0 templates.

I sent the same 51 requests to each function. 33 full responses matched byte for byte and 18 changed. The table shows answer text in UTF8 bytes. The last column compares the whole response, including metadata.

| Tool | Input | Main | This branch | Result |
| --- | --- | ---: | ---: | --- |
| `pmf_scorecard` | Complete | 7024 | 7024 | Same |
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

The separate Site decision and form changes belong to request 20. This branch does not change the form.

The 67 existing skips and 1 existing TODO remain. Private release files were unavailable. No release ran.
