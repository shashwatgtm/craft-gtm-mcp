import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { HELIX_RESULTS_HTML } from '../dist/helix-results-html.js';
import { WIDGET_HTML } from '../dist/widget-document.js';

import { createHash } from 'node:crypto';
import { parseHTML } from 'linkedom';

// Official header from gtmhelix-main b53242a2. Only this literal rule may use white and the logo type.
const mark = '<span class="hx9-mark" aria-hidden="true">h</span>';
const markRule = '.hx9-mark { width: 40px; height: 40px; display: grid; place-items: center; background: var(--signal); color: #FFFFFF; font: italic 700 30px/1 Georgia, "DejaVu Serif", serif; padding-bottom: 3px; }';
const sha = data => createHash('sha256').update(data).digest('hex');
const noticePattern = /<details hidden><summary>Font notices<\/summary><pre>[\s\S]*?<\/pre><\/details>/;
const noticeDigest = markup => sha(parseHTML(markup).document.querySelector('pre').textContent);
const noticeHash = 'da1801631e95cdd2a678a85c847e112508ec7c636522b91265f4ce26b1c43181';

const palette = new Set([
  '#fbf7f1', '#f3eadf', '#fffdf9', '#1d1416', '#5a4b4e',
  '#641220', '#4d0d18', '#eadfd6', '#e3d3ca',
  '#c1121f', // signal, error and focus
]);
const sky = new Set([
  '#f2c6bf', '#f8e1da', '#f3f0eb', '#d8e8ee',
]);

function review(file, source) {
  const problems = new Set();
  const css = source
    .replace(markRule, '')
    // Ignore the historical credit only when its DOM text matches the release.
    .replace(noticePattern, n => noticeDigest(n) === noticeHash ? '' : n)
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
    // Only a shadow can use the ink token at six percent opacity.
    if (colour === 'rgba(29,20,22,.06)' &&
        /(?:box-shadow|--shadow)\s*:[^;{}]*$/i.test(css.slice(0, match.index))) continue;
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

test('M2 preserves the four hero stops and rejects unapproved dots and label fills', () => {
  for (const path of ['public/assets/helix.css', 'public/assets/segment-check-page.css']) {
    const css = read(path);
    assert.match(css, /linear-gradient\([^)]*#F2C6BF[^)]*#F8E1DA[^)]*#F3F0EB[^)]*#D8E8EE/);
    assert.match(css, /radial-gradient\((?:circle,\s*)?var\(--ox\)/);
    assert.match(css, /radial-gradient\((?:circle,\s*)?var\(--ink\)/);
  }
  for (const value of ['rgba(176,52,44,.42)', 'rgba(60,38,34,.22)', '#F6E1DD', 'rgba(29,20,22,.06)']) {
    assert.deepEqual(review('probe', `.hero::before { background: ${value}; }`), ['probe ' + value]);
  }
  assert.deepEqual(review('probe', '.chip { background: #F6E1DD; }'), ['probe #F6E1DD']);
});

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

const read = path => readFileSync(path, 'utf8');
const views = [HELIX_RESULTS_HTML, WIDGET_HTML];

test('B1 official h in every page header and footer at both sizes', () => {
  const css = read('public/assets/helix.css');
  assert.ok(css.includes(markRule));
  assert.match(css, /@media \(max-width: 900px\) \{[^@]*?\.hx9-mark \{ width: 34px; height: 34px; font-size: 26px; \}/);
  assert.ok(css.includes('--signal: #C1121F;'));
  assert.ok(read('public/assets/helix-look.css').includes('.hx-look .hx9-mark { border-radius: 9px; }'));
  for (const path of readdirSync('public', {recursive:true}).filter(p => p.endsWith('.html'))) {
    const page = read('public/' + path);
    const { document } = parseHTML(page);
    for (const selector of ['header.hx9-gh', 'footer.hx-footer']) {
      const area = document.querySelector(selector);
      assert.ok(area?.innerHTML.includes(mark), path + ' ' + selector);
    }
    assert.equal(page.split(mark).length, 3, path);
  }
});

test('B1 official favicon bytes from tools hub 0aaaf573 and main b53242a2', () => {
  for (const [file, digest] of Object.entries({
    'favicon.svg': '43403cc661d58cf12ec4c8bdfbf1a1f2aa8999b0cdfcb42f2cee04568a43c27b',
    'favicon.ico': '51ca84ab6f66054702c28be90735bdf86e26c1a74dbbc10a9defb67cbaced28e',
    'apple-touch-icon.png': 'd1caed5a0aaa89087377c923a117a8c68733725ddffe2cd2652bb4d8a3e820d3',
  })) assert.equal(sha(readFileSync('public/' + file)), digest, file);
});

test('B2 both generated headers use the official h, plain site links and one contact action', () => {
  for (const html of views) {
    const header = html.match(/<header>[\s\S]*?<\/header>/)[0];
    assert.equal(header.split(mark).length, 2);
    assert.ok(html.includes(markRule) && html.includes('.hx9-mark { border-radius: 9px; }'));
    assert.ok(html.includes('--signal: #C1121F;'));
    assert.match(html, /@media \(max-width: 900px\) \{\s*\.hx9-mark \{ width: 34px; height: 34px; font-size: 26px; \}/);
    assert.match(header, /<nav[^>]*>.*>All tools<\/a>.*>Guides<\/a><\/nav>/);
    assert.deepEqual([...header.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [
      'https://tools.gtmhelix.com/tools/', 'https://gtmhelix.com/guides/', 'https://gtmhelix.com/lets-get-started/',
    ]);
    assert.equal(header.split('Work with Shashwat').length, 2);
    assert.equal(header.split('class="contact"').length, 2);
  }
});

test('B3 original Wave footer notice is intact and both styles embed the current licences', () => {
  assert.equal(noticeDigest(WIDGET_HTML.match(noticePattern)[0]), noticeHash);
  for (const view of views) assert.ok(view.match(/<style>([\s\S]*?)<\/style>/)[1].includes(read('public/assets/fonts/OFL.txt')));
});

test('M1 footer text and table headings use ink on sand for AAA contrast', () => {
  for (const view of views) {
    const css = view.match(/<style>([\s\S]*?)<\/style>/)[1];
    assert.match(css, /--ink: #1D1416;/);
    assert.match(css, /--sand: #F3EADF;/);
    for (const selector of ['footer', 'thead th']) {
      const rule = css.match(new RegExp('\\n' + selector + ' \\{([^}]+)\\}'))[1];
      assert.ok(rule.includes('background: var(--sand);') && rule.includes('color: var(--ink);'));
    }
  }
});
