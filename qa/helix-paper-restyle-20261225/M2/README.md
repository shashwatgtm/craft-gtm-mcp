# M2 palette recheck

The recheck at `241c85f6` lists M2 as the only open finding. The starting head was `4739b5a6`. No change was made to the official artwork, live mark, widget headers, font notices, widget contrast, scripts or tool logic.

[Home at 375 px](home-375.png) · [Home at 1440 px](home-1440.png)

## Colour roles

| Element | Colour |
| --- | --- |
| Hero gradient | Pink `#F2C6BF`, blush `#F8E1DA`, warm neutral `#F3F0EB` and light blue `#D8E8EE`, in the original order and positions |
| Hero dots | Oxblood `#641220` at 42% opacity and ink `#1D1416` at 22% opacity |
| Chips, visualisation labels and other former rose accents | Sand `#F3EADF` |
| Other core roles | Paper `#FBF7F1`, cream `#FFFDF9`, muted text `#5A4B4E`, hover `#4D0D18`, rules `#EADFD6` and `#E3D3CA` |
| Official h, focus outlines and rings, error borders and chart bars, funnels, fills, strokes and labels | `#C1121F` |

Ink shadows retain 6% opacity. The test limits that translucent ink to shadow declarations. The hero stops remain confined to hero selectors. Fraunces and Instrument Sans remain the page and widget fonts outside the official mark.

## Verification

The [brand test](../../../tests/helix-paper.test.mjs) first reproduced M2 in all three affected stylesheets. Chromium checks the computed gradient, both dot layers and all four home label backgrounds at each width. The separate segment stylesheet also passed a standalone check of both dot offsets and spacing. The 17 HTML files changed only in the version references for the two shared stylesheets.

All 50 DOM comparisons against `e3ef6294` reproduced the F1 [page](../F1/pages.json) and [widget](../F1/widgets.json) records. The comparison retains the approved F1 header additions and checks the historical Wave notice exactly.

The [protocol results](../F1/mcp-parity.json) reproduced byte for byte against `c446e5ee`. Across Current, Slice and Wave all 5,924 paired answers and complete results matched, including 96 additional invalid probes. Tool lists, resource lists and metadata matched. The 63 resource reads preserved addresses and metadata. The only widget markup differences from `c446e5ee` are the documented [F1 fixes](../F1/README.md).

The full suite ran 12,140 tests. There were 12,051 passes, 21 failures, 67 skips and one existing TODO. The focused suite passed all 37 checks. Both npm audits found zero vulnerabilities. The same 21 missing input checks as the base failed. These were the private field suite, Scale Paid Check cases rt01 through rt18 and external data cases 13 and 14. No test was skipped or relaxed for this change.

| Tool | Compared | Answers changed |
| --- | ---: | ---: |
| `competitive_intel` | 412 | 0 |
| `craft_gtm_analyzer` | 348 | 0 |
| `crisis_planner` | 410 | 0 |
| `customer_interview_kit` | 429 | 0 |
| `event_portfolio_plan` | 446 | 0 |
| `gtm_motion_diagnostic` | 240 | 0 |
| `launch_commander` | 447 | 0 |
| `partner_architect` | 432 | 0 |
| `pmf_scorecard` | 682 | 0 |
| `retention_playbook` | 411 | 0 |
| `scale_paid_check` | 820 | 0 |
| `segment_and_seat_cut_check` | 847 | 0 |
