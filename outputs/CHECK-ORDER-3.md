# Order 3 checks

## 1. History and files

525 reachable commits. NEW is one repair commit above a merge with LIVE first and NEXT second.

LIVE to NEW has 30 files. Under public, 404.html, index.html, assets/{helix,helix-look}.css and index.html in {connect,docs,faq,privacy,terms} and tools/{competitive-intel,craft-gtm-analyzer,crisis-planner,customer-interview-kit,launch-commander,partner-architect,pmf-scorecard,retention-playbook,scale-paid-check,segment-and-seat-cut-check}. Additions are tests/mobile-styles.test.mjs and qa/shared-style-repairs-20261228/{connect,privacy}-{1440-after,1440-before,375-after-button,375-after,375-before}.png. No other differences.

NEXT to NEW under public has only assistant/launcher.css.

## Tests

Node 24.19.0, npm 11.9.0. Both locked installs with scripts disabled succeeded on retry with a writable cache. NEW built with zero changed or untracked files.

| Revision | Total | Passed | Failed | Skipped | TODO |
|---|---:|---:|---:|---:|---:|
| LIVE | 12,386 | 12,297 | 21 | 67 | 1 |
| NEW | 12,389 | 12,300 | 21 | 67 | 1 |

Compared by test name and outcome including duplicates. Three additional passes in `tests/mobile-styles.test.mjs`, zero new failures and zero lost tests.

All 21 shared failures are missing external fixtures. One private suite at `scripts/test-in-field.mjs:10`, 18 absent reference files at `tests/scale-paid-check-redteam.test.mjs:95` and two missing data reads at `tests/scale-paid-check.test.mjs:531,549`. The shared TODO at `tests/field-evals.test.mjs:163` reproduces a real fault. A paid seat billing phrase is classified as unclear.
