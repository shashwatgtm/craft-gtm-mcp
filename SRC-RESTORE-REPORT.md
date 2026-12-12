# TypeScript source restore

The clean build and all 3,458 tool comparisons passed. Two requirements remain unmet. The existing suite still reports 64 failures, all present on the base. Five generated files have metadata changes beyond formatting.

## Before and after

The base was `main` at `850e9ad`. The restore is commit `cd406ed`. The tests ran on Node 24.19.0 with npm 11.9.0 and TypeScript 5.9.3.

1. TypeScript modules went from 0 to 60. The base build failed because `src/` was missing. The restore adds strict compiler settings in `tsconfig.json` and uses the existing build script and lockfile.
2. A clean clone passed `npm ci`. I moved the committed `dist/` directory aside before running `npm run build`. It regenerated 240 of 240 files. A second build with `npm run check:current-dist` matched every file in the restore commit byte for byte.
3. The full `npm test` run went from 8,482 tests to 8,964. Passes rose from 8,345 to 8,832. Failures fell from 69 to 64. Both runs reported 67 skips, 1 todo and 0 cancellations. Restoring the source let two test files load and fixed three more source checks.
4. I compared the failing test names and locations. The restored branch introduced 0 new failures. I reran the 18 affected test files in sequence and checked the separate field test script. The same 64 failures occurred again. No tests, fixtures or expected values changed.

## Tool comparisons

The reference was the committed `dist/` from `850e9ad`, run locally with the locked dependencies. I sent identical requests to that copy and the clean build. I compared the complete response bytes and each text block in order, without trimming or rewriting the text.

Both versions listed the same 10 tools. The `tools/list` result was 47,052 bytes before and after. The full response was 47,087 bytes on standard input and output and 47,086 bytes through the local HTTP handler. Both matched exactly.

Each interface received 1,729 cases covering all 10 tools. The 10 standard examples succeeded on both interfaces. The other cases covered regional variations, prior response fixtures, billing terms, field scenarios, widget inputs, the booking example and paid growth limits. Three invalid inputs returned matching errors on each interface.

1. Standard input and output returned 18,961,790 text bytes before and after. There were 0 differences in 1,729 calls.
2. Local HTTP returned 18,961,381 text bytes before and after. There were 0 differences in 1,729 calls.

## Generated files

Compared with `850e9ad`, 231 of 240 files stayed byte identical, including all 60 type declarations. The 9 changed files are listed below.

1. Only line endings changed in `dist/partner-architect.js` (309 lines), `dist/pmf-scorecard.js` (110), `dist/resource-handlers.js` (62) and `dist/rw-launch.js` (2,078). The compiler emitted LF for 2,559 CRLF endings.
2. Only source positions changed in `dist/helix-results.js.map`, `dist/helix-results.d.ts.map`, `dist/pmf-scorecard.js.map` and `dist/server.js.map`. The previous maps reflected an earlier results view, recommendation order and server comment. The compiler now maps to the restored source.
3. In `dist/build-profile.js` the source hash changed from `5a691efa7523` to `5f0be989cf80`. Neither historical source trees nor reconstructed combinations reproduced the old hash. The build script hashes the source text. I kept that calculation intact. Only the optional widget profile uses this value for addresses. The current profile does not attach those widgets.

## Seen, not touched

The 64 failures reported by the restored suite break down as follows.

1. 26 checks compare answers with older stored hashes. These cover 25 cases with no region supplied and 1 group of prior tool answers.
2. 21 checks need files outside a clean clone. 18 expect independent reference inputs and 2 expect a separate data directory. The field test script also needs private fixtures. Those comparisons still need their original sources.
3. 12 checks expect older scoring rules or wording. For example, the tests use a 40% survey threshold. The live scorecard treats 35% through 45% as borderline.
4. 3 checks cover tool descriptions, capital letters or schemas. 2 expect a business model prompt that the live code omits from those tools.

Changing the answers to satisfy older expectations would break parity with the live snapshot. The existing todo covers a seat billing phrase. The suite itself skips 63 private scenarios and 4 checks for tools outside this connector. No test settings, site files or deployment settings changed.

The push reported 1 moderate dependency alert on the default branch. Alert 72 was outside this restore. Dependencies stayed unchanged.
