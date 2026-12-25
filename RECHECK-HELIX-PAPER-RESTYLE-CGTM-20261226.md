# Helix Paper F1 recheck for CRAFT GTM

**NOT READY**. The public pages still use colors outside the nine specified for this recheck. There are **0 open blockers, 1 open major and 0 open minors**. The original review had three blockers, one major and no minors. All three blockers are closed. The major meets the requested contrast remedy, with the numerical difference from the release documented below.

I read `REVIEW-HELIX-PAPER-RESTYLE-CGTM-20261225.md` with `git show` at `4af59f03`. Before testing, `git ls-remote` returned `4739b5a6` for `codex/helix-paper-restyle-20261225` and no match for the requested report branch. I compared F1 with `c446e5ee` for regressions and used `e3ef6294` for the original DOM and notice checks.

## Findings at 375 and 1440 px

| ID | Grade | Status | Evidence at both widths |
| --- | --- | --- | --- |
| B1 | Brand blocker | Closed | All 17 page headers and 17 footers use the official span, white Georgia stack and red box. Both widget templates use the same mark. All 84 rendered instances matched. |
| B2 | Brand blocker | Closed | Three Results and five Wave views each show the mark, two plain links and one contact action. All 16 headers have the expected destinations, open a new tab and set both `noopener` and `noreferrer`. |
| B3 | Blocker | Closed | All ten Wave renders preserve the hidden release notice, including whitespace. The 8,754 character DOM text hashes to `da180163` on both release and F1, compared with `b469c5a1` on the reviewed build. Both embedded stylesheets include the current font licences. |
| M1 | Major | Left with reason | Ink on sand raises Wave footer contrast from 6.92 to 15.16. Table headings also measure 15.16. Both exceed the normal text AAA minimum of 7. The requested pair fixes the ratio below the release values of 17.79 and 18.85 respectively. |
| M2 | Major | Open, new check | The home hero, dots and rose labels render outside the required core palette at both widths. The shared CSS and brand test still allow them across the site. |

I count the AAA repair as complete. The F1 notes leave the exact numerical difference for owner review. I found no record of acceptance in the reviewed material. Recovering the former numbers would require a different color pair.

## Palette and typography

**M2 affects the shared design.** On the home page, computed backgrounds show the gradient `#F2C6BF`, `#F8E1DA`, `#F3F0EB` and `#D8E8EE`, plus dots in `rgba(176,52,44,.42)` and `rgba(60,38,34,.22)`. The visualization label and chips use `#F6E1DD`. See `public/assets/helix.css` lines 6 and 157 to 163, `public/assets/helix-look.css` lines 26 and 823 and `public/assets/segment-check-page.css` line 19. The soft shadow uses core ink at 6 percent opacity. The earlier palette document and `tests/helix-paper.test.mjs` allow these extra colors. The explicit core list in this recheck excludes the gradient, dots and rose. Replace them with core colors and narrow the test allowlist, or obtain an explicit exception before signoff.

Signal red passes the role check. Outside the official artwork, `#C1121F` supplies focus outlines and inset rings, the form error border, and chart bars, funnels, labels, fills and strokes. I traced `--signal` and `--bar-2` through the page styles, assistant, templates and generated views. Required field marks and decorative highlights use oxblood. No extra red role surfaced.

The four page font files supply Fraunces and Instrument Sans in upright and italic. Both generated documents embed local upright fonts. The historical notice is inert. No replacement h in Fraunces or cream appeared in the live page or widget markup.

## Mark and icons

Both public and widget styles match the official width and type rules in `gtmhelix-main` at `b53242a2`. The markup is `<span class="hx9-mark" aria-hidden="true">h</span>`. The centered grid uses 3 px bottom padding, the 9 px radius from `helix-look.css`, `#FFFFFF` on `#C1121F` and `italic 700 30px/1 Georgia, "DejaVu Serif", serif` in a 40 px square. At 900 px and below the source specifies a 34 px square and 26 px type. The home page also passed at 900 and 901 px in light and dark preferences.

| Git blob under `public/` | Official source | SHA256 prefix | Comparison |
| --- | --- | --- | --- |
| `favicon.svg` | `gtmhelix-tools-hub` master at `0aaaf573` | `43403cc6` | Byte equal including line endings |
| `favicon.ico` | `gtmhelix-main` at `b53242a2` | `51ca84ab` | Byte equal |
| `apple-touch-icon.png` | `gtmhelix-main` at `b53242a2` | `d1caed5a` | Byte equal |

The required SVG itself uses `#FAF8F6` for its Georgia glyph. I treated the explicit byte equality requirement as controlling for that file. The live spans use white.

## Browser and screenshot evidence

I used the repository browser driver with extra measurements in a scratch copy. Chromium 154 rendered local files with the shipped page policy, external requests blocked and real fixture responses in the widgets. Viewports were 375 by 844 and 1440 by 960. I compared content before and after dismissing consent and captured full pages after fonts and images loaded.

All 34 page cases and 16 widget cases reproduced the F1 JSON records under `qa/helix-paper-restyle-20261225/F1/`. After allowing only the B2 header additions against the release, no differences remained across 14,210 application text nodes, 11,624 visible text nodes, 2,670 links and forms, 1,208 headings, 1,028 landmark and section entries and 10 hidden notices. No page overflowed its viewport. No visible text used CSS uppercase. The 17 public HTML files differ from `c446e5ee` only in stylesheet cache references.

The four F1 PNGs for home and the Wave event portfolio at both widths exist in Git and match fresh captures byte for byte. The wide widget header keeps navigation and contact on the identity row. The narrow header places both below the identity. Neither clips the mark or the action.

The 50 older images in the sibling `pages/` and `widgets/` directories match fresh `c446e5ee` renders byte for byte. None matches F1. The QA index identifies these as historical, so I used only the four F1 images as current screenshot evidence. The remaining 46 views have matching F1 DOM records and fresh local captures. During the baseline rerun, the page policy blocked an optional analytics image. I resumed with the warning handling already used by the F1 driver, keeping external requests blocked.

## Build and tests

I installed both revisions with `npm ci` from identical manifests and lockfiles. Both passed `npm run check:current-dist` with 252 tracked files equal to a fresh build. Both `npm audit` and `npm audit --omit=dev` reported zero vulnerabilities on each revision.

| Full suite | Total | Passed | Failed | Skipped | TODO |
| --- | ---: | ---: | ---: | ---: | ---: |
| `c446e5ee` | 12,134 | 12,045 | 21 | 67 | 1 |
| `4739b5a6` | 12,139 | 12,050 | 21 | 67 | 1 |

I ran `npm test -- --test-concurrency=3 --test-reporter=tap` on each revision. Comparing names, outcomes and multiplicities including nested tests found five additional passes and no lost passes, new failures or additional skips. The brand, Wave address and resource composition files separately passed 36 of 36 cases.

All 21 failures predate F1. The field runner lacks the private inputs for runs 20 through 22. The 18 red team comparisons in `tests/scale-paid-check-redteam.test.mjs` lack the external originals. Cases 13 and 14 in `tests/scale-paid-check.test.mjs` lack the external data for row counts and churn analysis. The existing TODO is separate. These missing inputs limit what the suite can verify.

## Protocol comparison with `c446e5ee`

I built each profile separately on both revisions. A scratch copy of the QA driver launched the actual builds over stdio and repeated the regional, sector, field and hardening cases across all profiles. It included round five fixtures, fresh field variations and wrong types, counting each serialized request once per profile.

| Profile | Tools exercised | Tool listing bytes per side | Listed resources | Paired calls | Paired reads | Answer differences |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Current | 10 | 47,052 | 1 | 4,236 | 21 | 0 |
| Slice | 10 | 47,052 | 1 | 4,236 | 21 | 0 |
| Wave | 12 | 57,150 | 6 | 4,942 | 21 | 0 |

All 13,414 paired responses matched in UTF8 text and complete serialized results, including errors. The 160 fresh variations produced 140 accepted and 20 rejected requests on each side. All 160 additional wrong type probes were rejected identically. The `tools/list`, `resources/list` and `resources/templates/list` payloads matched byte for byte, including metadata.

Each profile read six fixed addresses and 15 aliases. All 63 pairs preserved addresses and metadata. Each alias resolved to the same HTML as its fixed address. The only document differences were the stylesheet and its policy pin, the header and the restored Wave notice. Both embedded scripts matched. No tool or resource handler changed.

The report branch starts at `4739b5a6`. Its only addition is this report. I made no product changes, deployment, merge, tag or pull request.
