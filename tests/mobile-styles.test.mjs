import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const look = css('assets/helix-look.css');

test('Only hero labels get the deeper text colour over the dots', () => {
  assert.match(look, /\.hx-look \.tag\s*\{[^}]*color:\s*var\(--ox\);/);
  assert.match(look, /\.hx-look \.hero \.tag\s*\{[^}]*color:\s*var\(--ox-d\);/);
});

test('The breadcrumb can wrap the current page name on small screens', () => {
  const base = css('assets/helix.css');
  assert.match(base, /\.hx9-crumbs > \[aria-current\]\s*\{[^}]*white-space:\s*normal;/);
  const narrow = look.match(/@media \(max-width: 600px\)\s*\{\s*\.hx-look \.hx9-row2-in:has\(\.hx9-crumbs\)[^}]*\}[^}]*\}/)?.[0];
  assert.ok(narrow);
  assert.match(narrow, /flex-wrap:\s*wrap;/);
  assert.match(narrow, /\.hx9-crumbs \[aria-current\]\s*\{[^}]*overflow-wrap:\s*anywhere;/);
});

test('The mobile launcher stays fixed with a 44px button and a screen-reader-only label', () => {
  const sheet = css('assistant/launcher.css');
  const mobile = sheet.match(/@media\s*\(max-width:\s*767px\)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/)?.[1];
  assert.ok(mobile);
  assert.doesNotMatch(mobile, /:host[^{]*\{[^}]*(?:position:\s*static|transform:\s*none)\b/i);

  const button = mobile.match(/button\.launcher\s*\{([^}]*)\}/)?.[1];
  assert.ok(button);
  assert.match(button, /(?:^|;)\s*width:\s*44px;/);
  assert.match(button, /(?:^|;)\s*height:\s*44px;/);

  const label = mobile.match(/button\.launcher span\s*\{([^}]*)\}/)?.[1];
  assert.ok(label);
  assert.match(label, /position:\s*absolute;/);
  assert.match(label, /width:\s*1px;\s*height:\s*1px;/);
  assert.match(label, /overflow:\s*hidden;/);
  assert.match(label, /clip:\s*rect\(0 0 0 0\);/);
  assert.doesNotMatch(label, /display:\s*none|visibility:\s*hidden/);
});
