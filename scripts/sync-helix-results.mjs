// Refreshes the local results template from the reviewed Helix results widget build.
// Ordinary builds use the checked in template and need no external files.
// Usage: node scripts/sync-helix-results.mjs <gtmhelix-tools-hub checkout>/lane-f/widgets/dist/results.html
// The file must be byte identical to the reviewed build (sha256 below); any other file is refused.
// 13 Nov 2026: the pin is the Helix Paper build (connA-20261113/helixpaper/make_results.mjs); rebuild the hub view to match before syncing.
// Check out the hub with core.autocrlf=false: CRLF line ends change the file and break its CSP hashes.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildWidgets } from './build-widgets.mjs';
export const RESULTS_SHA256 = '0077f6f3d1893e43de31495af67fe38f51f7cb2d450ca00ef1ba88aae23126c4';
const source = process.argv[2];
if (!source) throw new Error('Supply the path to lane-f/widgets/dist/results.html');
const html = readFileSync(source, 'utf8');
const digest = createHash('sha256').update(html, 'utf8').digest('hex');
if (digest !== RESULTS_SHA256) throw new Error(`results.html sha256 ${digest} differs from the reviewed build ${RESULTS_SHA256}`);

// Tools without a specialized view display the server's sections in order.
const script = /<script>([\s\S]+)<\/script>/.exec(html)[1];
const updatedScript = script
  .replace("!['account_prioritization','pmf_scorecard','content_repurposer'].includes(view.tool)", "typeof view.tool!=='string'||typeof view.title!=='string'")
  .replace(
    "({account_prioritization:account,pmf_scorecard:pmf,content_repurposer:content})[view.tool]();",
    "const renderers={account_prioritization:account,pmf_scorecard:pmf,content_repurposer:content};" +
    "const specialized=Object.hasOwn(renderers,view.tool);$('role-controls').hidden=!specialized;" +
    "if(specialized)renderers[view.tool]();" +
    "else for(const s of data.sections)$('result').append(section(s));",
  );
const scriptHash = value => createHash('sha256').update(value, 'utf8').digest('base64');
const result = html.replace('<head>', '<head><meta name="googlebot-news" content="noindex">')
  .replace('<section id="controls" hidden>', '<section id="controls" hidden><div id="role-controls">')
  .replace('<button id="copy"', '</div><button id="copy"')
  .replace(`<script>${script}</script>`, () => `<script>${updatedScript}</script>`)
  .replace(`script-src 'sha256-${scriptHash(script)}'`, `script-src 'sha256-${scriptHash(updatedScript)}'`);

// Keep the verified script and its CSP pin. The local build owns the style hash.
const template = result
  .replace('<header><p>Helix GTM Consulting</p>', '<header>{{siteBar}}')
  .replace(/style-src 'sha256-[^']+'/, "style-src 'sha256-{{styleHash}}'")
  .replace(/<style>[\s\S]+?<\/style>/, '<style>{{style}}</style>');
writeFileSync(new URL('widgets/results.html', import.meta.url), template);
buildWidgets();
console.log('Wrote src/helix-results-html.ts from', digest);
