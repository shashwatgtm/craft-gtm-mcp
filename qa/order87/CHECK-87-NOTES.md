# Order 98 test notes

## Revisions and environment

| Role | Commit |
| --- | --- |
| BEFORE, picture and height reference | `99f36e3f22fb8869a890597a1b7ed90babda251f` |
| OLD, behavior and suite reference | `abf11bd9d1a0ae355e806fabd197580f6c336dd4` |
| NEW, checked work | `4cce52521b512cf7ab89ff93768717283ca6e8f3` |

I wrote a local harness for the eight rules before opening the supplied checks. I used the site markup to select targets. Follow up runs added timing traces, waits for settled navigation, direct coordinate taps to avoid locator scrolling, and coverage of hidden result links. The findings use completed runs with explicit state checks. I reviewed the supplied scripts for portability and used my own runs for the counts.

Linux, Playwright for Python 1.62.0 and Chromium 154.0.8037.57. Mobile viewport with touch, service workers blocked. Local files supplied by route interception. Other resources blocked, external navigations recorded and fulfilled with an empty 204. Reduced motion for the main matrix. Normal motion for the two Page Down trials. Page sizes are CSS pixels.

## Reproduce rule 2

Run this Python snippet from a checkout root with the same browser and Playwright available. The timing depends on scheduling. Look for a second keydown while open before the first scrollend. A trial where the first scroll has finished is a control.

```python
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

root = Path("public").resolve()
host = "craft-gtm.gtmhelix.com"

def serve(route):
    u = urlsplit(route.request.url)
    f = root / unquote(u.path).lstrip("/")
    if f.is_dir():
        f = f / "index.html"
    if (u.hostname == host and not u.path.startswith("/assets/ga/")
            and f.resolve().is_relative_to(root) and f.is_file()):
        return route.fulfill(path=f)
    return route.abort()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=[
        "--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"])
    p = b.new_page(viewport={"width": 360, "height": 800}, is_mobile=True,
                   has_touch=True, service_workers="block", reduced_motion="no-preference")
    p.context.route("**/*", serve)
    p.goto("https://" + host + "/", wait_until="domcontentloaded")
    p.evaluate("document.fonts.ready")
    p.evaluate("""() => {
        window.m = document.querySelector('.hx9-menu')
        window.trace = []
        for (const t of ['keydown','toggle','scrollend'])
            document.addEventListener(t, e => trace.push([e.key || t, scrollY, m.open]), true)
    }""")
    for i in range(6):
        p.evaluate("() => {m.open=false; scrollTo({top:0,behavior:'instant'}); document.activeElement.blur()}")
        p.wait_for_timeout(90)
        p.locator(".hx9-menu summary").focus()
        p.wait_for_timeout(100)
        p.evaluate("trace.length=0")
        p.keyboard.press("PageDown")
        if i < 5:
            p.wait_for_function("scrollY>0", polling=5)
        else:
            p.wait_for_timeout(650)
        p.keyboard.press("Enter")
        p.keyboard.press("PageDown")
        p.wait_for_timeout(720)
        print(i, p.evaluate("[trace,scrollY,m.open,document.activeElement.tagName]"))
    b.close()
```

One observed NEW trace, with the scroll position at each event, follows.

| Event | Position | Open |
| --- | ---: | --- |
| Page Down | 0 | no |
| Enter | 49 | no |
| toggle | 124 | yes |
| Page Down | 228 | yes |
| scrollend | 1266 | yes |

I ran the snippet as printed on NEW. All five rapid trials ended open at 1266 with focus on summary. The delayed control ended closed at 1266. In the earlier trace above, Menu still had focus. The one key control ended at 633. With a pause before Enter the extra key closed the menu. The second input adds more than the allowance even after excluding the first key's entire travel. OLD at `public/assets/look.js` line 21 dismissed on any changed page position.

In a separate portrait sweep, one Page Down then Enter left NEW open in nine of nine trials. Adding another Page Down left NEW open six times out of nine. Five of those six reached twice the ordinary one key distance. One ended at the first destination and is inconclusive. OLD ended closed on all nine two key trials. Use event order and distance to judge overlap.

On the home page I also started a smooth scroll to 300, opened on the first scroll event and added a Page Down or a wheel input in each of five viewports per revision. NEW stayed open in all five key trials. Three reached 906, 685 and 867 respectively, well beyond the original destination. The two low screens did not exceed 300. The five wheel trials all ended at 300 on NEW, with three menus open. They do not establish extra movement. OLD closed in all ten trials.

For the synthetic observer check, call `summary.click()` and an instant scroll to 90 in one evaluation at the top. Compare with a call that schedules the scroll in `queueMicrotask` after the click. The latter gives the observer time to read zero.

## Matrix and measurement

Each of the three routes in the report used every row below on OLD and NEW. For the last column I compared closed BEFORE and NEW images with identical fonts and consent state, counting nonzero pixels after converting the absolute RGB difference to luminance. Counts repeated across the three pages.

| Viewport | Page Down from rest | Turn to | Changed pixels per page |
| --- | ---: | --- | ---: |
| 360 × 800 | 633 | 800 × 360 | 5 |
| 390 × 844 | 672 | 844 × 390 | 5 |
| 768 × 1024 | 829 | 1024 × 768 | 1578 |
| 844 × 390 | 274 | 390 × 844 | 1566 |
| 667 × 375 | 261 | 375 × 667 | 1583 |

- Send native touch start, eight moves and end inside the panel in each direction. Compare page position and open state after settling. For the extra double text pass, set sizes before opening, place the panel at either scroll limit and swipe outward. Start the page at 370 on tall screens and zero on low screens.
- For downward checks focus the first link. Move the document to 35, 80 and 81, recording focus and position each time. For upward checks use a direct tap on the sticky Menu at 370 and move to 300, 290 and 289. For the smooth test open on the first scroll event to 420, wait for rest, then move to 500 and 501.
- Test Escape from the first link, Tab from the last link and direct focus to the logo. Rotate by swapping viewport dimensions twice with the last link focused. Check the focused element at its center and whether the panel is both open and visible. Declining removes the focused cookie control and leaves focus on the document on both versions. The history trip uses the FAQ link.
- Double each computed text size from the unscaled values. Center each link by scrolling the panel only. Check the text rectangles against the panel, viewport and consent prompt and hit test the midpoint. Separately double just header and prompt text and capture the 11 trusted tap targets, then the 11 keyboard activations. Suppress navigation during this sequence.
- Disable JavaScript at context creation. Open native details, verify the panel is visible, scroll by viewport height plus 250 and verify it is off screen.

## Booking inventory and observations

Count anchors in every local HTML file. Home, connect and the segment and seat cut check each have one. Nine other tool pages each have two, including one in the result. Reveal result ancestors and expand enclosing details for the test. Decline consent. For each link scroll it to the viewport center, tap the bounding rectangle midpoint and compare the navigation URL with the anchor. Record both local event calls. Complete the analytics callback in a microtask, then repeat NEW without calling it and wait 810 ms for the 600 ms fallback.

The 41 wrapped instances on NEW include the direct booking at 360 and 844. Measure parent offset height at normal text and with computed font sizes doubled on the parent and its descendants. All 210 paired readings matched BEFORE. At normal text compared with OLD, 93 parents shrank by 20 pixels, two by 47 and ten stayed unchanged.

## What to add to the recipe

- Pin Node, Playwright, pngjs and browser setup. Document the local installation and a command that regenerates and verifies the four asset references on the destination site. Distinguish the BEFORE tree passed as `OLD_PUBLIC` from OLD in this review.
- Map the `.hx-look` guard, header, focusable `.hx9-logo`, native `.hx9-menu` details, summary, nav, last link and `#hx-consent`. Include the 900 px breakpoint, 500 px height rule and scriptless alternative. See `public/assets/helix.css` lines 110 to 124, 138, 148 and 154 to 163 and `public/assets/look.js` lines 8 to 58.
- Carry both booking paths in `public/assets/helix-look.css` lines 916 to 935, the independent fallback in `public/assets/look.js` lines 60 to 71 and the direct URL handling in `public/assets/analytics.js` lines 66 to 71. Specify the event names and one navigation with either callback timing.
- Replace the localhost routing, tool and connect fixtures, consent selectors and result reveal steps for each site. Require all sizes and links, interrupted scroll tests and a visual decision on wrapping. The supplied comparison logs pixel spans and samples only two sizes.

## Test suite comparison

Node v24.19.0 and npm 11.9.0. Separate installations with lifecycle scripts disabled. Ran `npm test` once per tree with IP sockets blocked. Parse each result before the failure recap, remove timing and skip annotations and count each (display name, outcome) pair with multiplicity. Reconcile totals against the runner summary. Both logs had the same 12,423 results in the same order, with 12,385 distinct display names. The SHA256 of the sorted result pairs was `5e7cc43f0a3ab2bde829f87912469847bc80072154f61a5b4bd47588f63cf336` in both. For this check I used the Node reporter symbols as outcomes and Python `json.dumps(sorted(pairs), ensure_ascii=False, separators=(",", ":")).encode()` for the bytes.

The private gate is in `scripts/test-in-field.mjs` lines 7 to 10. The other missing fixture reads are in `tests/scale-paid-check-redteam.test.mjs` lines 93 to 95 and `tests/scale-paid-check.test.mjs` lines 531 and 549. These are limits on verification, with no demonstrated visitor effect.
