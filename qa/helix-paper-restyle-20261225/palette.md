# Helix Paper style review

> See the [M2 palette review and home screenshots](M2/README.md) for current colours and the [F1 review](F1/README.md) for the mark, widget navigation, font notice and contrast checks. The report below records the original review of `c446e5ee`.

The scan covers every CSS file, HTML page and JavaScript file under `public/`, including the assistant shadow root, injected styles, canvas colours and SVG presentation attributes. The two HTML strings loaded from `dist/` match their TypeScript sources and emitted declarations. Reading the resource handlers returns these strings unchanged.

## Complete colour list

| Role | Shipped value | Release values replaced in that role |
| --- | --- | --- |
| Paper | `#FBF7F1` | `#FAF8F6` |
| Sand bands, footer and table headings | `#F3EADF` | `#EAD9D5`, `#E6EAF2`, `#F8F2E9`, `#EFE2D4`, `#EEE5E3`, `#F1E7E5` |
| Cream header, cards, fields and button text | `#FFFDF9` | `white`, `#FFF`, `#FFFFFF`, `#FFF8F4`, `#FFF4EE` |
| Ink and mask stops | `#1D1416` | `#000`, `#1A0E10`, `#1A1A1A`, `#3C2622`, `#14213D`. The within limit status also replaces `#1F5C3A` with ink. |
| Muted text and field outlines | `#5A4B4E` | `#625154`, `#A2918F` and the `#D9C6BC` input outline |
| Oxblood actions and links | `#641220` | `#8A1C2B`, `#0B57D0`, the old ink consent action and link colours |
| Hover | `#4D0D18` | `#4A0C17` and old ink hover fills |
| Lines | `#EADFD6`, `#E3D3CA` | `#D0D0D0`, `#E4D6D6`, `#DCCBCC`, `#8F7C7E`, `#D9CBC2`, the `#746873` override and translucent rules |
| Rose notes and status backgrounds | `#F6E1DD` | `#F6D4D8`, `#F2AAB3`, `#EDBEB4`, `#F6D9D2`, `#EBC6BE` |
| Hero gradient in order | `#F2C6BF`, `#F8E1DA`, `#F3F0EB`, `#D8E8EE` | `#F4B9C0`, `#F8DADD`, `#EEF1F6`, `#CFE6F5` respectively |
| Hero dots | `rgba(176,52,44,.42)`, `rgba(60,38,34,.22)` | `rgba(193,18,31,.72)`, `rgba(26,14,16,.38)` |
| Signal red for focus, errors, signal indicators, chart series and the existing text mark | `#C1121F` | `#A73347` for focus, `#A85660` for the second chart series and `#B0342C` in the standalone mark style |
| Soft ink shadow | `rgba(29,20,22,.06)` | Former black, blue, brown, near ink and oxblood shadows, including `#1A0E102B` and `#1A0E1033` |

The only additional warm values are signal red and the ink shadow. The stylesheet keywords `transparent` and `currentColor` provide transparency or inherit a listed colour. Canvas opacity varies with depth. The Wave script decodes the HTML entity for a pipe, `&#124;`. Its decimal code is unrelated to CSS.

The separate dark theme and the old blue washes were removed. Both device preferences now use the same palette. Retired dark theme literals include `#0E1B2B`, `#15182A`, `#211B20`, `#261619`, `#2A1020`, `#2A1216`, `#30282E`, `#392D34`, `#3A0F1A`, `#3A2226`, `#553B46`, `#9A8A8D`, `#AA959E`, `#BAABB1`, `#CBB9BC`, `#E0303D`, `#E2D2D2`, `#EE6A76`, `#FFC6BE`, `#FFD699` and `#FFF4EF`. The replacement follows the role in the table. Former translucent text, borders and focus effects now use muted text, warm lines and solid outlines.

## Fonts and mark

Fraunces with generic `serif` sets the headings. The audience line uses its italic face. Instrument Sans with generic `sans-serif` sets the body, forms, controls and code. They replace Archivo, IBM Plex Mono, VT323, local metric substitutes and named platform fallbacks. There are four local WOFF2 files, normal and italic for each family. The pages retain `font-src 'self'`. The two isolated widget templates keep their original `font-src data:` restriction and embed the two normal WOFF2 files byte for byte. Resource and connect domain lists remain empty. No new host or dependency is needed.

The official mark could not be retrieved from gtmhelix.com. The proxy returned HTTP 403 twice. All 17 page headers and footers retain the original text h markup. Its live CSS now uses Fraunces and cream on the signal red field to meet the font and colour requirements. The existing icon files are unchanged. The separate `public/favicon.svg` asset retains its own `#C1121F`, `#FAF8F6` and Georgia with generic serif. No asset was redrawn. Widgets retain their existing text headers and links.

## Contrast

WCAG relative luminance ratios are rounded to two decimals. The rows include all four gradient stops. Cream on an oxblood button has 12.53 to 1 contrast, rising to 14.91 to 1 on hover. Cream against signal red is 6.13 to 1. Muted field borders on cream measure 8.10 to 1. The smallest regular text ratio in this matrix is 5.33 to 1. Decorative dots and shadows are excluded from solid background calculations.

| Background | Ink | Muted | Oxblood | Hover |
| --- | ---: | ---: | ---: | ---: |
| Paper | 16.91 | 7.71 | 11.93 | 14.19 |
| Sand | 15.16 | 6.92 | 10.70 | 12.73 |
| Cream | 17.76 | 8.10 | 12.53 | 14.91 |
| Rose | 14.38 | 6.56 | 10.15 | 12.07 |
| `#F2C6BF` | 11.69 | 5.33 | 8.25 | 9.81 |
| `#F8E1DA` | 14.41 | 6.57 | 10.17 | 12.10 |
| `#F3F0EB` | 15.87 | 7.24 | 11.20 | 13.33 |
| `#D8E8EE` | 14.35 | 6.54 | 10.12 | 12.04 |

SVG label contrast uses the rectangle behind each label. The figure background sits below those rectangles. Paper on oxblood measures 11.93 to 1, paper on signal red 5.83 to 1 and paper on muted ink 7.71 to 1.

## Where the styles ship

* The public pages load `assets/fonts.css`, `assets/helix.css` and `assets/helix-look.css`. The only sky and dot colours are in hero selectors in `helix.css` and `segment-check-page.css`. The script `assets/look.js` draws the hero strands in oxblood and ink.
* The consent bar, accessibility rules, reports, tool pages and assistant use the same palette. The assistant loads its styles through `assistant/launcher.css` in its shadow root. The old injected copy was removed to respect the existing style policy.
* The widget build reads `scripts/widgets/paper.css` and the two local HTML templates. It embeds the fonts, checks script hashes, recalculates style hashes and emits `src/helix-results-html.ts` and `src/widget-document.ts`. TypeScript regenerates the JavaScript, declarations and maps in `dist/`. Both widgets use the nine core colours, signal red and the ink shadow. The isolated resource templates contain no sky colours.
