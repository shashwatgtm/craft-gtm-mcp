import test from 'node:test';
import assert from 'node:assert/strict';
import {readRegionContext, regionNotes} from '../dist/region-reader.js';
import {REGION_SOURCES} from '../dist/regions.js';

test('California separates the dated CCPA note from source limitations', () => {
  const answer = regionNotes({market:'California', your_sector:'vertical_saas'});
  assert.match(answer, /March 2023 text of section 7051/);
  assert.match(answer, /Confirm the current requirements/);
  assert.doesNotMatch(answer, /were not read|was not read/);
  assert.match(REGION_SOURCES['HX:US-CA-CPPA-7051'].limitations, /newer regulations effective 1 January 2026.*not read/);
});

for (const [market, city, code] of [['Tunisia','Tunis','TN'], ['Algeria','Algiers','DZ']]) {
  test(market + ' selects Middle East and Africa without borrowing sources', () => {
    for (const place of [market,city]) {
      const args = {market:place};
      const [match] = readRegionContext(args).regions;
      assert.equal(match?.region_id, 'middle-east');
      assert.deepEqual(match.countries, [code]);
      const answer = regionNotes(args);
      assert.ok(answer.includes('### Middle East and Africa · ' + market));
      assert.match(answer, /No sourced note is available for this market and industry combination. No other country has been substituted\./);
      assert.doesNotMatch(answer, /Source:|outside the regions/);
    }
    assert.deepEqual(readRegionContext({product_description:'We do not sell in ' + market + '.'}).regions, []);
  });
}

test('North America states the US interpretation and both exclusions', () => {
  for (const market of ['North America','North American market']) {
    const answer = regionNotes({market});
    assert.match(answer, /read .* as the United States only/);
    assert.match(answer, /Canada and Mexico are outside scope/);
    assert.doesNotMatch(answer, /Source:/);
  }
});

test('Draft prefix stays visible across existing and newly covered markets', () => {
  for (const market of ['India','California','North America','Tunisia','Algeria']) {
    assert.match(regionNotes({market}), /## Region and industry context\n\nDraft for owner review\./);
  }
});
