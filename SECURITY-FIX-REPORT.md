# Security fix report

All five checks passed. The branch has 0 critical findings, 0 high findings and 0 new test failures. All 10 tool definitions are unchanged.

The baseline was untouched `main` at `a5a2a9d7685ac425c296b70ffb29525740c9b321`. Both runs used Node 24.19.0 and npm 11.9.0 with separate clean installs.

## Runtime packages

```text
Alerts      Package             Before     After
69          cross-spawn         7.0.6      7.1.2
64 to 68    hono                4.13.14    4.13.24
62 and 63   @hono/node-server   2.1.5      2.1.11
```

Only the version, download address and integrity value changed for each entry in the lockfile. The existing dependency ranges allow all three versions. The update for alert 69 also clears a high severity advisory that still applies to 7.1.0.

## Audit

These are the results of `npm audit` after `npm ci` on each revision.

```text
Finding                         Before    After
Critical                             1        0
High                                 0        0
Moderate                             5        3
Low                                  0        0
Total                                6        3
Total for runtime packages only      3        0
```

The full audit returned exit code 1 on both runs. The branch returned 0 at the high severity threshold and 0 for the runtime audit.

## Full test suite

Both revisions ran `npm test` without filters. I matched each test by file, source location, name, nesting and occurrence. All 8,531 outcomes and recorded failure details matched. No test was added, removed or changed.

```text
Result          Before    After
Passed           8,435    8,435
Failed              28       28
Skipped             67       67
Todo                 1        1
Cancelled            0        0
Total            8,531    8,531
```

## Hosted functions and tool list

I bundled all 4 functions with esbuild 0.28.2 and compared the packages and versions in each output using the build metadata. The same 12 distinct runtime packages shipped before and after. None of the 3 updated packages contributed code to these bundles. All 4 files were byte identical.

The bundled server answered `tools/list` with HTTP 200 before and after. The complete response and the ordered names, descriptions and input schemas matched byte for byte. The compiled server also returned identical results over standard input and output.

```text
Measure                             Before    After
Functions bundled                        4        4
Distinct runtime packages               12       12
Tools                                   10       10
HTTP response bytes                 46,860   46,860
Tool definition bytes               45,309   45,309
Standard output response bytes      46,861   46,861
```

The complete HTTP response had the same SHA256 digest in both runs.

```text
6109705d6a5164f5ce261d2cb381cb90feccbad2e1d1e58447c8b21f761d8b0e
```

## Build

`npm run build` passed on a clean copy of the baseline and on the branch using the configured production profile. All 232 committed output files matched a fresh build in both cases. The generated profile also matched. The branch passed `npm run check:current-dist`.

## Seen, not touched

An initial audit before the clean baseline install counted the parent SDK as another critical finding, giving 2 critical and 0 high. The matching clean installs above gave 1 critical before and 0 after. All 3 remaining moderate findings are in development dependencies.

Both test runs returned exit code 1. Of the 28 existing failures, 20 required missing data files, 1 required private fixtures, 6 checked saved tool definitions and 1 checked capitalization. The saved definitions already differed from the running baseline. No expected values were replaced.

The suite itself skipped 63 cases that require private fixtures and 4 cases for tools absent from this server. It also marked 1 existing billing case as todo.
