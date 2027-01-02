# Order 80 | CRAFT GTM phone menu

## Open points and limits

The repaired menu works at normal text size in all five viewports. A tiny page movement now closes it and can lose keyboard focus. At 200% text the cookie prompt can cover the last link in landscape. The Connect booking link still misses some center taps and produces no booking event. Four of six full page comparisons changed. No repairs were made.

I tested local Git snapshots in Chromium with Playwright touch input and a keyboard. I wrote the browser checks before inspecting the builder's checks. Viewport swaps simulated rotation. I doubled computed font sizes for the 200% check. Physical devices, other engines, browser zoom, operating system text scaling and live services were outside this check. I blocked external scripts, including the remote history script, and intercepted navigation and analytics. I used local form responses. I did not verify real bookings, external event delivery or live form processing.

Both test runs lack the same private workspace and local fixtures. GitHub also reported five dependency alerts on the default branch, one high, three moderate and one low. I did not investigate those alerts.

Model: GPT-6 Codex

NEW tested at `abf11bd9d1a0ae355e806fabd197580f6c336dd4`

OLD tested at `99f36e3f22fb8869a890597a1b7ed90babda251f`

## 1. Menu links at normal text size | Pass on NEW

**Expected.** With the cookie prompt open, visitors can reach the first, middle and last links on Competitive Intel without closing the menu or moving the page.

**Observed.** I ran one touch sequence and one keyboard sequence per size per revision. Each checked Tools on this site, Terms and About, links 1, 6 and 11. I recorded trusted activation on the intended link and suppressed navigation during these checks. I sent touch start, move and end input through Chromium. Where the menu already fit, I also swiped inside it. Keyboard runs used Tab and Enter.

| Viewport | NEW touch | NEW keyboard | OLD touch | OLD keyboard |
| --- | --- | --- | --- | --- |
| 360 × 800 | 3/3 | 3/3 | 3/3 | 3/3 |
| 390 × 844 | 3/3 | 3/3 | 3/3 | 3/3 |
| 768 × 1024 | 3/3 | 3/3 | 3/3 | 3/3 |
| 844 × 390 | 3/3 | 3/3 | 3/3 | 1/3 |
| 667 × 375 | 3/3 | 3/3 | 0/3 | 1/3 |

Counts show confirmed activations. Each sequence stopped at its first obscured target. OLD started the panel at the bottom of both short viewports. The 844 touch sequence moved the document 404 pixels. NEW reached all 30 targets with zero document displacement. Tab out closed the menu in all five NEW keyboard runs.

## 2. Center taps after opening the menu | Fail

**Expected.** Every booking link and main action receives one tap at its center, including while the cookie question is open.

**Observed.** On NEW I tested 17 pages at the five sizes, once each with consent unanswered, accepted and declined. Each combination of size and consent covered 21 booking links and 112 other actions across those pages, including result controls. I opened the menu before each target, centered it with `scrollIntoView`, tapped the center of its bounding rectangle and captured the trusted click before the action ran.

Of 1,995 taps, 1,989 reached their targets. All 1,680 other actions and 309 of 315 booking taps passed. The menu closed on all 1,893 document movements. The other 102 targets needed no movement. No menu intercepted a miss. The [tap notes](CHECK-73-targets.csv) give all 255 page, size and consent combinations.

**High, existing.** On Connect at 360 × 800 and 844 × 390 the direct booking link wraps across two lines. Its center falls between the fragments. A visitor tapping near (174, 438) or (422, 233) hits the paragraph and nothing opens. This happened in all three consent states at both sizes. A separate check with the menu closed reproduced both misses on each revision, with the other three sizes passing on each. The booking target should have a continuous clickable center. See `public/connect/index.html:343` and `public/assets/helix-look.css:918`. The new layout rule covers Calendly links only.

## 3. Scrolling, focus, orientation and fallbacks | Fail

**Expected.** Menu use should keep the page steady and focus visible. Deliberate page scrolling should clear the menu. Incidental movement, rotation, enlarged text and history navigation should preserve access. Booking links should remain reachable without JavaScript.

**Observed.** I checked each behavior once at each of the five sizes on NEW. I compared scrolling, rotation, Escape, text size and scripting against OLD. I repeated the 667 rotation, Escape and outside swipe in fresh pages after an OLD focus test left the toggle offscreen.

* **Medium, new.** Scrolling the document by one CSS pixel closed the menu in 5/5 NEW runs. With the first link focused, a two pixel wheel movement closed it, moved focus to the body and sent the next Tab outside in 5/5. OLD kept the menu open and focus on the link in 5/5. Incidental movement should preserve the active menu. If dismissal is necessary, focus should return to the toggle. See `public/assets/look.js:12–25`, especially the unconditional position change check on line 21.
* **High, enlarged text.** I repeated both input sequences at 200% text on each revision. NEW passed all 18 portrait activations. At 844 × 390 and 667 × 375, touch reached the first two targets but About stayed behind the cookie prompt even at maximum panel scroll. Its center sat at y 255 and 256 while the prompt began at y 245 and 230 respectively. Tab also put Terms behind the prompt. In two additional keyboard runs Enter activated all three links despite obscured focus. Declining cookies exposed About in both retests. OLD also failed both landscape sequences. Every link should fit above the actual prompt or scroll clear of it without a consent decision. See `public/assets/helix.css:152–156` for the fixed 104 pixel allowance and `public/assets/helix-look.css:474–484` for the banner.
* **Medium, existing without scripts.** With JavaScript off, open the menu on Competitive Intel and center the booking link. At 360 and 390 the sticky menu took the center hit on both revisions. The other three NEW sizes cleared the target. Visitors should be able to scroll the panel away without manually closing it. See `public/assets/helix.css:86`, `public/assets/helix.css:119` and the script dependent dismissal at `public/assets/look.js:21`.
* **Low, existing.** Escape left the menu open in 5/5 on each revision. A keyboard user should be able to dismiss it and return to Menu. The disclosure at `public/tools/competitive-intel/index.html:328` has no Escape handling in `public/assets/look.js:12–25`.
* **Passed.** No opening jump occurred on NEW. Outside swipes dismissed the panel in 5/5. All five viewport swaps and reversals preserved open state and page position. At 1024 pixels wide the desktop header replaced the mobile control until the swap back. In five separate NEW runs, tapping Connect, going Back and then Forward restored the right pages with menus closed and no jump on return.

## 4. Booking events | Fail

**Expected.** One successful booking tap produces one booking event.

**Observed.** At 390 × 844 after accepting cookies, I tapped each of the two destination types once per revision. I counted navigation attempts and checked both the data layer and the intercepted analytics request for 12 seconds. On both revisions Competitive Intel produced one Calendly navigation and one `generate_lead` event. Connect produced one direct booking navigation and zero events. No duplicates appeared.

**Medium, existing.** A visitor follows the direct booking link successfully but that action goes uncounted. The direct booking path should emit one event. The classifier in `public/assets/analytics.js:65–70` omits the `/book/` path used in `public/connect/index.html:343`.

## 5. Closed menu screenshots | Fail

**Expected.** Identical pixels on OLD and NEW with the menu closed.

**Observed.** I compared one pair per page and width, with reduced motion and consent unanswered. All six initial viewports matched at 390 × 844 or 1366 × 768. Only two full pages matched. Counts include rows present in only one image.

| Page | Width | OLD height | NEW height | Changed pixels | First changed y |
| --- | --- | --- | --- | --- | --- |
| Home | 390 | 12491 | 12511 | 370875 | 7948 |
| Home | 1366 | 8007 | 8007 | 2391 | 4618 |
| Competitive Intel | 390 | 14465 | 14485 | 621530 | 6962 |
| Competitive Intel | 1366 | 10509 | 10509 | 2391 | 5363 |
| Connect | 390 | 18313 | 18313 | 0 | None |
| Connect | 1366 | 12186 | 12186 | 0 | None |

**Low, new.** Scroll to the booking paragraph on Home or Competitive Intel. At 390 its height rises from 76.5 to 96.5 pixels, shifting content below by 20 pixels. At 1366 the link now occupies one fragment instead of two. The requested visual match would preserve wrapping and position. See `public/assets/helix-look.css:918`, `public/index.html:340` and `public/tools/competitive-intel/index.html:491`.

## 6. Test comparison by name | Pass for parity

**Expected.** No lost pass, new skip or weaker check.

**Observed.** I ran `node --test --test-reporter=tap` once per snapshot under Node 24.19.0. Each run reported 12,423 tests with 12,335 passes, 21 failures and 67 skips. Comparing each name, parent context, outcome and occurrence count found zero differences. The test tree, scripts, package manifest and lockfile are identical. Both test trees have Git ID `f2ddffe9ea654d8b128547937072a304aae6fe4f`.

The same 21 failures limit confidence in both runs. One requires a private workspace at `scripts/test-in-field.mjs:7–10`. Eighteen require missing local inputs at `tests/scale-paid-check-redteam.test.mjs:91`. Two require sibling data at `tests/scale-paid-check.test.mjs:521` and `tests/scale-paid-check.test.mjs:548`. No test was changed or bypassed.

DOES NOT HOLD
