# Request 18

12 December 2026

The offline suite now tests the deployed JavaScript. All 18 paid scenarios check their input bytes against the original files at `3b949c3`. Five public samples exercise row counts. The private release command still runs and refuses incomplete inputs. If private files are supplied, their checks must pass.

I verified the 35% to 45% survey band, gross retention, annual churn and the rule for conflicting figures. I checked 72 region cases and 24 other tool cases against the live pricing, scoring and results rules before updating 25 and 9 digests respectively. The segment checks compare all 9 earlier answers and all 10 tool definitions. The region tests now run from this repository and check the function against the reader.

## Verification

The starting commit was `850e9ad`. Node 24.19.0 ran the full suite. All 8345 passing checks on main still pass. No checks were newly skipped.

| Check | Main | This branch |
| --- | ---: | ---: |
| Passed | 8345 | 8898 |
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

The private release command remains separate from offline acceptance. A refusal without the private files confirms the gate works. It does not certify a release.

The 67 existing skips and 1 existing TODO remain. Private release files were unavailable. No release ran.
