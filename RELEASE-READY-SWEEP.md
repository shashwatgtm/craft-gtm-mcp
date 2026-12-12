# Site sweep release

**READY**

There are 0 new test failures and 0 changes to the tool list. The full suite still has 64 failures. This verdict covers the site changes only.

## Source and build

I started at `main` commit `81648389d1cf`. The live site matched all 12 samples. I checked 4 HTML pages after running the existing edge function, 3 text and XML files, 2 scripts and 3 style sheets. All 12 matched byte for byte.

Commit `4f633fa87c7b` ports all 6 public files changed in `b00da0b14756`. Its public files match the sweep exactly. Commit `043affc20516` then adds a dark style sheet only on `/connect/` to meet the contrast requirement. The restored TypeScript, tests, dependencies and redirect rules stay intact. All 7 changed site files use LF.

I installed the locked dependencies with `npm ci` on both versions. Both builds passed `npm run build` with `HELIX_PROFILE=current`, `WAVE_PAYLOAD=meta` and `WIDGET_UI_DOMAIN=off`. A fresh build after the contrast change also passed. All 240 compiled files in `dist/` match the base byte for byte. The branch contains those files and all 88 files in `public/`.

## Tool list

The live endpoint and both local HTTP handlers returned 200 for `tools/list` with request ID 1. Each returned 10 tools in 47,086 bytes. The complete response body had the same SHA256 in all 3 checks.

`b125fbc663030ca3a04d0537650929d76f3713551f8b770377f5e038fc264f2e`

The two command line runs each added one LF. Both returned 47,087 bytes, the same size recorded in the sweep report.

`115f63596c1d58168f834b46e7a004b008651b7cbfbb2325302a4cc7b2a0258e`

## Pages and links

The terms list all 10 hosted tools. The local guide distinguishes them from the 8 core tools with input tables.

1. Answers matching the visible FAQ when read as markup rose from 6 to 11 of 11. All 5 setup answers still match. The local documentation went from 4 to 5 matching answers out of 5.
2. Setup steps matching in order rose from 0 to 4 of 4. Page authors matching visible bylines rose from 0 to 5 of 5. All 5 visible dates matched the markup before and after.
3. Both sitemaps list the same 12 addresses. All 12 returned 200 directly with one matching canonical each. The main site serves 12 of these. The 4 pages served directly here retain one correct canonical each.
4. All 25 primary host redirect checks matched the existing 301 rules and ended at 200. Across the 4 served pages, redirecting links counted once per page and destination fell from 44 to 0. All 48 replacements returned 200 directly. Redirects in the text guide fell from 1 to 0.
5. In the local documentation, redirects among the changed links fell from 19 to 0. All 22 replacements returned 200 directly.

## Browser checks

The 5 routes each had light and dark captures at 375 and 1440 pixels. All 20 live views and 20 build views returned 200 after routing. I also checked 4 views of the local documentation file directly. No view exceeded its width.

Console and page errors went from 16 to 16 with 0 new errors. The separate documentation copy had 4. The existing security policy blocked an inline style in each case. There were 0 failed resource requests.

Automated dark mode contrast violations went from 0 to 0. Automated checks passed 2,007 text samples before and 2,015 after. Another 279 before and 279 after were inconclusive. The local documentation had 0 violations, 981 passes and 121 inconclusive results.

The automated scan did not check diagram labels. A separate check of 36 labels at both widths on `/connect/` found 12 failures in 72 dark mode checks. The new rule pairs the existing dark colours for text and backgrounds. Failures fell from 12 to 0. The lowest ratio was 1.12 to 1 before and 5.74 to 1 after. Both light mode images were byte identical before and after this rule.

Further checks covered 78 text samples in the opening sections of the 4 directly served pages and 22 in the local documentation. The lowest ratio was 9.58 to 1. All 97 mobile table cells passed after scrolling them into view. The lowest ratio was 13.24 to 1.

Of the 20 live and build screenshot pairs, the 4 routed documentation pairs matched byte for byte. The capture index is `release-sweep/screens.csv`. The 44 images are in the workspace archive `/workspace/work/views/craft-gtm.zip`.

## Test results

I ran the full `npm test` suite on the base and the port with Node 24.19.0 and one worker. All 8,964 outcomes matched by name, including each failure location. No test or expected value changed.

```
Result             Base    Release
Tests             8,964      8,964
Passed            8,832      8,832
Failed               64         64
Skipped              67         67
Pending               1          1
Cancelled             0          0
```

The full runs began before the style change. No suite test reads the diagram styles or connection page. I compared the rebuilt version with the base using every test file that reads public pages. Both versions passed 11 of 11 with 0 failures and 0 new failures. Browser checks covered the final styles directly.

## Risks

The documentation redirect sends readers to the main site. Updating the local copy will leave that destination unchanged. The extra contrast checks cover the specific text described above. Some automated results remain inconclusive.

## Seen, not touched

Existing failures include older answer hashes, tool contracts, scoring and wording checks, and missing reference and private inputs. The push reported 1 existing moderate dependency alert. No dependency or main site file changed. There was no merge, pull request or deployment.
