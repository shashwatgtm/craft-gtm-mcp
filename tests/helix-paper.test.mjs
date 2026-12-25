import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { HELIX_RESULTS_HTML } from '../dist/helix-results-html.js';
import { WIDGET_HTML } from '../dist/widget-document.js';

const palette = new Set([
  '#fbf7f1', '#f3eadf', '#fffdf9', '#1d1416', '#5a4b4e',
  '#641220', '#4d0d18', '#eadfd6', '#e3d3ca', '#f6e1dd',
  '#c1121f', // signal, error and focus
  'rgba(29,20,22,.06)', // ink shadow
]);
const sky = new Set([
  '#f2c6bf', '#f8e1da', '#f3f0eb', '#d8e8ee',
  'rgba(176,52,44,.42)', 'rgba(60,38,34,.22)',
]);

function review(file, source) {
  const problems = new Set();
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/data:font\/woff2;base64,[\w+/=]+/g, '');
  for (const [font] of css.matchAll(/IBM\s*Plex\s*Mono|VT323|Archivo|Unbounded|monospace|Georgia|Arial|system-ui|Segoe UI|Times New Roman/gi)) {
    problems.add(font);
  }
  for (const [, value] of css.matchAll(/(?:font-family|--(?:serif|display))\s*:\s*([^;}]+)/gi)) {
    const families = value.replace(/["']/g, '').replace(/\s*!important/g, '').trim();
    if (!/^(?:inherit|var\(--[\w-]+\)|Fraunces(?:,\s*serif)?|Instrument Sans(?:,\s*sans-serif)?)$/i.test(families)) problems.add(families);
  }
  // Include JS canvas colours, injected styles and SVG presentation attributes.
  for (const match of css.matchAll(/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|lch|oklab|lab|color|color-mix|light-dark)\([^)]*\)/gi)) {
    const colour = match[0].replace(/\s/g, '').toLowerCase();
    if (palette.has(colour)) continue;
    const rule = css.slice(0, match.index).split('}').pop().split('{')[0];
    if (sky.has(colour) && /\.([\w-]*-)?hero\b/.test(rule)) continue;
    problems.add(match[0]);
  }
  // Named colours are not part of the palette. Permit layout and paint keywords.
  for (const [, value] of css.matchAll(/(?:\b(?:color|background|outline|border(?:-\w+)?|box-shadow|text-shadow|fill|stroke)\s*:\s*)([^;}]+)/gi)) {
    const words = value.replace(/(?:var|url|rgba?|calc)\([^)]*\)|#[\da-f]+|[-.\d]+(?:px|rem|em|%|pt|deg|vh|vw)?/gi, ' ');
    for (const [word] of words.matchAll(/[a-z][a-z-]*/gi)) {
      if (!/^(?:none|inherit|initial|unset|solid|dotted|dashed|double|thin|medium|thick|inset|transparent|currentcolor|important|var|left|right|top|bottom|center|at|to|linear-gradient|radial-gradient|repeating-linear-gradient|farthest-side|circle|ellipse|no-repeat|repeat|scroll|local|fixed|cover|contain|auto|sx|sy)$/i.test(word)) problems.add(word);
    }
  }
  return [...problems].map(issue => file + ' ' + issue);
}

test('Helix Paper covers all shipped styles, script colours and both generated views', () => {
  const problems = [];
  for (const file of readdirSync('public', { recursive: true })) {
    if (/\.(?:css|html|m?js)$/.test(file)) problems.push(...review(file, readFileSync('public/' + file, 'utf8')));
    if (/\.(woff2?|ttf|otf)$/.test(file) && !/^assets\/fonts\/(?:fraunces|instrumentsans)-(?:normal|italic)-latin\.woff2$/.test(file)) problems.push(file);
  }
  for (const [module, html] of [['helix-results-html', HELIX_RESULTS_HTML], ['widget-document', WIDGET_HTML]]) {
    problems.push(...review(module, html));
    const generated = readFileSync('src/' + module + '.ts', 'utf8');
    assert.ok(generated.includes(JSON.stringify(html)), module + ' source and dist must match');
  }
  assert.deepEqual(problems, []);
});
