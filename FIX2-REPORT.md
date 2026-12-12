# Request 25

12 December 2026

The reader recognised 0 of 7 additional markets before and 7 of 7 after. Tunisia, Algeria, Thailand, Vietnam, Ireland, Denmark and Iceland now use their own country codes. Each answer says when local evidence is unavailable. North America alone prompts for a country before any United States advice. The California note identifies the March 2023 text and asks for a current check.

For 8 tools naming India, I removed only the 24 byte draft notice from the original answer and its results metadata, then compared the full response. All 8 matched that rule. The 8 answers without a market and the 8 denying that market were unchanged. I checked all 24 before changing the digests. The older fixture also needed 9 corrections from the offline work, with 3 overlapping the India cases.

## Verification

The offline checks from request 18 run here so this branch can be tested on its own. The starting commit was `850e9ad`. Node 24.19.0 ran the full suite. All 8345 passing checks on main still pass. No checks were newly skipped.

| Check | Main | This branch |
| --- | ---: | ---: |
| Passed | 8345 | 8910 |
| Failed | 69 | 0 |
| Skipped | 67 | 67 |
| TODO | 1 | 1 |
| Cancelled | 0 | 0 |
| JavaScript files checked | 64 | 64 |
| Tools listed | 10 | 10 |
| Tool calls | 51 | 51 |

The live tree has no TypeScript source. I checked the syntax of every runtime and function file and ran the local HTTP function directly. Both `initialize` calls returned version 2.2.25. The entire `tools/list` response matched, including schemas and result links. Both runs listed and read 1 results resource and returned 0 templates.

I sent the same 51 requests to each function. 43 full responses matched byte for byte and 8 changed. The table shows answer text in UTF8 bytes. The last column compares the whole response, including metadata.

| Tool | Input | Main | This branch | Result |
| --- | --- | ---: | ---: | --- |
| `pmf_scorecard` | India named | 9145 | 9121 | Changed |
| `launch_commander` | India named | 10855 | 10831 | Changed |
| `customer_interview_kit` | India named | 10987 | 10963 | Changed |
| `retention_playbook` | India named | 12173 | 12149 | Changed |
| `partner_architect` | India named | 10874 | 10850 | Changed |
| `crisis_planner` | India named | 9324 | 9300 | Changed |
| `competitive_intel` | India named | 9225 | 9201 | Changed |
| `craft_gtm_analyzer` | India named | 9443 | 9419 | Changed |
| `scale_paid_check` | Complete | 21704 | 21704 | Same |
| `segment_and_seat_cut_check` | Complete | 19338 | 19338 | Same |

## Seen, not touched

No local rule was inferred from another country. Current California requirements still need review before use.

The 67 existing skips and 1 existing TODO remain. Private release files were unavailable. No release ran.
