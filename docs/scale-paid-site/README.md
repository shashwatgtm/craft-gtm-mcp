# Scale Paid Site release pair

The linked ChatGPT Site serves the form and bundles the shared CRAFT calculation route on its own origin. Version 7 was published from Site source commit `119158dfb0b0b4b81cc5598e89acbcfe5ec4dc2a`. Its form drops `acquisition_channel`, sends neither verification flag nor a worksheet count, and can label a passing keep test as a spending verdict. The draft route requires the paid evidence to recommend spending.

Apply [version-7-paid-evidence.patch](version-7-paid-evidence.patch) to the Site source checkout. The patch was checked against the three files served by version 7. Compare the checksum of each original before applying it.

| File | SHA256 |
| --- | --- |
| `app.mjs` | `1f83920414743b226824dd0918159641d16673c5779b697a60062e5e4d8687a0` |
| `index.html` | `3dc27890c9f8156049d68d3719c5fa1e79714faf439e75d16682b6477a011c49` |
| `upload.mjs` | `97e89e0a65bf9dcf5e2bd1787b0dbd278590cb803fbc5eb182ae14952aee65c8` |

From the Site source checkout, run `git apply --check` and `git apply` with the patch path. The form submits the parsed worksheet count, row acquisition channels and separate confirmations for paid acquisition cost and gross margin. It clears confirmations when the file or verified amount changes. It displays the route's decisions in the result and in the booking note. The route withholds spending guidance if any customer row is rejected. Blank decision lines appear as MISSING and the result retains the measured figures that can be calculated from the supplied inputs.

For the Value measure, give the recorded one time fee for every customer in the 12 month window base. Enter zero when no fee was charged. The decision value and ratio require complete one time fee evidence. The separate current fee scenario also requires a current monthly fee for each customer in that window. The browser check covers blank fees, a mix of recorded and missing fees, and explicit zeros across CSV and Excel uploads.

The form places the sample guidance beside the downloads. The Tools Hub build supplies both downloads. The Excel example contains one worksheet named `Customer list` and has the same customer rows as the CSV. Its SHA256 is `f386bead1dcd3bc8fdfdcfb17081d25a3ef9b0ba47ab170f7a88b589e2ac8d25`. The CSV SHA256 is `6aa8ec795ab1ab4bfe96de47b6aabd02150a1380b0520b5dac14672ca902a491`.

From this CRAFT checkout, run the browser check against the patched Site source after building the current profile.

```sh
HELIX_PROFILE=current WAVE_PAYLOAD=meta WIDGET_UI_DOMAIN=off npm run check:current-dist
node scripts/check-scale-paid-site-client.mjs /path/to/patched-site
```

The check uses Playwright with local fixtures and the real CRAFT route. Set `PLAYWRIGHT_MODULE` or `CHROMIUM_PATH` when using a separately installed Playwright or Chromium. The Site checkout needs its ExcelJS browser bundle under `node_modules` or `vendor`.

For the combined check, use the build in [Tools Hub #9](https://github.com/shashwatgtm/gtmhelix-tools-hub/pull/9). Place that checkout alongside `craft-gtm-mcp`, overlay the patched Site assets in its `scale-paid-site-20261110/site` directory, and build there with the locked dependencies. Pass the Worker build directory as the second argument to verify the actual served form and ExcelJS digest before running the browser cases.

```sh
node scripts/check-scale-paid-site-client.mjs /path/to/patched-site /path/to/hub/scale-paid-site-20261110/site/dist
```

From the Hub Site directory, run the download format and hidden worksheet checks with the patched upload module.

```sh
SCALE_PAID_V7_UPLOAD=/path/to/patched-site/upload.mjs npm test
```

Release the patched form, shared route and rebuilt ExcelJS in the same Site Worker after CI #18 and reconciliation with #17. Rebuild the fingerprint after any combined #19 or #21 changes. Use the current Site version as the rollback for the form and route together.

## Local verification on 12 December 2026

The managed Site version 7 source at `119158df` matched all three original checksums above. After applying the form patch, I combined those files with Tools Hub #9 at `347c72d` and the shared route at `02a965a`. The locked Worker build passed all eight upload tests. The browser check passed for the served form and ExcelJS digest, paid evidence flags, rejected rows, a hidden second worksheet, separate fee scenarios, missing fees versus zero, and quick payback. These checks ran locally. The hosted Site was unchanged.

Apply the patch at the root of a clean Site checkout before copying the files into Tools Hub. Git can skip the paths when run inside a nested directory. Check that the patched upload module exports `readCustomerUpload` and that the form sends both verification flags before building. Keep the patched form, route, sample and locked ExcelJS together. Recheck the source hashes if the Site has moved beyond version 7.
