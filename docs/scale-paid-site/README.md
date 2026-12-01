# Scale Paid Site release pair

The linked ChatGPT Site serves the form and bundles the shared CRAFT calculation route on its own origin. Version 7 was published from Site source commit `119158dfb0b0b4b81cc5598e89acbcfe5ec4dc2a`. Its form drops `acquisition_channel`, sends neither verification flag nor a worksheet count, and can label a passing keep test as a spending verdict. The draft route requires the paid evidence to recommend spending.

Apply [version-7-paid-evidence.patch](version-7-paid-evidence.patch) to the Site source checkout. The patch was checked against the three files served by version 7. Compare the checksum of each original before applying it.

| File | SHA256 |
| --- | --- |
| `app.mjs` | `1f83920414743b226824dd0918159641d16673c5779b697a60062e5e4d8687a0` |
| `index.html` | `3dc27890c9f8156049d68d3719c5fa1e79714faf439e75d16682b6477a011c49` |
| `upload.mjs` | `97e89e0a65bf9dcf5e2bd1787b0dbd278590cb803fbc5eb182ae14952aee65c8` |

From the Site source checkout, run `git apply --check` and `git apply` with the patch path. The form submits the parsed worksheet count, row acquisition channels and separate confirmations for paid acquisition cost and gross margin. It clears confirmations when the file or verified amount changes. It displays the route's decisions in the result and in the booking note.

From this CRAFT checkout, run the browser check against the patched Site source after building the current profile.

```sh
HELIX_PROFILE=current WAVE_PAYLOAD=meta WIDGET_UI_DOMAIN=off npm run check:current-dist
node scripts/check-scale-paid-site-client.mjs /path/to/patched-site
```

The check uses Playwright with local fixtures and the real CRAFT route. Set `PLAYWRIGHT_MODULE` or `CHROMIUM_PATH` when using a separately installed Playwright or Chromium. The Site checkout needs its ExcelJS browser bundle under `node_modules` or `vendor`.

Release the patched form and shared route in the same Site Worker. Recheck the pair after CI #18 and after reconciling #17's overlapping Scale Paid files and #19 and #21's build fingerprint. Use the current Site version as the rollback for the form and route together.
