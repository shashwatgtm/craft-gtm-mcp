# Function zips rebuild for the edge fix (T-339)

## Source
- Commit: `235b070ae7a2f847973e7fd2e2add5d50e339059` (from `origin/claude/connector-edge-scope-20261225`)
- `git diff e8a691d3db21..235b070ae7a2` touches only `netlify/edge-functions/assistant-launcher.js` (5 lines added, 1 removed). The functions and dist are unchanged from e8a691d3db21.

## Tools
- Node v24.24.0 (from /opt/node24), npm 11.21.3, `npm ci` from package-lock.json
- netlify-cli 27.5.2 (`npx -y netlify-cli@27.5.2 functions:build --src netlify/functions --functions <out>`), which bundles @netlify/zip-it-and-ship-it 15.5.1 and esbuild 0.28.1
- netlify.toml `[functions]`: directory `netlify/functions`, node_bundler `esbuild`. Nothing was deployed and no Netlify token was used.
- The manifest lists `bundler: "nft"`, runtimeVersion `nodejs24.x`, bootstrap 2.18.0 for all four functions.

## dist
`HELIX_PROFILE=current WAVE_PAYLOAD=meta WIDGET_UI_DOMAIN=off npm run build` left `git status` clean: the committed dist/ is current. The functions were built from the committed dist.

## Sizes and SHA-256 compared with live

| Function | Built bytes | Live bytes | Built SHA-256 | Live SHA-256 | Same as live |
|---|---|---|---|---|---|
| api | 1,971,767 | 1,971,767 | 7dfcc8438a3a6d0eb6c81743173543489b89b7384bfd12d9db4271bdd32c4649 | af7bc91eb191e7bf1117d670f91231d54b33239caf67e7ef39bea909c1deac76 | size yes, hash no |
| mcp | 1,977,652 | 1,977,652 | 6513fb1eda3b82d29c4bd67e4dc544728d3d3ce1db7a61bd0e4af0afbef69fe5 | c201f97e37e5f28675db33d7e388a8dbc9b733a6840322d28643d50dd429c225 | size yes, hash no |
| scale-paid-site | 533,739 | 533,739 | 76f0524f1e6861651c2b050610e1a249c19e001b57f1ac6c751ec8909fced906 | 60b0ed2bba76a06984102d1e127f36273d07574e038dc2ff70803c5e96f0bc0d | size yes, hash no |
| usage-prune | 362,154 | 362,154 | b70c0f9074b9eca8854ebb2e37352ed9163d65d50291b24d9ef6c3643adcb6d4 | da71487bdecd8465fcbea602e0b500d4be970d3b1323e01304c1455131646aaf | size yes, hash no |

A second build from scratch gave the same four hashes, so the local build is reproducible.

### Zip entries
| Function | Entries | Uncompressed bytes | Main file |
|---|---|---|---|
| api | 424 | 6,418,672 | netlify/functions/api.mjs |
| mcp | 427 | 6,433,933 | netlify/functions/mcp.mjs (2,276,075 bytes) |
| scale-paid-site | 5 | 1,704,442 | scale-paid-site.mjs |
| usage-prune | 15 | 1,205,794 | netlify/functions/usage-prune.mjs |

scale-paid-site.zip: `___netlify-entry-point.mjs` 130, `___netlify-telemetry.mjs` 956,427, `___netlify-metadata.json` 42, `scale-paid-site.mjs` 574,548, `___netlify-bootstrap.mjs` 173,295.

usage-prune.zip: entry-point 144, telemetry 956,427, metadata 42, `netlify/functions/usage-prune.mjs` 1,427, @netlify/blobs (chunk-FWVYH726.js 12,069, main.cjs 31,179, main.js 18,581, package.json 2,125), @netlify/otel (main.cjs 1,858, main.js 755, package.json 3,797), @netlify/runtime-utils (main.cjs 1,947, main.js 844, package.json 1,304), bootstrap 173,295.

Every entry has timestamp 1980-01-01 00:00 and mode -rw-r--r--, and no entry has an extra field. The first entry is `___netlify-entry-point.mjs`. No absolute build path (/home/user) and no build-time stamp appears in the bundles.

### Likely cause of the hash difference
All four zips match live to the byte in size, so the compressed payloads are almost certainly the same. The difference is most likely in fixed-width zip header fields that do not change the size:
- the file mode or external attributes, which depend on the checkout umask on the deploying machine (for example 0664 against 0644),
- the order of entries in the archive or central directory (nft and the zip writer run concurrently), or
- the "version made by" or host-OS byte.
Timestamps are fixed at 1980 here; if the deploying CLI wrote real mtimes instead, that would also change the hash without changing the size. The live zips are not available here without a Netlify token, so this could not be checked entry by entry. No source was changed to force a match.

## Smoke test (Node v24.24.0, built zips unzipped, handlers imported and called with Request objects)
- mcp `initialize`: 200, application/json, 166 bytes, serverInfo craft-gtm-mcp 2.2.25, protocol 2025-06-18
- mcp `tools/list`: 200, 10 tools, 47,086 bytes
- api `POST /api/tools/pmf_scorecard` with the README's first documented example: product "Acme analytics platform", target_market `enterprise_saas`, current_metrics `MRR: $50K, Churn: 3%, NPS: 45, CAC: $500, LTV: $3000, Retention: 92%` (the README has no HTTP example, so this is the `current_metrics` example from the first tool's input table). Result: 200, ok true, title "PMF Scorecard", 5,749 characters of report text.
- Live https://craft-gtm.gtmhelix.com/mcp (2 calls): `initialize` returned 166 bytes and `tools/list` 47,086 bytes. Both bodies are byte-for-byte the same as the local ones (SHA-256 4d28a794…24f0 and fd9b91f8…ace3f).
