# Helix Paper review for CRAFT GTM

**NOT READY**. Three blockers, including two brand blockers. One major and zero minors.

I compared the dispatched head `c446e5ee` with release `e3ef6294`. Both full revisions matched their named remote branches. I used separate scratch trees and made no product edits.

## Findings

| ID | Severity | Evidence and required action |
| --- | --- | --- |
| B1 | Brand blocker | `public/assets/helix.css` and `public/assets/helix-look.css` restyle the live h in all 17 headers and 17 footers. Both widths show italic Fraunces in cream on signal red. The official site source and base use a Georgia glyph in white. Restore the official mark unchanged and isolate its styling from page typography. |
| B2 | Brand blocker | `scripts/widgets/results.html` and `scripts/widgets/wave.html` render text only in the header of all eight views. Both widths lack the red h, plain navigation and single contact action. These omissions predate the restyle. Confirm a widget exception or obtain approval for the additional links before changing content. |
| B3 | Blocker | `scripts/build-widgets.mjs` replaces the hidden licence text in `scripts/widgets/wave.html`. One footer text node differs in each of five Wave views at both widths. Keep the required new attribution while restoring DOM equality, or obtain an explicit exception for this node. |
| M1 | Major | `scripts/widgets/paper.css` reduces Wave footer contrast from 17.79:1 to 6.92:1 at both widths. This passes AA but loses AAA for normal text. Use ink on sand for 15.16:1 and resolve the remaining numerical difference against the exact palette with the owner. |

The visible h uses a styled span in `public/index.html` and the other pages. Preserving the icon files alone did not preserve this mark. The Cloud network denied the live asset request, so I compared the official site checkout at `b53242a2`, including `public/index.html`, `public/assets/helix.css`, `public/assets/helix-look.css` and `public/favicon.svg`. The two favicon SVGs match after normalizing line endings. I could not verify the live response. The glyph and foreground edits are independently visible in the release diff.

## Shipped styles

I checked public CSS, HTML, inline styles, script assignments, canvas, SVG, assistant styles, both widget templates, generated TypeScript, JavaScript, declarations and maps. The named warm roles follow `qa/helix-paper-restyle-20261225/palette.md`.

| Role | Complete head inventory | Mapping check |
| --- | --- | --- |
| Page | `#FBF7F1` | Former off white maps to paper outside the icon. |
| Second band and footer | `#F3EADF` | Former clay and cool bands map to sand. |
| Cards, fields and button type | `#FFFDF9` | Pure white and near whites map to cream. |
| Ink | `#1D1416` | Black, near black and former navy strokes map to ink. |
| Muted and field borders | `#5A4B4E` | Lighter muted copies map to this value. |
| Actions and hover | `#641220`, `#4D0D18` | Link and hover variants map to the exact pair. |
| Rules | `#EADFD6`, `#E3D3CA` | Near copies map to these warm lines. |
| Hero gradient | `#F2C6BF`, `#F8E1DA`, `#F3F0EB`, `#D8E8EE` | Only the hero uses sky. |
| Hero dots | `rgba(176,52,44,.42)`, `rgba(60,38,34,.22)` | Hero decoration only. |
| Notes and status | `#F6E1DD` | Rose. |
| Focus, alerts, signals and chart series | `#C1121F` | Named signal red. Also used by the mark. |
| Shadows | `rgba(29,20,22,.06)` | Named ink tint. |
| Icon only | `#C1121F`, `#FAF8F6` | Unchanged artwork in `public/favicon.svg`. |

`transparent` and `currentColor` add no paint colours. Canvas opacity varies. The numeric escape in the Wave decoder represents punctuation. The embedded documents use the nine core values, signal red and the ink shadow. No pure black or white in page styling, forbidden cool colours below the hero or unlisted role shades surfaced.

Fraunces with generic serif sets headings and italic audience lines. Instrument Sans with generic sans-serif sets body, controls and code. The favicon alone specifies Georgia with generic serif. Four local WOFF2 files provide upright and italic faces. Each widget embeds the two upright files, verified against repository bytes. No external font request occurred. Archivo, IBM Plex Mono and VT323 files and face rules are gone, including the retired licence file. No Unbounded or visible monospace styling surfaced.

## Screenshot review

I reviewed full page Chromium captures at both widths and compared the rendered DOM against the release with the same inputs. The browser served local assets under the page policy and populated widgets with tool responses. The captures exclude the consent overlay after its text comparison. The browser blocked an optional analytics image during testing. All 50 captures matched the corresponding branch images byte for byte. No image is included in this commit.

All public captures show a cream header, one oxblood contact button, the altered mark in B1 and a sand footer. At 375 px the menu collapses. At 1440 px plain links appear across the bar. Primary actions have cream text and 8 px corners, with underlined oxblood secondary actions. Representative cream cards have thin warm rules, soft shadows and 12 to 16 px corners. The home page uses a sand summary immediately after the hero. Reference and tool pages use sand for the next band.

| Public path | 375 px | 1440 px |
| --- | --- | --- |
| `public/404.html` | Recovery links stack below the button. | Three actions share the sand band. |
| `public/index.html` | The tool rows become separate cards with filled actions. | A cream figures card sits beside the intro and tools form rows. |
| `public/connect/index.html` | The setup steps and example panels stack. | A wide intro leads to sand instructions and cream examples. |
| `public/docs/index.html` | Field tables wrap in the narrow column. | A broad table and prompt panels follow the gradient. |
| `public/faq/index.html` | The title wraps above a single action and disclosures. | The short hero opens into wide ruled questions. |
| `public/privacy/index.html` | The title, byline and prose stack. | A wide hero leads to a sand reading column. |
| `public/terms/index.html` | Numbered sections wrap below the short hero. | The legal text follows a compact gradient header. |
| `public/tools/competitive-intel/index.html` | Actions precede the explanation and example. | A comparison diagram sits beside the title. |
| `public/tools/craft-gtm-analyzer/index.html` | The primary and secondary actions stack above the form. | Five coloured blocks sit in the cream example card. |
| `public/tools/crisis-planner/index.html` | The headline wraps above the paired actions. | A warm matrix sits to the right of the intro. |
| `public/tools/customer-interview-kit/index.html` | The intro and example flow in one column. | A ring chart fills the right card. |
| `public/tools/launch-commander/index.html` | The launch actions stack above the description. | The timeline sits in a separate cream card. |
| `public/tools/partner-architect/index.html` | The long intro wraps below the actions. | A warm bar chart sits beside the intro. |
| `public/tools/pmf-scorecard/index.html` | The scorecard intro stacks above the report. | A compact example scorecard sits on the right. |
| `public/tools/retention-playbook/index.html` | The question wraps above a single column of controls. | The example grid sits beside the text. |
| `public/tools/scale-paid-check/index.html` | Calculator fields stack below a wide button. | Two cream panels share the hero with paired fields. |
| `public/tools/segment-and-seat-cut-check/index.html` | The long question wraps above the action and guide link. | The two actions sit together over the sand role section. |

All widget captures show the cream title bar in B2, a paper body, cream cards with 14 px corners, a soft shadow and a warm line, 10 px primary buttons and a sand footer. Narrow layouts expand the primary action across the card. Wide layouts use compact controls. Wave uses an underlined secondary reset.

| View | 375 px | 1440 px |
| --- | --- | --- |
| Results, competitive analysis | Comparison fields stack above the copy action. | The comparison table spans a cream panel. |
| Results, launch | Goals and milestones read vertically. | Goals use columns with sand headings. |
| Results, product market fit | Metrics become labelled blocks above the role selector. | The score table spans the card above the selector. |
| Wave, plan analysis | Score rows stack above search and the full text button. | A wide score table precedes inline controls. |
| Wave, event portfolio | Funnel rows become cards with labels. | Funnel and date tables use the wide layout. |
| Wave, motion | Figure cards stack above the trace. | Four metrics share one row. |
| Wave, launch | Date and goal details wrap in stacked sections. | The launch table uses a sand heading row. |
| Wave, partner | Partner details stack above search. | Comparison columns align beneath the summary. |

## DOM and accessibility

Across 50 paired cases, visible text, anchor destinations, targets, form actions, section order and heading sequence matched. The only content difference was B3 in 10 captures. Two font attribution lines and trailing whitespace changed inside the hidden footer notice. The build comparison in `qa/helix-paper-restyle-20261225/browser.py` exempts that notice. I counted it under the dispatch rule. Updated stylesheet and script cache references do not affect navigation. Existing capitalized tool output and proper names were preserved. No CSS uppercase transformation appeared in the rendered text.

I used WCAG relative luminance on the computed foreground and background colours. Ratios below are to one. The AA threshold for ordinary body and button text is 4.5. These pairs pass. The hero rows use the four stops and exclude decorative dots.

| Background | Ink `#1D1416` | Muted `#5A4B4E` | Link `#641220` | Hover `#4D0D18` |
| --- | ---: | ---: | ---: | ---: |
| `#FBF7F1` | 16.91 | 7.71 | 11.93 | 14.19 |
| `#FFFDF9` | 17.76 | 8.10 | 12.53 | 14.91 |
| `#F3EADF` | 15.16 | 6.92 | 10.70 | 12.73 |
| `#F6E1DD` | 14.38 | 6.56 | 10.15 | 12.07 |
| `#F2C6BF` | 11.69 | 5.33 | 8.25 | 9.81 |
| `#F8E1DA` | 14.41 | 6.57 | 10.17 | 12.10 |
| `#F3F0EB` | 15.87 | 7.24 | 11.20 | 13.33 |
| `#D8E8EE` | 14.35 | 6.54 | 10.12 | 12.04 |

Cream on oxblood is 12.53, rising to 14.91 on hover. Public primary buttons rose from 12.12 and Wave primary buttons from 12.02. Results primary buttons stayed at 12.53. Cream on signal red is 6.13. Wave previously used `#1A0E10` against `#FAF8F6` in its footer. The new muted text on sand measures 6.92, below the 7.00 AAA threshold. Wave table headings also moved from 18.85 to 15.16, still AAA. M1 groups these reductions under the comparison rule. I found no heading regression.

## Protocol comparison

I built both revisions separately for the default, Slice and Wave profiles supported by `scripts/build-profile.mjs`. There is no separate Claude client build selector. I extended the fixture driver in `qa/helix-paper-restyle-20261225/mcp-parity.mjs` outside the repository to launch the actual builds over stdio. The default regional, sector, field and hardening matrices ran in all three profiles. I added the round five cases, fresh valid field variations and invalid required field types. Duplicate serialized requests were counted once per profile.

| Build | Tools | Listing bytes on each side | Compared calls | Own accepted | Own rejected | Text differences |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Default | 10 | 47,052 | 4,216 | 45 | 45 | 0 |
| Slice | 10 | 47,052 | 4,216 | 45 | 45 | 0 |
| Wave | 12 | 57,150 | 4,908 | 45 | 53 | 0 |

Every listed tool was exercised. All 13,340 pairs matched by UTF-8 bytes for each answer text item, including errors. The complete results also matched. The `tools/list` payloads matched byte for byte. No `_meta` changed, so there are no old and new entries or listing approvals to report.

Resource and template lists matched. Default and Slice advertise one shared view. Wave advertises that view and five panels. The shared address is `ui://helix/results/v1.html`. Panel addresses use `ui://helix/<tool>/v1.html` for `craft_gtm_analyzer`, `event_portfolio_plan`, `gtm_motion_diagnostic`, `launch_commander` and `partner_architect`. No advertised address is hashed.

Each profile passed 16 paired reads covering the shared view, five fixed panels, five historical aliases and five draft hash addresses. All 48 returned the new HTML with unchanged resource metadata. Each alias returned the same document as its fixed address. Wave 3 refusal tests also passed.

## Build and regression checks

I installed from the unchanged lockfile using `npm ci` with a writable scratch cache. Both default builds left `git status --porcelain` empty. On each revision `npm run check:current-dist` passed with all 252 tracked distribution files equal to a fresh build. Both `npm audit` and `npm audit --omit=dev` reported zero vulnerabilities on each revision. The package manifest and lockfile match the release.

The full runs used `npm test` with three concurrent test files and TAP reporting. I matched case names and multiplicities, including nested tests. The separate focused run of `tests/helix-paper.test.mjs`, `tests/wave3-panel-addresses.test.mjs` and `tests/wave3-resource-composition.test.mjs` passed all 31 cases. It covered fresh hash aliases in all profiles, ten malformed address refusals and resource composition.

| Revision | Total | Passed | Failed | Skipped | TODO |
| --- | ---: | ---: | ---: | ---: | ---: |
| Release | 12,133 | 12,044 | 21 | 67 | 1 |
| Head | 12,134 | 12,045 | 21 | 67 | 1 |

All 12,044 release passes remained passes. The extra pass is the new brand check. The 21 failures and 67 preexisting skips matched by name and count. Existing skips cover unavailable private scenarios and tools outside this package. No assertion was removed, weakened or newly skipped.

### Failure register

| File | Failing case or cases | Cause |
| --- | --- | --- |
| `scripts/test-in-field.mjs` | Field suite entry | Private evaluation inputs for runs 20, 21 and 22 are unavailable. |
| `tests/scale-paid-check-redteam.test.mjs` | rt01, rt02, rt03, rt04, rt05, rt06 | Each comparison lacks its external original under `../out/redteam-inputs/`. |
| `tests/scale-paid-check-redteam.test.mjs` | rt07, rt08, rt09, rt10, rt11, rt12 | Each comparison lacks its external original under `../out/redteam-inputs/`. |
| `tests/scale-paid-check-redteam.test.mjs` | rt13, rt14, rt15, rt16, rt17, rt18 | Each comparison lacks its external original under `../out/redteam-inputs/`. |
| `tests/scale-paid-check.test.mjs` | 13, row counts | Missing external source data in `../data/`. |
| `tests/scale-paid-check.test.mjs` | 14, churn reasons and interview hypotheses | Missing external case data in `../data/`. |

The repository copies of the red team inputs were available for stdio probes. They cannot establish equality with the absent external originals. The existing TODO in `tests/field-evals.test.mjs` concerns an ambiguous classification. It is separate from the failures.

## Scope and safety

The five reviewed commits `8da8e7d3`, `46fbd954`, `e3e72ad7`, `e416c17b` and `c446e5ee` all end with `[skip netlify] [skip ci]`. The diff and rendered comparisons disclosed no new credentials, client or prospect names or visible copy. Existing public attribution and example content were preserved. The diff adds a brand test and does not change existing test files, assertions or skip conditions.

The only authorized write to the remote is the new review branch with this report alone. The report branch was absent at the initial lookup. Git history cannot establish every historical push by other actors. I ran no deployment command, created no tag or pull request and performed no merge.
