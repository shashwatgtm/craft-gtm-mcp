# Test failures by run

The table includes every failure from the release, the additional release replay, the branch and the serial checks. Numbers 13 and 14 identify the source tests without naming private examples. The release replay used a clean archive for tests that could have overlapped the rebuild.

| Test file | Case | Runs | Cause |
| --- | --- | --- | --- |
| `scripts/test-in-field.mjs` | Field suite | Release, Branch | Missing private run20, run21 and run22 inputs. The field suite cannot start. |
| `tests/run40s-escape.test.mjs` | the escape pass: CPU budget rejects three passes over each input | Release, Release replay | The timing worker reached the 60 second wall limit during parallel testing. |
| `tests/run40s-escape.test.mjs` | the escape pass: large adversarial inputs stay within the CPU budget | Release replay | The timing worker reached the 60 second wall limit during parallel testing. |
| `tests/scale-paid-check-redteam.test.mjs` | rt01 leap day 29 Feb date arithmetic and cohort checkpoints | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt02 duplicate customer ID row rejection and paused/resumed status | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt03 single segment untagged group and whole base money block | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt04 group boundary at 5 customers vs under 5 too few to read | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt05 cohort maturity boundary with only one mature cohort | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt06 annual billing shape test skip and 89-day vs 90-day stop boundary | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt07 row checks rejecting zero and negative monthly_fee | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt08 row checks rejecting duplicate customer IDs after first occurrence | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt09 row checks rejecting invalid date formats and date ordering violations | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt10 churn_reasons splitting with commas in numbers, semicolons, and newlines | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt11 blended CAC contrast vs paid-only CAC payback verdict | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt12 test_cap smaller than one opportunity cost warning | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt13 stop rule shape test tie between months 1 to 6 and months 7 to 12 | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt14 seasonal tag boundary at exactly half of max monthly_starts and untagged rows | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt15 zero window churn where kept equals base and monthly churn c equals 0 | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt16 month-12 revenue kept diverging from logo retention | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt17 customers stopped before month 6 and resumed before month 9 | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check-redteam.test.mjs` | rt18 metric definitions missing fields and churn vs retention disagreement | Release, Release replay, Branch | Missing external original in `../out/redteam-inputs/` for the byte comparison. |
| `tests/scale-paid-check.test.mjs` | 13. Row counts from data files | Release, Release replay, Branch | Missing input in the external `../data/` folder. |
| `tests/scale-paid-check.test.mjs` | 14. Churn reasons and interview hypotheses | Release, Release replay, Branch | Missing input in the external `../data/` folder. |
| `tests/wave4-api-gtm.test.mjs` | Suite initialization | Release | The server reached the 10 second startup deadline before the cases could run. |
| `tests/wave4-churn-period.test.mjs` | C12 Logistics tech churn period follows meaning | Release | A tool call reached the 10 second deadline during parallel testing. |
| `tests/wave4-f7-craft-gtm-mcp.test.mjs` | F16 intrusion Logistics tech customer records leak onto the internet | Release | A tool call reached the 10 second deadline during parallel testing. |
| `tests/wave4-fix3-size-advice.test.mjs` | Suite initialization | Release | The server reached the 10 second startup deadline before the cases could run. |
| `tests/wave4-fix4-mcp.test.mjs` | FIX4 MCP Logistics tech exact | Release | A tool call reached the 10 second deadline during parallel testing. |
| `tests/wave4-fix5-benchmarks.test.mjs` | FIX5 Logistics tech exact | Release | A tool call reached the 10 second deadline during parallel testing. |
| `tests/wave4-fix5-sector-craft-gtm-mcp.test.mjs` | FIX5 sector pmf_scorecard Logistics tech exact | Release, Release Wave 4 | A tool call reached the 10 second deadline during parallel testing. |
| `tests/wave4-sector-craft-gtm-mcp.test.mjs` | F4 pmf_scorecard reads plain Software | Release | A tool call reached the 10 second deadline during parallel testing. |

The existing TODO in `tests/field-evals.test.mjs` concerns the paid seat paraphrase. The classifier returns unclear. The suite records it separately from failures.

## Serial checks

The Wave 4 command runs all 18 test files one at a time. It includes entire suites that timed out before their individual test cases could register. The timing command runs both CPU checks in a separate process. Both commands ran on each revision using the same Node runtime, inputs and deadlines. The last command repeats the affected Wave 4 files in isolation after the parallel suites have finished.

```sh
node --test --test-concurrency=1 tests/wave4-*.test.mjs
node --test --test-name-pattern='the escape pass: (large adversarial|CPU budget)' tests/run40s-escape.test.mjs
node --test --test-concurrency=1 tests/wave4-fix5-sector-craft-gtm-mcp.test.mjs
```
