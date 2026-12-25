import assert from 'node:assert/strict';

import {readFileSync} from 'node:fs';

// Keep the archived live metadata. Pin the reviewed QA8, QA23 and QA26
// descriptions and input schemas to the shared release fixture.
const definitions = JSON.parse(readFileSync(new URL('./fixtures/release-production-tools.json', import.meta.url))).tools_list.tools;

const additionalTitles = {
  launch_commander: 'Launch Commander',
  competitive_intel: 'Competitive Intel',
};
export const resultsViewUri = 'ui://helix/results/v1.html';

export function withAdditionalResultsViews(tools, profile = 'current') {
  return tools.map(live => {
    const {description, inputSchema} = definitions.find(t => t.name === live.name);
    const tool = {...live, description, inputSchema};
    if (!Object.hasOwn(additionalTitles, tool.name)) return tool;
    if (profile === 'wave' && tool.name === 'launch_commander') return tool;
    return {
      ...tool,
      _meta: {
        ...tool._meta,
        ui: { ...tool._meta?.ui, resourceUri: resultsViewUri },
        'openai/outputTemplate': resultsViewUri,
      },
    };
  });
}

export function withoutAdditionalResultsProjection(name, response) {
  if (!Object.hasOwn(additionalTitles, name)) return response;
  const text = response.content.filter(item => item.type === 'text').map(item => item.text).join('\n');
  if (response.isError || !text.trim()) {
    assert.ok(!Object.hasOwn(response._meta ?? {}, 'helixResults'), name);
    return response;
  }
  assert.deepEqual(response._meta?.helixResults, {
    version: 2,
    tool: name,
    title: additionalTitles[name],
    text,
  }, name);
  // Keep the position of any pre-existing metadata and the order of its keys for byte comparisons.
  const original = { ...response, _meta: { ...response._meta } };
  delete original._meta.helixResults;
  if (Object.keys(original._meta).length === 0) delete original._meta;
  return original;
}
