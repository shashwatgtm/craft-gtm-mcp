# Helix Paper F2 recheck for CRAFT GTM

**READY** with **0 open blockers, 0 open majors and 0 open minors**.

The first recheck at `241c85f6` left only M2 open. I verified the source branch at `5d8f36a9` with `git ls-remote` before review. I used all 13 corrected tokens. The four gradient colors were valid under this list. F2 also removed the unlisted dot and label colors.

## Finding status

| ID | Grade | Status | Mobile at 375 px | Desktop at 1440 px |
| --- | --- | --- | --- | --- |
| M2 | Major | Closed | All four home labels use sand. Dots use oxblood at 42% and ink at 22%. All four gradient stops match. | The same four sand labels, two dot colors, opacities and gradient stops match. |

### Color evidence

I compared F1 at `4739b5a6` and F2 in Chromium at both widths. The home page kept `#F2C6BF`, `#F8E1DA`, `#F3F0EB` and `#D8E8EE` in order at 0%, 38%, 62% and 100%. Three previously rose labels changed to `#F3EADF`, joining the fourth. The old dot colors and `#F6E1DD` are absent from shipped styling.

* `public/assets/helix.css` lines 6 and 157 to 163 map the former rose role to sand and use `#641220` and `#1D1416` for the dot layers. `public/assets/helix-look.css` lines 103 to 106 and 499 use sand for the remaining accents.
* I rendered `public/assets/segment-check-page.css` separately at both widths. Lines 19 to 22 use the same dot colors and opacities. The 26 px spacing and 13 px offset remain intact. Its gradient uses the same four tokens at 0%, 38%, 72% and 100%.
* The remaining core colors are paper `#FBF7F1`, cream `#FFFDF9`, muted `#5A4B4E`, hover `#4D0D18` and lines `#EADFD6` and `#E3D3CA`. Shadows use ink at 6% opacity.
* Outside the official mark and artwork, `#C1121F` is confined to focus outlines and inset rings, form error borders and chart bars, funnels, fills, labels and strokes. I traced literal values and the `--signal` and `--bar-2` variables through page, assistant and widget styles. The brand test rejects the former rose and dot values.

Both home screenshots in `qa/helix-paper-restyle-20261225/M2/` match fresh full page captures byte for byte. The only F2 changes in the 17 public HTML files are stylesheet cache references. All references match the updated CSS files.

## Brand checks

The official `<span class="hx9-mark" aria-hidden="true">h</span>` and box rules match `gtmhelix-main` at `b53242a2`. The live glyph is white on signal red in italic 700 Georgia with DejaVu Serif and serif fallbacks, line height 1, 3 px bottom padding and 9 px corners. The 40 px box and 30 px type become 34 px and 26 px at 900 px and below. Fraunces and Instrument Sans remain the text fonts.

| File | Official Git source | SHA256 prefix | Result |
| --- | --- | --- | --- |
| `favicon.svg` | `gtmhelix-tools-hub` master at `0aaaf573` | `43403cc6` | Byte equal |
| `favicon.ico` | `gtmhelix-main` at `b53242a2` | `51ca84ab` | Byte equal |
| `apple-touch-icon.png` | `gtmhelix-main` at `b53242a2` | `d1caed5a` | Byte equal |

I compared the Git blobs without normalizing line endings. The official SVG retains its own glyph fill. The white span rule applies to the live mark.

### Rendered checks

Chromium 154 ran 17 public pages and eight populated widget views at 375 by 844 and 1440 by 960. All 34 page and 16 widget comparisons reproduced the F1 DOM records. Against release `e3ef6294`, only the approved widget header additions were allowed. There were no unexpected text, link, form, heading or section changes and no horizontal overflow.

All 84 marks matched, including the 34 public header and footer instances and eight widget instances at each width. All 16 widget headers retained two navigation links and a single contact action. All ten Wave renders preserved the hidden notice. Ink on sand still measures 15.16 to 1 in the Wave footer and table headings. The earlier M1 numerical difference remains explained by this color pair and clears AAA.

## Protocol checks

I ran the repository comparison over stdio against `c446e5ee`. A second run against F1 used the direct fixtures and required identical HTML, since F2 requested no widget change. The F1 and F2 runtime source, scripts, distribution, package files and hosting functions also match in Git.

| Profile | Tools | Listed resources | Pairs against original | Pairs against F1 | Answer differences |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 10 | 1 | 4,136 | 551 | 0 |
| Slice | 10 | 1 | 551 | 551 | 0 |
| Wave | 12 | 6 | 1,237 | 674 | 0 |
| Total calls | | | 5,924 | 1,776 | 0 |

Every listed tool was exercised. Text and complete results matched, including errors. Both runs returned identical `tools/list`, `resources/list` and `resources/templates/list` payloads against their respective baselines. Each run covered 63 resource reads, including aliases. Addresses and metadata matched throughout. The original comparison reproduced the committed F1 protocol results, with the previously reviewed widget markup changes. All resource HTML matched F1 byte for byte.

## Build and regression checks

After `npm ci`, I ran `npm test -- --test-concurrency=3 --test-reporter=tap` on F2 and compared case names, outcomes and multiplicities with the saved full runs from the first recheck.

| Revision | Tests | Passed | Failed | Skipped | TODO |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original `c446e5ee` | 12,134 | 12,045 | 21 | 67 | 1 |
| F1 `4739b5a6` | 12,139 | 12,050 | 21 | 67 | 1 |
| F2 `5d8f36a9` | 12,140 | 12,051 | 21 | 67 | 1 |

F2 added one passing palette test. There were no lost passes, new failures, cancellations or new skips. The 21 existing failures still require unavailable inputs. One field test needs the private fixtures for runs 20 through 22, 18 red team cases need external originals and two data checks need external files. Those cases remain unverified. The focused brand, panel address and resource composition run passed 37 of 37.

The fresh `npm run check:current-dist` build matched all 252 committed distribution files. Both `npm audit` and `npm audit --omit=dev` found zero vulnerabilities.

The report branch starts at `5d8f36a9` and adds only this report. No product code, deployment, merge, tag or pull request was part of this recheck.
