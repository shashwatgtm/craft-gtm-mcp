# Phone menu checks

## Porting this change

Keep the native details and summary. Copy the mobile header, panel and scriptless rules from `helix.css`, the menu block from `look.js` and the booking rule from `helix-look.css`. Remove the previous scroll dismissal and fixed cookie allowance. Include the direct booking URL in the existing analytics handler. Refresh the four asset hashes in the HTML. Check the header, menu, consent and booking selectors against the destination markup.

## Offline checks

Run from the repository root with Playwright and pngjs available to Node. Set CHROMIUM to the local browser executable if it differs from `/usr/bin/chromium`. Set OLD_PUBLIC to the public directory extracted from `99f36e3f22fb8869a890597a1b7ed90babda251f` and IMAGES to a local output directory.

```sh
node qa/order87/menu.cjs
node qa/order87/menu.cjs mutate
node qa/order87/targets.cjs "$OLD_PUBLIC"
node qa/order87/compare.cjs "$OLD_PUBLIC" "$IMAGES"
```

The first command checks all eight rules. The second changes one response in memory per rule and expects the corresponding check to fail. The third taps controls after moving more than 80 pixels and checks booking paragraph heights against OLD. The last checks booking events and compares full page pixels. The fixtures serve local files and intercept external requests. Consent labels are open, a for accept and d for decline. Without JavaScript the consent prompt cannot appear.
