# Request 20

12 December 2026

This branch includes the missing field guidance from request 17. The 10 complete tool replies stayed identical. All 10 calls with one required field omitted now give a MISSING prompt. The Site also requires paid channels, separate cost and margin confirmations, valid rows and explicit decision limits. The 2 renamed Site checks still verify the original evidence and now check the separate spending decision.

With 24 of 24 customers retained, monthly fees of 1000, cost of 4000 and a 50% margin, payback stayed at 8 months. Without verification the result changed from scale to no verdict. The targets of 8 and 4 became unavailable. With both confirmations, scale and the 8 and 4 targets remained. A workbook with 2 sheets changed from HTTP 200 to 422.

All 3 form files matched the version 7 source digests after normalising line endings. I applied the included form patch locally and tested it with the spreadsheet library at 4.4.0 and Hub request 9 at `347c72d`. All 42 Site checks, 8 upload checks and 7 browser checks passed.

## Verification

The offline checks from request 18 run here so this branch can be tested on its own. The starting commit was `850e9ad`. Node 24.19.0 ran the full suite. All 8345 passing checks on main still pass. No checks were newly skipped.

| Check | Main | This branch |
| --- | ---: | ---: |
| Passed | 8345 | 8958 |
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

The Hub bundler expects the absent source tree. For local verification I pointed a scratch copy at the shipped JavaScript. Release requires the form, spreadsheet library, adjusted bundler and handler together. Neither the Hub nor the hosted form was changed.

The 67 existing skips and 1 existing TODO remain. Private release files were unavailable. No release ran.
