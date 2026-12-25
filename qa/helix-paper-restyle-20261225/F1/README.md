# Watcher R2 fixes for CRAFT GTM

The review was `REVIEW-HELIX-PAPER-RESTYLE-CGTM-20261225.md` at `4af59f03`. The starting branch head was `c446e5ee`. The original five F1 regression checks failed there. All six tests in the updated brand suite pass, including the existing palette scan.

## Findings

**B1.** The 17 public headers and 17 public footers use the h span from `gtmhelix-main` at `b53242a2`. The CSS uses the exact mark rule from `public/assets/helix.css`, its 900 px breakpoint and the 9 px radius from `helix-look.css`. The mark has white lettering in italic Georgia with DejaVu Serif and generic serif fallbacks. Its 40 px box and 30 px type become 34 px and 26 px on small screens.

The SVG comes from `gtmhelix-tools-hub` master at `0aaaf573`. Its original line endings are preserved in Git. Both raster files already matched `gtmhelix-main` at `b53242a2` byte for byte.

| Official file | SHA256 |
| --- | --- |
| favicon.svg | `43403cc661d58cf12ec4c8bdfbf1a1f2aa8999b0cdfcb42f2cee04568a43c27b` |
| favicon.ico | `51ca84ab6f66054702c28be90735bdf86e26c1a74dbbc10a9defb67cbaced28e` |
| apple-touch-icon.png | `d1caed5a0aaa89087377c923a117a8c68733725ddffe2cd2652bb4d8a3e820d3` |

**B2.** The results and Wave templates share the official h, two plain navigation links and one contact button. The approved additions use the site's existing destinations for [All tools](https://tools.gtmhelix.com/tools/), [Guides](https://gtmhelix.com/guides/) and [Work with Shashwat](https://gtmhelix.com/lets-get-started/). Each opens in a new tab with opener and referrer protection. The existing title, result and footer links remain in place.

**B3.** Both documents carry the current font licences in their embedded stylesheets. The historical hidden Wave notice matches the original release DOM text, including whitespace. No historical font is loaded or styled. The browser comparison now fails on any change to the notice.

**M1.** The footer and table headings use ink on sand. Contrast is 15.16 to 1, above the AAA threshold of 7 to 1. The earlier footer measured 6.92 on the reviewed branch. The original release measured 17.79 in the footer and 18.85 on table headings. The required ink and sand fix the new ratio, so this numerical difference remains for owner review.

The [core palette and contrast matrix](../palette.md) still apply. The only uses of `#C1121F` are official branding, keyboard focus outlines and inset focus rings, form error borders and chart colours including bars, funnels, diagram labels and strokes. Decorative highlights and required field marks now use oxblood. Body and heading text use Instrument Sans and Fraunces. The logo exception is confined to the mark.

## Browser evidence

| Full view | 375 px | 1440 px |
| --- | --- | --- |
| Home | [Mobile](home-375.png) | [Desktop](home-1440.png) |
| Event Portfolio Plan | [Mobile](wave-event-portfolio-plan-375.png) | [Desktop](wave-event-portfolio-plan-1440.png) |

The comparison uses local Chromium and release `e3ef6294`. All [34 page cases](pages.json) and [16 widget cases](widgets.json) match after applying only the approved B2 additions to the expected DOM. The checks include text nodes, hidden notices, visible text, headings, section order, links and forms. The browser also checks the computed logo colours, type, size and corners and the widget action, footer and table colours.

## Verification against c446e5ee

The [protocol comparison](mcp-parity.json) covers 5,924 tool calls including 96 new invalid probes across current, slice and wave. All text and complete results matched byte for byte. Tool, resource and resource template listings matched with zero metadata changes. All 63 resource reads preserved addresses and metadata while returning updated HTML. Each profile covers six fixed addresses and 15 aliases including the previous build hash. No tool or resource handler changed.

| Run | Total | Pass | Fail | Skipped | TODO |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base from Watcher R2 | 12,134 | 12,045 | 21 | 67 | 1 |
| F1 full suite | 12,139 | 12,050 | 21 | 67 | 1 |
| F1 focused checks | 70 | 70 | 0 | 0 | 0 |

The failures are the same 21 missing input checks listed by Watcher R2. The field suite lacks private run20, run21 and run22 inputs. Scale Paid Check cases rt01 through rt18 lack their external originals. Cases 13 and 14 lack external data files. No new failure appeared. Both npm audits returned zero vulnerabilities.

To repeat the checks from this checkout, use the two indicated local revisions with their locked dependencies and built dist files.

```sh
npm run build
npm test -- --test-concurrency=3
node qa/helix-paper-restyle-20261225/mcp-parity.mjs "$BASE_C446E5EE"
python qa/helix-paper-restyle-20261225/browser.py "$RELEASE_E3EF6294" "$OUTPUT_DIRECTORY"
npm audit
npm audit --omit=dev
npm run check:current-dist
```
