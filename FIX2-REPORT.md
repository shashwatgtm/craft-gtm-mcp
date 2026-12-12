# Request 3

12 December 2026

I moved the 14 input timing checks to a worker. Each input still has at least 200000 characters and the limit stays at 250 milliseconds. The old test measured elapsed time. The worker measures CPU time and has a separate 15 second wall limit. It uses 5 paired samples instead of 3 to keep two unusual pauses from deciding the growth test. Every full run must still meet the original CPU limit. A fourfold increase in size must use less than 8 times the CPU with a 5 millisecond timing floor.

Under two additional busy workers, both the inert text check and the timing check passed. The highest full sample was 82.21 milliseconds. For input 12, the quarter size median was 12.24 milliseconds and the full size median was 21.48 milliseconds. The worker finished in 5.62 seconds.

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

The old request included archives, unrelated review files and a patch for another repository. None were carried over.

The 67 existing skips and 1 existing TODO remain. Private release files were unavailable. No release ran.
