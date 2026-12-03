import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSegmentCheck } from '../dist/segment-check.js';

const run = pricing => generateSegmentCheck({
  product:'Inventory planning software', tracks_expansion:true, gross_margin_percent:75,
  confirmed:{segment_split:true,win_rate:true,seat_cut:true},
  segments:[{name:'Wholesale',acv:24000,cac:9000,gross_retention_percent:90,net_retention_percent:105,
    pricing_unit_in_writing:pricing,seat_cut_percent:20,arr_share_cutting_percent:40,
    what_customers_can_cut:'Additional seat cuts are outside reported retention. Affected revenue is a share of opening ARR. Expansion revenue stays unchanged.'}],
}).structuredContent.segments[0];

test('a separate seller clause supports the seat cut', () => {
  // 40% affected ARR times 20% seats cut is 8 points. The rates fall from 90 to 82 and 105 to 97.
  const answer = run('Another supplier charges per shipment. Our contracts are priced per seat.');
  assert.equal(answer.pricing_unit.read_as,'seat');
  assert.equal(answer.seat_cut.retention_points_lost,8);
  assert.equal(answer.seat_cut.gross_retention_after_percent,82);
  assert.equal(answer.seat_cut.net_retention_after_percent,97);
});

test('rival, comparative and conflicting clauses leave the projection missing', () => {
  // Neither a 0 point usage loss nor an 8 point seat loss is established by these inputs.
  for (const pricing of ['Another supplier sells per seat.', 'Unlike the rival, we bill per seat.',
    'We bill per seat. Our contracts are priced per shipment.']) {
    const answer = run(pricing);
    assert.equal(answer.pricing_unit.read_as,'unclear');
    assert.equal(answer.seat_cut.retention_points_lost,null);
    assert.equal(answer.seat_cut.gross_retention_after_percent,null);
    assert.equal(answer.seat_cut.net_retention_after_percent,null);
  }
});
