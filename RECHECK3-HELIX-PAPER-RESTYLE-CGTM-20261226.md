# Helix Paper recheck 3 for CRAFT GTM

**READY** with **0 open blockers, 0 open majors and 0 open minors**. All four PMF corrections survived. The full suite preserved every baseline pass and added 77. The same 21 missing input failures remain.

## Revision checks

Before review, `git ls-remote` returned the full requested revision for `codex/helix-paper-restyle-20261225` and no match for the new report branch. The fetched head was `75f4b81a`. Git confirmed that the live fix `bf9e5fb5` is its ancestor. All 12 commits after that fix end with `[skip netlify] [skip ci]`. The preceding 15 commits since `e3ef6294` also end with both markers.

I used `bf9e5fb5` for protocol, rendered content and PMF comparisons, `e3ef6294` for the full test baseline and the second recheck at `277d901e` for the design findings.

## Finding status at 375 and 1440 px

| ID | Grade | Status | Evidence at both widths |
| --- | --- | --- | --- |
| B1 | Brand blocker | Closed | All 84 rendered page and widget marks match the official span, dimensions, font, fill and radius. |
| B2 | Brand blocker | Closed | All 16 widget headers show the mark, two navigation links and one contact action with the expected destinations and new tab protections. |
| B3 | Blocker | Closed | The hidden licence text matches the live fix including whitespace in all ten Wave renders. Both embedded stylesheets include the current licences. |
| M1 | Major | Closed with prior rationale | Wave footer and table headings retain ink on sand at 15.16 to 1. The specified pair clears AAA and explains the difference from the older release. |
| M2 | Major | Closed | All four home labels use sand. Both dot layers use permitted colors. All four gradient stops match the corrected palette. |

M2 was the only open item entering the second recheck. I also repeated the earlier checks because the build profile was regenerated during the rebase.

Chromium 154 rendered 17 public pages and eight populated widgets at 375 by 844 and 1440 by 960. Against the live fix, all 50 cases matched after allowing the approved B2 header additions. The comparison included text, hidden notices, links, forms, headings and section order. No horizontal page overflow appeared. The shipped policy blocked an optional analytics image during local testing.

Compared with the previous restyle, only the PMF page and PMF widget changed their text records. I expanded the full result on the PMF page to check the corrected cells directly. All eight widget HTML documents match the previous restyle. The data supplied to each matches the live fix. Only the PMF widget received changed data compared with the previous restyle. Both home captures and both Wave event captures match the committed evidence byte for byte.

## Tool and resource parity

I launched both committed servers over stdio in separate working trees and compared raw JSON responses with identical request IDs. The independent sample used 40 distinct successful requests for each of the ten current tools. **All 400 complete responses matched byte for byte.** No markup exception or text normalization was needed.

Both `scale_paid_check` and `segment_and_seat_cut_check` still expose an optional string named `currency`. For each tool, 35 requests supplied a code or symbol and five omitted it. The responses preserved the supplied unit or indicated its absence. The sample varied the amounts as well as the units.

| Profile | Tools | Tool listing bytes | Tool SHA256 | Resources | Resource listing bytes | Resource SHA256 |
| --- | ---: | ---: | --- | ---: | ---: | --- |
| Current | 10 | 45,369 | `4a68d95c` | 1 | 531 | `fa5c03eb` |
| Slice | 10 | 45,369 | `4a68d95c` | 1 | 531 | `fa5c03eb` |
| Wave | 12 | 55,467 | `df6f2e2d` | 6 | 1,440 | `edf500ed` |

The table gives result payload sizes and hash prefixes shared by both revisions. `tools/list`, `resources/list` and `resources/templates/list` matched exactly. I used the repository profile selector for Slice and Wave. All advertised resources retained their addresses and metadata. The revised HTML contains the restored mark. In `src` and `dist`, the only differences from the live fix are the generated build profile and two widget documents with their generated outputs.

I also ran the repository parity driver against the live fix. It compared 4,158 Current, 553 Slice and 1,239 Wave requests. All 5,950 text and complete result pairs matched, including errors. All 63 resource reads retained their metadata and aliases. The rebase thread reported 6,139 cases. I verified the cases above independently and did not assume the two inventories were identical. The 400 request sample is reported separately.

## PMF corrections

I identified the four changed table lines by comparing the release with the live fix in `public/tools/pmf-scorecard/index.html`. All four are byte equal to the live fix. At 375 and 1440 px I also compared the rendered cell text and visibility for all six rows, including the two component amounts.

| Row | Preserved evidence at both widths |
| --- | --- |
| NPS | 44 scores 5/10. Thresholds are 70, 50 and 30. A known sample below 30 responses is unscored. |
| LTV to CAC | 8.0x scores 9/10. Thresholds are 5x, 3x and 2x. The separate LTV and CAC amounts are explicitly unscored. |
| Retention | 95% scores 9/10. Thresholds are 95%, 90% and 85%. |
| Activation | An absent value remains unscored. Thresholds are 80%, 60% and 40%. |

Each row retains the full 9, 7, 5 and 3 point bands. This PMF page is the only file under `public/` that changed from the previous restyle head `5d8f36a9`.

## Brand and palette

I compared the page and widget rules with `gtmhelix-main` at `b53242a2`. The markup is `<span class="hx9-mark" aria-hidden="true">h</span>`. The mark uses white on `#C1121F`, italic 700 Georgia with DejaVu Serif and serif fallbacks, line height 1, a centered grid, 3 px bottom padding and 9 px corners. The box and type measure 34 and 26 px on small screens, and 40 and 30 px above 900 px.

| Icon | Official source | SHA256 prefix | Git blob comparison |
| --- | --- | --- | --- |
| `favicon.svg` | `gtmhelix-tools-hub` master at `0aaaf573` | `43403cc6` | Byte equal |
| `favicon.ico` | `gtmhelix-main` at `b53242a2` | `51ca84ab` | Byte equal |
| `apple-touch-icon.png` | `gtmhelix-main` at `b53242a2` | `d1caed5a` | Byte equal |

The SVG retains the official artwork and line endings. I applied the white glyph rule to the live mark. The page and widget typography uses Fraunces and Instrument Sans outside that mark.

I checked the shipped styles, script colors and generated widget documents against the 13 tokens. The public styles and widget templates are unchanged from the second recheck. The 375 and 1440 px home renders show all four labels in sand and the four approved gradient stops in order. Dots use oxblood at 42% opacity and ink at 22%. The separate segment stylesheet reproduced the same colors and opacities at both widths. Ink shadows use 6% opacity. Outside branding, signal red is confined to focus outlines and rings, error borders, and chart bars, funnels, labels, fills and strokes.

## Build and history

I installed each revision with `npm ci` and ran `npm run check:current-dist` in an isolated head checkout. All 256 committed outputs matched a fresh build, including the regenerated build profile. Both `npm audit` and `npm audit --omit=dev` returned zero vulnerabilities. The focused brand, widget, correction and review tests passed 77 of 77.

## Full suite

I ran `npm test -- --test-concurrency=3 --test-reporter=tap` separately on both revisions. I compared test names, outcomes and multiplicities, including nested cases.

| Revision | Total | Passed | Failed | Skipped | TODO |
| --- | ---: | ---: | ---: | ---: | ---: |
| Release `e3ef6294` | 12,133 | 12,044 | 21 | 67 | 1 |
| Rebased head `75f4b81a` | 12,210 | 12,121 | 21 | 67 | 1 |

There were no new failures, lost passes, new skips or cancellations. One field suite needs the private inputs for runs 20 through 22. Eighteen red team tests lack the external originals, and cases 13 and 14 in the paid check suite lack external data. Those 21 cases remain unverified. The existing TODO is separate.

The report branch starts at `75f4b81a` and adds only this report. I made no product changes, deployment, merge, tag or pull request.
