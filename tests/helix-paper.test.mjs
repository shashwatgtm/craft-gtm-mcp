import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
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
  const css = source
    // Numeric HTML entities in the Wave decoder, including the pipe character.
    .replace(/(?<=[&|])#\d+(?=[|;)])|"#\d+"(?=:\s*")/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/data:font\/woff2;base64,[\w+/=]+/g, '')
    .replace(/\bstyle=["']([^>]+?)["'](?=\s|>)/gi, '{$1}')
    .replace(/\b(fill|stroke|color|font-family)=["']([^"']+)["']/gi, '{$1:$2}');
  for (const [font] of css.matchAll(/\b(?:IBM\s*Plex\s*Mono|VT323|Archivo|Unbounded|monospace|Georgia|Arial|system-ui|Segoe UI|Times New Roman)\b/gi)) {
    problems.add(font);
  }
  for (const [, value] of css.matchAll(/(?:font-family|--(?:serif|display))\s*:\s*([^;}]+)/gi)) {
    const families = value.replace(/["']/g, '').replace(/\s*!important/g, '').trim();
    if (!/^(?:inherit|var\(--[\w-]+\)|Fraunces(?:,\s*serif)?|Instrument Sans(?:,\s*sans-serif)?)$/i.test(families)) problems.add(families);
  }
  for (const [, value] of css.matchAll(/\bfont\s*:\s*([^;{}]+)/gi)) {
    // Strip the size and line height from a shorthand declaration.
    const family = value.slice(value.lastIndexOf('/') + 1).replace(/^[.\d]+\s+/, '').replace(/["']/g, '').trim();
    if (!/^(?:inherit|var\(--(?:serif|display)\)|Fraunces,\s*serif|Instrument Sans,\s*sans-serif)$/i.test(family)) problems.add(value);
  }
  // Include JS canvas colours, injected styles and SVG presentation attributes.
  for (const match of css.matchAll(/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|lch|oklab|lab|color|color-mix|light-dark)\([^)]*\)/gi)) {
    const colour = match[0].replace(/\s/g, '').toLowerCase();
    if (palette.has(colour)) continue;
    const rule = css.slice(css.lastIndexOf('}', match.index) + 1, css.lastIndexOf('{', match.index));
    if (sky.has(colour) && rule.split(',').every(selector => /\.(?:hx-)?hero(?:\s|$|:)/.test(selector))) continue;
    problems.add(match[0]);
  }
  // Named colours are not part of the palette. Permit layout and paint keywords.
  for (const [, value] of css.matchAll(/(?:\b(?:color|background(?:-image)?|outline|border(?:-(?:left|right|top|bottom))?|box-shadow|text-shadow|fill|stroke)\s*:\s*)([^;{}]+)(?=[;}]|$)/gi)) {
    const words = value.replace(/(?:var|url|rgba?|calc)\([^)]*\)|#[\da-f]+|-?[.\d]+(?:px|rem|em|%|pt|deg|vh|vw|vmax)?/gi, ' ');
    for (const [word] of words.matchAll(/[a-z][a-z-]*/gi)) {
      if (!/^(?:none|inherit|initial|unset|solid|dotted|dashed|double|thin|medium|thick|inset|transparent|currentcolor|important|var|left|right|top|bottom|center|at|to|linear-gradient|radial-gradient|repeating-linear-gradient|farthest-side|circle|ellipse|no-repeat|repeat|scroll|local|fixed|cover|contain|auto)$/i.test(word)) problems.add(word);
    }
  }
  return [...problems].map(issue => file + ' ' + issue);
}

test('Helix Paper covers all shipped styles, script colours and both generated views', () => {
  const problems = [];
  const fontFiles = readdirSync('public/assets/fonts').filter(file => file.endsWith('.woff2'));
  const embedded = new Set(fontFiles.map(file => readFileSync(join('public/assets/fonts', file)).toString('base64')));
  for (const file of readdirSync('public', { recursive: true })) {
    if (/\.(?:css|html|m?js)$/.test(file)) problems.push(...review(file, readFileSync('public/' + file, 'utf8')));
    if (/\.(woff2?|ttf|otf)$/.test(file) && !/^assets\/fonts\/(?:fraunces|instrumentsans)-(?:normal|italic)-latin\.woff2$/.test(file)) problems.push(file);
  }
  for (const [module, html] of [['helix-results-html', HELIX_RESULTS_HTML], ['widget-document', WIDGET_HTML]]) {
    problems.push(...review(module, html));
    for (const file of [`src/${module}.ts`, `dist/${module}.d.ts`]) {
      const literal = /export (?:declare )?const \w+ = (".*");/.exec(readFileSync(file, 'utf8'));
      assert.ok(literal && JSON.parse(literal[1]) === html, file + ' must match the runtime HTML');
    }
    const fonts = [...html.matchAll(/data:font\/woff2;base64,([\w+/=]+)/g)];
    assert.ok(fonts.length >= 2 && fonts.every(([, bytes]) => embedded.has(bytes)), module + ' uses repository fonts');
  }
  assert.deepEqual(problems, []);
});
