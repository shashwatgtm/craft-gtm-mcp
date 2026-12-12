# CRAFT GTM release review

12 December 2026  ·  Main `81648389`  ·  Release code `60d83ce3`

**NOT READY**

All 8,831 tests that passed on main passed again. There were 0 new failures. The private release check still cannot run its 63 cases because the 7 required files from runs 20, 21 and 22 are unavailable. The check returned exit code 1 on both revisions.

All 10 tools answered on both servers. 9 answers matched and 1 changed as intended. No definition changed. All 7 requested site routes were present on both sides.

## Scope

Branch `codex/release-wave2-craft-gtm-mcp-20261212`

11 of 11 items included. 0 held. The dependency change is in item 21. No separate dependency branch was present. Items 17, 20 and 23 share input checks and were ported together.

I ported the compiled changes from the older branches into the restored TypeScript on main. Shared changes appear once. No old branch was merged.

The [summary](https://github.com/shashwatgtm/craft-gtm-mcp/blob/9e92d20ac96cf9ffb3d67272a6ae16eaf3409f2d/FIX2-REPORT.md) lists the original work. Each item below links to its individual FIX2 report.

| Item | Included work |
| --- | --- |
| [3](https://github.com/shashwatgtm/craft-gtm-mcp/blob/905ea5c0b1d86906431e02822698f8fc85180c8d/FIX2-REPORT.md) | Check the CPU budget and stalled workers. |
| [15](https://github.com/shashwatgtm/craft-gtm-mcp/blob/d0e6e7320f931b500d97db2d9a55e550fb3de553/FIX2-REPORT.md) | Correct 2 image links and verify the current inventory. |
| [16](https://github.com/shashwatgtm/craft-gtm-mcp/blob/272a4142debcee6f7399e6cab5ae435451ed01e6/FIX2-REPORT.md) | Verify seller templates and retention priorities. |
| [17](https://github.com/shashwatgtm/craft-gtm-mcp/blob/0d5d238c69d6d434404216c0a9249d47c91dcdd7/FIX2-REPORT.md) | Ask for missing evidence and withhold unsupported decisions. |
| [18](https://github.com/shashwatgtm/craft-gtm-mcp/blob/a29c38a2c9d500ca6a21d5310113970d01819cdd/FIX2-REPORT.md) | Restore offline coverage and preserve the private check. |
| [20](https://github.com/shashwatgtm/craft-gtm-mcp/blob/3ed3717b4452193e10f02f2216de383430a950a9/FIX2-REPORT.md) | Require verified costs, margins and paid channels for spending decisions. |
| [21](https://github.com/shashwatgtm/craft-gtm-mcp/blob/6f9647c2491535541f2527ffeb8090b270bdc911/FIX2-REPORT.md) | List the hosted endpoint and update the HTTP framework from 4.13.23 to 4.13.24. |
| [22](https://github.com/shashwatgtm/craft-gtm-mcp/blob/d0d626c7525365bcb1dddef429798461e10a1a72/FIX2-REPORT.md) | Update 2 discovery links and check sitemap destinations. |
| [23](https://github.com/shashwatgtm/craft-gtm-mcp/blob/d3c034b85a7fe4584ffc5bbddd5a3f506ec599e1/FIX2-REPORT.md) | Check conflicting metrics and score gross and net retention separately. |
| [24](https://github.com/shashwatgtm/craft-gtm-mcp/blob/0f22d813efeac0a4cdd9e15d0326ac681edc0ae9/FIX2-REPORT.md) | Verify both results views and the copy control. |
| [25](https://github.com/shashwatgtm/craft-gtm-mcp/blob/a2c20b964a1874e3e9d339506f00fda39536f596/FIX2-REPORT.md) | Recognise 7 additional countries and remove the draft label. |

## Build and deployment files

Both revisions passed `npm ci` and `npm run build` on Node 24.19.0. The settings in `netlify.toml` select the `current` profile, `meta` payload and widget domain `off`. The release build identifier is `8dfdcb3d9ce5`.

| Directory | Tracked files | Git tree |
| --- | --- | --- |
| `dist` | 248 | `f40a05842e75382a055f4b0e6e58c347f2030f16` |
| `public` | 87 | `8ba02e8559b1400cc9ccf8950cf25d9e6329b69b` |
| `netlify/functions` | 4 | `c972585e8787b72433acafec45996fb242213503` |

A clean build with an empty output directory reproduced all 248 compiled files byte for byte. All tracked text uses LF. The publish directory is `public`. The function entries are `api.mjs`, `mcp.mjs`, `scale-paid-site.mjs`, `usage-prune.mjs`.

All 4 local function archives passed integrity checks. The packaging tool `@netlify/zip-it-and-ship-it` 16.8.0 automatically uses Node File Trace for version 2 functions even with `esbuild` configured. I ran the packaged MCP handler locally. Its complete results matched the branch handler. The compiled standard input server returned the same tool text. Nothing was deployed.

## Test comparison

Main ran `npm test` with automatic discovery. The release ran `npm test` for all 139 test files and ran `node scripts/test-in-field.mjs` separately. The totals below count the private check once on each side.

| Measure | Main | Release |
| --- | --- | --- |
| All cases including the private check | 8,964 | 9,148 |
| Cases run by `npm test` | 8,964 | 9,147 |
| Failures in `npm test` | 65 | 0 |
| Passed | 8,831 | 9,079 |
| Failed offline | 64 | 0 |
| Failed private check | 1 | 1 |
| Skipped | 67 | 67 |
| Pending | 1 | 1 |
| Cancelled | 0 | 0 |

Offline failures fell from 64 to 0. All 184 added tests passed. I compared test names and duplicate occurrences, including 28 verified title changes. No previous pass was lost. Skips and pending cases were unchanged.

The full suite kept all 60 earlier output controls. For 9 paid cases the 4 retained customers out of 5 and 8 months of payback still stand. Item 17 withholds a decision without limits. The 3 updated scorecard controls check the arithmetic or missing evidence required by item 23. The CPU test worker completed in 10,419 ms within the 15,000 ms limit.

### Every failure on main

The numbers identify cases in run order. A range pairs each case with the corresponding case in the other column. The private script remains a separate failure.

| Main | Release | Check | Release result |
| --- | --- | --- | --- |
| 1 | Separate check | Private evaluation files | Blocked |
| 81 to 83 | 157 to 159 | Scorecard decisions and number parsing | Pass |
| 420 to 428 | 556 to 564 | Scorecard replies without a region | Pass |
| 438, 439, 442 to 446 | 574, 575, 578 to 582 | Interview replies without a region | Pass |
| 465 to 473 | 601 to 609 | Crisis replies without a region | Pass |
| 1024 | 1172 | Word numbers and actual values after negated bounds | Pass |
| 1026 to 1029 | 1174 to 1177 | Survey sizes of 0, 1, 12 and 29 | Pass |
| 1030 to 1032 | 1178 to 1180 | Survey responses at 39%, 40% and 41% | Pass |
| 1034 | 1182 | Survey sample size versus customer count | Pass |
| 6302 | 6450 | Interview with no pricing model | Pass |
| 6633 | 6782 | Acronyms in the tool inventory | Pass |
| 7005 | 7154 | Crisis planning without an assumed pricing model | Pass |
| 7286 | 7435 | Escaping and CPU budget | Pass |
| 7378 | 7528 | Complete responses for 24 controls | Pass |
| 7394 to 7411 | 7544 to 7561 | Paid acquisition cases 01 through 18 | Pass |
| 7429, 7430 | 7579, 7580 | Sample row counts and 3 churn reasons | Pass |
| 7479, 7498 | 7638, 7657 | Segment answers and tool inventory | Pass |

## Live and local MCP

I compared `https://craft-gtm.gtmhelix.com/mcp` and the local HTTP server with `Accept: application/json, text/event-stream`. Both sides negotiated `2025-11-25` and returned version 2.2.25. The rebuilt main also matched live on initialization, listing and every call.

**Tool changes.** Both lists contain 10 entries in the same order. There are 0 additions, 0 removals, 0 renames, 0 description changes, 0 schema changes and 0 metadata changes. There are no changed definitions to attribute to a FIX2 report.

The SHA256 values cover the exact response body with request ID 1 for `initialize` and 2 for `tools/list`. The result hashes cover just the compact JSON result in received order, encoded as UTF8.

| SHA256 | Live | Build |
| --- | --- | --- |
| `initialize` raw | `a60ffe557c551015d77f34836acab0dcd41f24bdd5d1d0e9381b33d6a95709b2` | `a60ffe557c551015d77f34836acab0dcd41f24bdd5d1d0e9381b33d6a95709b2` |
| `initialize` result | `9b643fb8ebe1ab629135d51fae011ede606b931099b5e10351c2add51985ce63` | `9b643fb8ebe1ab629135d51fae011ede606b931099b5e10351c2add51985ce63` |
| `tools/list` raw | `fd9b91f8e831750f2ce3c47e9a709b65ddeccf0498f3550094698ef61e7ace3f` | `fd9b91f8e831750f2ce3c47e9a709b65ddeccf0498f3550094698ef61e7ace3f` |
| `tools/list` result | `660f64792c45e96c076a1551b1ae93e25687277b5b0021587e18e4b550b168ee` | `660f64792c45e96c076a1551b1ae93e25687277b5b0021587e18e4b550b168ee` |

### One real call per tool

Each pair used the identical request body. I joined the returned text blocks with LF, masked timestamps and compared the complete text. No timestamp required masking. Counts below are UTF8 bytes. Every changed result also matched the complete response from the individual FIX2 implementation named below.

The requests used the complete synthetic arguments in `tests/fixtures/missing-input-cases.json` from item 17. No fields were removed.

| Tool | Live | Build | Text comparison |
| --- | --- | --- | --- |
| `pmf_scorecard` | 7024 | 7247 | Intended by 23. Withholds the score. |
| `launch_commander` | 9314 | 9314 | Identical |
| `customer_interview_kit` | 9953 | 9953 | Identical |
| `retention_playbook` | 9383 | 9383 | Identical |
| `partner_architect` | 8277 | 8277 | Identical |
| `crisis_planner` | 5462 | 5462 | Identical |
| `competitive_intel` | 5033 | 5033 | Identical |
| `craft_gtm_analyzer` | 6521 | 6521 | Identical |
| `scale_paid_check` | 21704 | 21704 | Identical |
| `segment_and_seat_cut_check` | 19338 | 19338 | Identical |

Monthly churn of 0.5% implies yearly retention of 100 × 0.995¹², or 94.2%. The supplied 93% differs by more than 1 percentage point. The score changed from 7.4 out of 10 to withheld. The new response explains the conflict, identifies the annual measure and asks for confirmation of the cohort and period. It labels the thresholds as examples and names the missing risk inputs. The full reply matched item 23.

## Site checks

All 7 routes returned HTTP 200 with the expected content on both sides. Live docs followed 1 redirect to the canonical address. The local check read the published files directly.

| Route | Live bytes | Local file bytes |
| --- | --- | --- |
| `/connect/` | 46045 | 45983 |
| `/faq/` | 31437 | 31375 |
| `/docs/` | 50512 | 49499 |
| `/privacy/` | 21727 | 21665 |
| `/terms/` | 20654 | 20592 |
| `/sitemap.xml` | 1394 | 1394 |
| `/llms.txt` | 10763 | 10763 |

The existing edge function adds the launcher to connect, FAQ, privacy and terms. Applying it locally reproduced all 4 live responses. The sitemap and `llms.txt` matched directly. Production redirects docs to the canonical site.

## Risks

The private check requires `HELIX_WORK` to point to all 7 evaluation files. It verified 0 of 63 private cases. The public suite cannot establish those results.

Item 20 also requires the matching version 7 form, upload reader, spreadsheet library and Hub item 9. The connector includes the form patch and calculation route. Those other components were outside this release. An older form omits the confirmations needed for spending advice.

## Seen, not touched

The remote reported 1 moderate dependency alert on main. The existing pending case concerns a billing paraphrase.

No change was made to main or any live site. No pull request, merge or deployment was made during this run.
