## Open points and limits

**Rule 2 fails on NEW. Medium severity.** On the home page at 360 × 800 with normal motion, focus Menu, press Page Down, press Enter while the page is moving, then press Page Down again before the first scroll ends. One Page Down took the page to 633 px. The second added another 633 px. At 1,266 px the menu still covered the text. Escape clears it. Only the first movement should be exempt. The menu should close once the new movement exceeds 80 px.

In five fast attempts on NEW, four reached the overlapping sequence and all four failed. The other opened after scrolling ended and closed correctly, as did a separate delayed control. I ran the standalone reproduction on NEW again. All five overlapping attempts left the panel open at 1,266 px and the delayed control closed it. OLD ended closed in all six original attempts. OLD could close too early, even without the second key. In `public/assets/look.js` lines 31 to 41 and 50 to 57, opening during a scroll sets `settling`. All movement is then ignored until `scrollend`, including a new key press. The handler adopts the final position as the new starting point. This is a new failure in the rule under review.

**Related timing case, low severity.** Open and scroll 90 px in the same JavaScript call. NEW stayed open in 15 of 15 cases, OLD in zero. The observer at `public/assets/look.js` lines 32 to 36 reads the position after both actions. It should measure from opening. Delaying the scroll by one microtask gave 15 correct closures on each version. I have no independent visitor sequence for this synthetic case.

**Visible change, cosmetic.** With Menu closed at widths 667, 768 and 844, a visitor sees “Helix GTM” on two lines on NEW. BEFORE and OLD fit it on one. The new logo width limit in `public/assets/helix.css` line 115 leaves a 99 × 40 px word box instead of 101 × 20. Keeping one line where space permits would preserve the earlier appearance. No control was lost.

**Coverage limits.** The suite had 21 fixture failures on both versions. Private inputs were unavailable. Tests used local Chromium mobile emulation, viewport changes and computed font scaling. I did not check real devices, other engines, native text zoom, browsers lacking CSS anchor support, live booking completion or analytics delivery. Hidden result sections were exposed locally without running a tool. The porting instructions need more detail before reuse.

## Review

Model GPT-6 Codex

Tested NEW `4cce52521b512cf7ab89ff93768717283ca6e8f3`

Branch `codex/check-87-20270102`. Review only. No repair.

## Pass list

I wrote independent checks for the eight rules before reading the supplied tests. Each set of 15 covers `/`, `/connect/` and `/tools/launch-commander/` at 360 × 800, 390 × 844, 768 × 1024, 844 × 390 and 667 × 375. Counts are per version where both are named.

1. **Swipe inside.** Expected no page movement or dismissal. Both versions passed 30 panel swipes each. NEW also passed 15 swipes on Menu and 30 swipes against panel edges at double text size.
2. **Distance.** Expected open at 35 and 80 px, closed at 81. NEW passed 15 downward sequences and nine upward sequences from 370 px using distances 70, 80 and 81. OLD closed at the first move in all 24. Opening during an uninterrupted 420 px smooth scroll should ignore its remainder, then count 80 and 81 from rest. NEW passed 15 of 15, OLD zero. The second Page Down during motion breaks this rule as described above.
3. **Focus.** Expected Menu to regain focus at dismissal without moving the page. NEW ended at exactly 81 px with Menu focused in all 15. OLD dropped focus to the document. Tab out and moving focus to the logo should close without taking focus back. Both versions passed all 30 exits.
4. **Escape.** Expected closed with Menu focused. NEW passed all 15. OLD left the panel open in all 15.
5. **Consent and text.** Expected all 11 links readable and reachable above the prompt. NEW passed 330 of 330 text and midpoint checks across both sizes. OLD missed six at double size on short screens. With header and consent text doubled on NEW, 165 taps and 165 Tab then Enter activations reached the intended links in order. Navigation was intercepted.
6. **Two turns.** Expected visible focus and no hidden open state. NEW passed 15 round trips at normal size and 15 at double size. At normal size 12 kept the last link accessible and three crossed the desktop breakpoint, closed and focused the logo. OLD failed at least one focus or visibility check in each round trip, including three with an open hidden menu and focus on the document.
7. **No script.** Expected the panel to leave the viewport after scrolling a screen plus 250 px. NEW passed all 15. OLD passed six and kept the panel visible on nine tall screens.
8. **Booking.** Expected one navigation to the exact target, one booking event per analytics destination and no growth of the surrounding text. Across 17 HTML files I found 21 links on 12 pages, including nine result copies and one direct booking link. NEW passed 105 of 105 center taps, including 41 wrapped cases. Each gave one intercepted navigation, one `generate_lead` with method `calendly` and one `lead_calendly` call. All 105 passed again with the callback withheld so the timeout took over. OLD passed 100. The direct link on `/connect/` missed at 360 and 844 and navigated without events at the other widths. All 105 parent heights matched BEFORE at normal size and all 105 matched with text doubled.

## Additional checks

- **Rapid operation and keyboard.** Five fast Enter toggles should leave the menu open and preserve the 80 px allowance. NEW passed 15 sequences, OLD zero. A single Page Down from rest should close it. Both passed 15.
- **Consent and history.** Decline should dismiss the prompt and menu. Both passed 15. Visiting FAQ, going back and then forward should show the correct pages without a stale open panel. Both passed 15 trips.
- **Closed pictures.** Compared 15 full page pairs for unchanged layout. All page dimensions matched. Six pairs at 360 and 390 had no perceptible change. Nine showed the wordmark wrap described above.
- **Porting recipe.** One review of `qa/order87/README.md` against the source and fixtures. A new maintainer needs reproducible setup and a complete mapping. The recipe omits dependency versions and installation, exact selectors and breakpoint behavior, the separate booking fallback at `public/assets/look.js` lines 60 to 71, the hash refresh procedure, site specific fixture replacements and visual acceptance criteria. Add an interrupted scroll check and verify every booking destination. The existing picture command reports differences without deciding whether they are acceptable.
- **All tests by name.** Expected no lost pass or new skip. One offline `npm test` on each version returned 12,423 tests with 12,335 passes, 21 failures, 67 skips and zero cancelled or pending. The 12,385 distinct names, duplicate counts, outcomes and order matched exactly. Zero lost passes, new failures or new skips. The missing inputs account for one field test gate, 18 reference input checks and two sample data checks. No test or production file was changed.

DOES NOT HOLD
