import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { parseHTML } from 'linkedom';

// Keep input dates and row identifiers meaningful. Normalize only generated
// transport identifiers, resource hashes and timestamps.
function normalize(text) {
  return text.replace(/\r\n/g, '\n')
    .replace(/helix-wave3-[0-9a-f]{12}/g, 'helix-wave3-BUILD')
    .replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, 'UUID')
    .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z/g, 'TIMESTAMP')
    .replace(/[ \t]+$/gm, '').trimEnd() + '\n';
}

export function snapshot(file, actual) {
  const url = new URL('./snapshots/' + file + '.txt', import.meta.url);
  const value = normalize(actual);
  if (process.env.CRAFT_UPDATE_SNAPSHOTS === '1') writeFileSync(url, value);
  const expected = readFileSync(url, 'utf8');
  const compare = output => assert.equal(output, expected, file + ' renderer changed');
  compare(value);
  assert.throws(() => compare(value.slice(1)), /renderer changed/);
}

export async function render(client, tool, result) {
  const uri = tool._meta.ui.resourceUri;
  assert.equal(tool._meta['openai/outputTemplate'], uri);
  const { contents: [resource] } = await client.readResource({ uri });
  assert.equal(resource.uri, uri);
  assert.equal(resource.mimeType, 'text/html;profile=mcp-app');
  const html = resource.text;
  const { window, document } = parseHTML(html);
  window.parent = window;
  window.openai = { toolResponseMetadata: result._meta, toolOutput: result.structuredContent };
  runInNewContext(/<script>([\s\S]+)<\/script>/.exec(html)[1], {
    window, document, setTimeout, clearTimeout,
  }, { timeout: 3000 });
  const wave = Boolean(tool.outputSchema);
  const root = document.querySelector(wave ? '#sections' : '#result');
  const full = document.querySelector('#full');
  assert.ok(root.querySelector('section'));
  assert.ok(root.textContent.length > 100 && full.textContent.length > 100);
  if (!wave) assert.equal(full.textContent, result.content[0].text);
  for (const node of [root, full]) assert.equal(node.querySelector('script, iframe, img, [onerror]'), null);
  const ids = wave ? ['title', 'sections', 'viewer-controls', 'full'] : ['title', 'result', 'controls', 'full-panel'];
  return ids.map(id => document.getElementById(id).outerHTML).join('\n').replace(/></g, '>\n<');
}
