# CRAFT GTM Helix Paper review

> See the [M2 palette review and home screenshots](M2/README.md) for current colours and the [F1 review](F1/README.md) for the mark, widget navigation, font notice and contrast checks. The report below records the original review of `c446e5ee`.

The starting commit was `e3ef6294e8965b3a7756b5e54c8372ec301c2610`. The remote release matched it and the new branch did not exist. All work is on `codex/helix-paper-restyle-20261225`. The local package files, public security headers, routing, resource handlers and tool logic are unchanged.

The [palette and contrast review](palette.md) records every shipped colour, font family, role and replacement. The official mark request returned HTTP 403. The original h markup and graphic files remain. The text mark uses the page font and cream foreground. No links or calls to action were added to the widgets.

## MCP results

The [per tool counts and list hashes](mcp-parity.json) cover 5,924 deduplicated requests across the three profiles. Each text block matched byte for byte in UTF 8. The full serialized results also matched. The additional invalid probes supplied a boolean, an array containing a blank string and an object to the first required field of each listed tool. There were 1,189 invalid fixture comparisons and 96 additional invalid probes. The test also covered normal and weak cases, regional variants, field scenarios and hardening matrices.

| Profile | Tools | List bytes | Resource reads | Answer pairs | New invalid probes | Text differences | Result differences |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| current | 10 | 47052 | 16 | 4136 | 30 | 0 | 0 |
| slice | 10 | 47052 | 16 | 551 | 30 | 0 | 0 |
| wave | 12 | 57150 | 16 | 1237 | 36 | 0 | 0 |

Each `tools/list` response matched its release counterpart byte for byte. There were zero `_meta` changes. The default profile is `current`. There is no `HELIX_CLIENT_PROFILE` switch. The additional `slice` and `wave` checks select the profile before loading the server, as the repository harness does.

The results URI remains `ui://helix/results/v1.html`. The five panel names are `event_portfolio_plan`, `gtm_motion_diagnostic`, `launch_commander`, `partner_architect` and `craft_gtm_analyzer`. The addresses use `ui://helix/<name>/v1.html`. Each profile served new HTML on the six fixed addresses plus the five recorded `cda89208e55a` aliases and the five `2a5175a92f30` addresses. The internal build hash changed from `2a5175a92f30` to `4b162043a627` without altering URIs. The alias and refusal tests passed.

## Browser comparisons

The tables count differences at each width against the release. Both widths produced the same difference counts. Across all 50 renders we checked 14,146 application text nodes, 2,622 links and forms, 1,208 headings and 1,012 section and landmark entries. Chromium 154.0.8037.57 rendered local files using the shipped CSP with external requests blocked. The check compared text node boundaries, visible text, link and form targets, headings and section order before and after dismissing consent. The screenshots show the entire page after dismissal. The browser loaded both local families at each size. No document exceeded the viewport width. Wide tables and code samples retain their own scroll areas.

The only DOM exception is one hidden licence text node in each Wave view. Its two font copyright lines now name the fonts embedded in the document. The notice also has different trailing whitespace. The application text and the full tool response remain identical. Asset version queries changed for browser caching. Navigation links and form targets stayed fixed.

The clean browser comparison of the 375 px Analyzer page followed one intermittent console warning in the first screenshot pass. The browser blocked a Google Tag Manager analytics image. A direct check confirmed that both versions enforce the same image restriction. No style, script or font needed by the interface was blocked. The security headers and tag library are byte identical.

The public header is cream with plain links, a red h and one oxblood Work with Shashwat action. Public primary buttons have 8 to 12 px corners, and secondary actions are underlined. Widget primary buttons have 10 px corners. The cream cards have a 1 px warm border, 12 to 16 px corners and an ink shadow. The page and widget footers are sand. The populated PMF print view retains the advice at both widths. Search fields and selectors have muted outlines on cream.

### Public pages

| Page | 375 px | 1440 px | Text | Links | Sections | Headings | Hidden font notice |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `/404.html` | [PNG](pages/404-375.png) | [PNG](pages/404-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/connect/` | [PNG](pages/connect-375.png) | [PNG](pages/connect-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/docs/` | [PNG](pages/docs-375.png) | [PNG](pages/docs-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/faq/` | [PNG](pages/faq-375.png) | [PNG](pages/faq-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/` | [PNG](pages/home-375.png) | [PNG](pages/home-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/privacy/` | [PNG](pages/privacy-375.png) | [PNG](pages/privacy-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/terms/` | [PNG](pages/terms-375.png) | [PNG](pages/terms-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/competitive-intel/` | [PNG](pages/tools-competitive-intel-375.png) | [PNG](pages/tools-competitive-intel-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/craft-gtm-analyzer/` | [PNG](pages/tools-craft-gtm-analyzer-375.png) | [PNG](pages/tools-craft-gtm-analyzer-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/crisis-planner/` | [PNG](pages/tools-crisis-planner-375.png) | [PNG](pages/tools-crisis-planner-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/customer-interview-kit/` | [PNG](pages/tools-customer-interview-kit-375.png) | [PNG](pages/tools-customer-interview-kit-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/launch-commander/` | [PNG](pages/tools-launch-commander-375.png) | [PNG](pages/tools-launch-commander-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/partner-architect/` | [PNG](pages/tools-partner-architect-375.png) | [PNG](pages/tools-partner-architect-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/pmf-scorecard/` | [PNG](pages/tools-pmf-scorecard-375.png) | [PNG](pages/tools-pmf-scorecard-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/retention-playbook/` | [PNG](pages/tools-retention-playbook-375.png) | [PNG](pages/tools-retention-playbook-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/scale-paid-check/` | [PNG](pages/tools-scale-paid-check-375.png) | [PNG](pages/tools-scale-paid-check-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `/tools/segment-and-seat-cut-check/` | [PNG](pages/tools-segment-and-seat-cut-check-375.png) | [PNG](pages/tools-segment-and-seat-cut-check-1440.png) | 0 | 0 | 0 | 0 | 0 |

[Page counts and digests](pages/dom.json)

### Populated widgets

| Widget | 375 px | 1440 px | Text | Links | Sections | Headings | Hidden font notice |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `results-competitive-intel` | [PNG](widgets/results-competitive-intel-375.png) | [PNG](widgets/results-competitive-intel-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `results-launch-commander` | [PNG](widgets/results-launch-commander-375.png) | [PNG](widgets/results-launch-commander-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `results-pmf-scorecard` | [PNG](widgets/results-pmf-scorecard-375.png) | [PNG](widgets/results-pmf-scorecard-1440.png) | 0 | 0 | 0 | 0 | 0 |
| `wave-craft-gtm-analyzer` | [PNG](widgets/wave-craft-gtm-analyzer-375.png) | [PNG](widgets/wave-craft-gtm-analyzer-1440.png) | 0 | 0 | 0 | 0 | 1 |
| `wave-event-portfolio-plan` | [PNG](widgets/wave-event-portfolio-plan-375.png) | [PNG](widgets/wave-event-portfolio-plan-1440.png) | 0 | 0 | 0 | 0 | 1 |
| `wave-gtm-motion-diagnostic` | [PNG](widgets/wave-gtm-motion-diagnostic-375.png) | [PNG](widgets/wave-gtm-motion-diagnostic-1440.png) | 0 | 0 | 0 | 0 | 1 |
| `wave-launch-commander` | [PNG](widgets/wave-launch-commander-375.png) | [PNG](widgets/wave-launch-commander-1440.png) | 0 | 0 | 0 | 0 | 1 |
| `wave-partner-architect` | [PNG](widgets/wave-partner-architect-375.png) | [PNG](widgets/wave-partner-architect-1440.png) | 0 | 0 | 0 | 0 | 1 |

[Widget counts and digests](widgets/dom.json)

## Tests

| Run | Tests | Passed | Failed | Skipped | Cancelled | Todo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Release | 12090 | 11992 | 30 | 67 | 0 | 1 |
| Branch | 12134 | 12045 | 21 | 67 | 0 | 1 |
| Separate release replay | 7900 | 7811 | 22 | 67 | 0 | 0 |
| Release Wave 4 serial | 1401 | 1400 | 1 | 0 | 0 | 0 |
| Branch Wave 4 serial | 1401 | 1401 | 0 | 0 | 0 | 0 |
| Release CPU checks | 2 | 2 | 0 | 0 | 0 | 0 |
| Branch CPU checks | 2 | 2 | 0 | 0 | 0 | 0 |
| Release isolated | 360 | 360 | 0 | 0 | 0 | 0 |
| Branch isolated | 360 | 360 | 0 | 0 | 0 | 0 |
| Focused checks on the branch | 65 | 65 | 0 | 0 | 0 | 0 |

[Every failing test and cause](failures.md) is listed by run. The full runs used `npm test`. The additional release replay ran from a separate archive of the release for the part of the suite that could have overlapped the working tree build. Timing under parallel load affected worker deadlines and server startup. A startup timeout can prevent registration of individual tests, so the raw totals can differ. All Wave 4 tests and the two CPU checks passed on each revision across the rechecks. The first serial Wave 4 run on the release had one more timeout while other suites were active. All 360 cases in that file passed in isolation on each revision. The previously slow case took 1.51 seconds on the release and 1.44 seconds on the branch.

After matching test names and duplicate counts across the full runs and rechecks, the branch retained all 12,044 release passes and recorded 12,045 passes in total. The new check covers the Helix Paper requirements. Both revisions still have 21 fixture failures. The private run20, run21 and run22 files were unavailable through `HELIX_WORK` or `HELIX_POOL_DIR`. The Scale Paid Check tests also require 18 original comparison files and source data from outside the repository. The 18 checked in Scale Paid Check cases also ran separately on both revisions. Their answer text, serialized results and row counts matched. The original file comparison remains unverified. No inputs were fabricated and no existing tests or deadlines were modified.

The new brand test failed against the release, including the old families, pure white, pure black and the blue consent link. It passed on the final styles. The focused run included the brand, results, Wave rendering, widget CSP, Wave 3 alias and resource composition checks and reader refusals. Both `npm audit` and `npm audit --omit=dev` returned zero vulnerabilities.

## Reproduce

Use the locked dependencies and a built release checkout as the argument. The browser check uses the installed Python Playwright and system Chromium. No browser package was added to the project.

```sh
npm run build
node --test tests/helix-paper.test.mjs
node qa/helix-paper-restyle-20261225/mcp-parity.mjs "$RELEASE_CHECKOUT"
python qa/helix-paper-restyle-20261225/browser.py "$RELEASE_CHECKOUT" "$OUTPUT_DIRECTORY"
npm test
npm audit
npm audit --omit=dev
npm run check:current-dist
```

[Changed and removed paths](files.txt)
