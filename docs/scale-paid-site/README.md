# Scale Paid form and calculation route

Keep the form, upload reader, spreadsheet library, samples and route together. The older form discards acquisition channels and sends no separate confirmations for paid acquisition cost or gross margin. The new route requires both confirmations and a paid channel for every row before it can suggest spending. A rejected row blocks spending guidance.

For the value decision, supply each one time fee in the window. Enter zero only if there was no fee. The separate current fee scenario needs a current monthly fee for every customer in the window. Blank fees stay unknown.

## Check the form

The [form patch](version-7-paid-evidence.patch) targets version 7 at `119158df`. Compare the original files after converting line endings to LF. If any digest differs, reconcile the form changes before applying the patch.

| File | SHA256 |
| --- | --- |
| `app.mjs` | `1f83920414743b226824dd0918159641d16673c5779b697a60062e5e4d8687a0` |
| `index.html` | `3dc27890c9f8156049d68d3719c5fa1e79714faf439e75d16682b6477a011c49` |
| `upload.mjs` | `97e89e0a65bf9dcf5e2bd1787b0dbd278590cb803fbc5eb182ae14952aee65c8` |

From the root of a clean local form copy, run `git apply --check` and then `git apply` with the patch path. Check that the upload module exports `readCustomerUpload` and that the form sends both verification flags, acquisition channels and the worksheet count.

## Verify the combined Worker locally

Use the Tools Hub request 9 files at `347c72d` under `scale-paid-site-20261110/site`. Overlay the three patched files there. Keep its matching CSV and single worksheet sample, locked ExcelJS 4.4.0 and UUID 11.1.1. Use the browser library built from the locked sources.

The Hub bundler expects a source build. For this runtime, use a local copy of the bundler with a syntax check in place of the source build. Point its calculation input hashes to `dist/scale-paid-check.js`, `dist/scale-paid-site.js`, `dist/missing-input.js` and `netlify/functions/scale-paid-site.mjs`. Bundle the shared handler directly. The connector needs no source build.

From the local Hub Site folder, run the upload suite with the patched reader. Then run the browser check from this repository using the combined Worker.

```sh
SCALE_PAID_V7_UPLOAD="$PWD/upload.mjs" npm test
```

```sh
node scripts/check-scale-paid-site-client.mjs /path/to/patched/site /path/to/patched/site/dist
```

Set `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` if those tools are installed separately. The check compares the served files and library digest, then exercises the upload and decision rules using local browser requests.
