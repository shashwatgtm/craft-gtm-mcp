# CRAFT GTM second fix round

12 December 2026

All 11 requested branches passed. Each starts at `850e9ad` and has one commit. The request numbers open the individual reports. The summary branch contains only this report.

Main had 8345 passes and 69 failures. All 8345 passing cases remain covered. Every branch had 0 failures, 0 cancellations, the same 67 skips and 1 existing TODO. Request 18 supplies the shared offline checks. Requests 20 and 23 also include the missing field changes from request 17.

| Request | Commit | Passed | Failed | Files checked | Changed calls out of 51 | Result |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| [3](https://github.com/shashwatgtm/craft-gtm-mcp/blob/905ea5c0b1d86906431e02822698f8fc85180c8d/FIX2-REPORT.md) | `905ea5c0` | 8899 | 0 | 64 | 0 | Timing stayed inside the CPU budget under load. |
| [15](https://github.com/shashwatgtm/craft-gtm-mcp/blob/d0e6e7320f931b500d97db2d9a55e550fb3de553/FIX2-REPORT.md) | `d0e6e732` | 8899 | 0 | 64 | 0 | Updated 2 image links and verified the 10 tool snapshot. |
| [16](https://github.com/shashwatgtm/craft-gtm-mcp/blob/272a4142debcee6f7399e6cab5ae435451ed01e6/FIX2-REPORT.md) | `272a4142` | 8971 | 0 | 64 | 0 | Verified the live seller templates and retention priority with 73 checks. |
| [17](https://github.com/shashwatgtm/craft-gtm-mcp/blob/0d5d238c69d6d434404216c0a9249d47c91dcdd7/FIX2-REPORT.md) | `0d5d238c` | 8943 | 0 | 65 | 18 | All 10 tools now ask for the missing field. The 10 complete answers matched. |
| [18](https://github.com/shashwatgtm/craft-gtm-mcp/blob/a29c38a2c9d500ca6a21d5310113970d01819cdd/FIX2-REPORT.md) | `a29c38a2` | 8898 | 0 | 64 | 0 | Repaired offline checks and preserved the private release gate. |
| [20](https://github.com/shashwatgtm/craft-gtm-mcp/blob/3ed3717b4452193e10f02f2216de383430a950a9/FIX2-REPORT.md) | `3ed3717b` | 8958 | 0 | 65 | 18 | Unverified spending guidance was withheld. All 8 upload and 7 browser checks passed. |
| [21](https://github.com/shashwatgtm/craft-gtm-mcp/blob/6f9647c2491535541f2527ffeb8090b270bdc911/FIX2-REPORT.md) | `6f9647c2` | 8898 | 0 | 64 | 0 | Added 1 hosted endpoint and kept Hono 4.13.24. |
| [22](https://github.com/shashwatgtm/craft-gtm-mcp/blob/d0d626c7525365bcb1dddef429798461e10a1a72/FIX2-REPORT.md) | `d0d626c7` | 8898 | 0 | 64 | 0 | Updated 2 discovery links and verified all 12 sitemap destinations. |
| [23](https://github.com/shashwatgtm/craft-gtm-mcp/blob/d3c034b85a7fe4584ffc5bbddd5a3f506ec599e1/FIX2-REPORT.md) | `d3c034b8` | 8973 | 0 | 66 | 19 | Confirmed all 378 feedback cases and separate gross and net retention. |
| [24](https://github.com/shashwatgtm/craft-gtm-mcp/blob/0f22d813efeac0a4cdd9e15d0326ac681edc0ae9/FIX2-REPORT.md) | `0f22d813` | 8899 | 0 | 64 | 0 | Verified both live results views and the copy control. |
| [25](https://github.com/shashwatgtm/craft-gtm-mcp/blob/a2c20b964a1874e3e9d339506f00fda39536f596/FIX2-REPORT.md) | `a2c20b96` | 8910 | 0 | 64 | 8 | Recognised 7 more countries. Only the draft label changed in the 8 India examples. |

## How I checked

I used Node 24.19.0 and ran the full offline suite on each code branch. The synced tree has no TypeScript source. I checked the syntax of all shipped runtime files and functions and ran the local HTTP function against the JavaScript directly.

Version 2.2.25 and the full list of 10 tools matched main on all 11 branches. I compared the same 51 tool calls per branch, including complete inputs for every tool. That gave 561 comparisons. The changed calls on requests 17 and 20 include 10 missing field replies, 7 scorecard replies and 1 decision with missing limits. Request 23 changes 1 more scorecard reply. Request 25 removes a draft label from 8 answers.

## Seen, not touched

Request 20 requires the patched form, spreadsheet library, calculation route and Hub request 9 together. The local check used a copy of the bundler adjusted for the shipped JavaScript. The Hub and hosted form remain unchanged.

The registry still listed the previous website address. The repository host reported 1 moderate alert on main. No registry publication or separate alert work was attempted. The private release files were unavailable. The release command still refuses to certify missing evidence.

Requests 5, 6 and 19 were marked for closure and left untouched. Main remained at `850e9ad`. No pull request, merge, deployment or live edit was made.
