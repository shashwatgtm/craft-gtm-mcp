# Request 24

12 December 2026

The two requested views are already on the synced function. Launch Commander and Competitive Intel each kept 1 results link and 1 copy of the final answer in the shared view. The inventory still has 3 tools with a results view. The offline checks verify both projections and compare the remaining response bytes with the approved controls.

I added a check that delivers the 3 answers to one view in succession. It checks the title and full text at every step. The copy control returned the current answer 3 times. An invalid call then cleared the view and copied 0 earlier answers.

## Verification

The offline checks from request 18 run here so this branch can be tested on its own. The starting commit was `850e9ad`. Node 24.19.0 ran the full suite. All 8345 passing checks on main still pass. No checks were newly skipped.

| Check | Main | This branch |
| --- | ---: | ---: |
| Passed | 8345 | 8899 |
| Failed | 69 | 0 |
| Skipped | 67 | 67 |
| TODO | 1 | 1 |
| Cancelled | 0 | 0 |
| JavaScript files checked | 64 | 64 |
| Tools listed | 10 | 10 |
| Tool calls | 51 | 51 |

The live tree has no TypeScript source. I checked the syntax of every runtime and function file and ran the local HTTP function directly. Both `initialize` calls returned version 2.2.25. The entire `tools/list` response matched, including schemas and result links. Both runs listed and read 1 results resource and returned 0 templates.

I sent the same 51 requests to each function. 51 full responses matched byte for byte and 0 changed. The table shows answer text in UTF8 bytes. The last column compares the whole response, including metadata.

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

## Seen, not touched

The current profile is the live one. The separate Wave profile was not rebuilt from the missing source.

The 67 existing skips and 1 existing TODO remain. Private release files were unavailable. No release ran.
