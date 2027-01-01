HOLDS WITH FAULTS

All requested commands ran. All seven checks hold with no new test failure. Missing external fixtures prevented 21 checks on both commits. The unavailable inputs could not be compared.

**Existing faults**

* `src/segment-check.ts:175` misses a paid seat billing phrase. Users see “unclear” for the pricing unit. Both commits reproduce the TODO at `tests/field-evals.test.mjs:163`.
* All 21 shared failures are test setup issues. `scripts/test-in-field.mjs:10` lacks the private fixture set. `tests/scale-paid-check-redteam.test.mjs:95` lacks 18 external reference files. `tests/scale-paid-check.test.mjs:531,549` cannot read the external data for two tests. No visitor failure was established by these errors.
* On NEXT only, `public/assistant/launcher.css:15–16` puts the launcher in the document flow. It appears only at the end. NEW restores the LIVE behavior.

**Tests** on Node 24.19.0 and npm 11.9.0

| Revision | Total | Passed | Failed | Skipped | TODO |
|---|---:|---:|---:|---:|---:|
| LIVE | 12,386 | 12,297 | 21 | 67 | 1 |
| NEW | 12,389 | 12,300 | 21 | 67 | 1 |

Both locked installs succeeded on retry with a writable cache. Comparing names and outcomes, including duplicates, found only three additional passes in `tests/mobile-styles.test.mjs`. NEW built cleanly with zero changed or untracked files.

**Checks** in offline Chromium 154.0.8037.57 and local processes

| Check | Expected | Seen | Verdict |
|---|---|---|---|
| 1 | Merge plus one repair, exact scope | 525 reachable commits. LIVE then NEXT are the merge parents. One repair above it. 19 public files, one test, ten PNGs. No source, distribution, script or Netlify changes. | Holds |
| 2 | Only launcher CSS differs from NEXT under public | `assistant/launcher.css` alone. Identical to LIVE and supplied SHA256. | Holds |
| 3 | Only matching CSS versions | 17 pages, 34 correct ten character SHA256 prefixes. All other bytes identical. | Holds |
| 4 | Contrast ≥4.5 and full breadcrumb | Across 11 pages at 375, 390 and 1440 pixels, minimum contrast rose from 4.60 to 5.47. At 375, clipped breadcrumbs fell from eight to zero. The long breadcrumb moved to a new line. | Holds |
| 5 | Identical tool lists and answers | All three lists matched. All 5,950 answers matched byte for byte after deduplication within each profile. Current 4,158, Slice 553, Wave 1,239. | Holds |
| 6a | Fixed at top, middle and end | Home and Segment and Seat Cut Check at 375×812 and 390×844. NEXT visible at 4/12 positions, NEW 12/12 with zero drift. | Holds |
| 6b | Same as LIVE within 1 px | Zero difference. Fully inside, 44×44 at (331,384) and (346,400), named “ChatGPT assistant”. | Holds |
| 6c | Panel fits, closes and restores | All four phone cases passed on both commits. | Holds |
| 6d | Launcher and cookie controls tappable | Both cookie choices and launcher worked in all four cases on both commits. | Holds |
| 6e | No sideways scrolling | Zero horizontal overflow on both pages. | Holds |
| 6f | Match at 768 and 1440 | Four matching positions and sizes, zero changed button pixels. | Holds |
| 7 | Only launcher test changed from NEXT and catches old CSS | Lines 22 to 40 check the 767 px block, no static host or removed transform, button dimensions and screen reader only label. Restoring NEXT CSS failed only that test. | Holds |

**File comparison**

Under public, LIVE to NEW changed 404.html, index.html, assets/{helix,helix-look}.css and index.html in {connect,docs,faq,privacy,terms} and tools/{competitive-intel,craft-gtm-analyzer,crisis-planner,customer-interview-kit,launch-commander,partner-architect,pmf-scorecard,retention-playbook,scale-paid-check,segment-and-seat-cut-check}. Additions are tests/mobile-styles.test.mjs and qa/shared-style-repairs-20261228/{connect,privacy}-{1440-after,1440-before,375-after-button,375-after,375-before}.png. No other files changed.

NEXT to NEW under public has only assistant/launcher.css.

**Visitor review** covered the homepage and all ten tools at 390 and 1440 pixels. No content disappeared or looked worse in 22 comparisons. At 390, five full breadcrumbs take an extra row and move the page down 23 or 24 pixels. At 1440, only the hero label color changed.

**Model** Codex based on GPT-6. On `codex/check-3-20270101`, `git rev-parse HEAD` gives the final commit ID. A commit cannot include its own ID in its content. Against NEW, `git diff --name-status f0fe5a47 HEAD` shows only `A outputs/CHECK-ORDER-3.md`.
