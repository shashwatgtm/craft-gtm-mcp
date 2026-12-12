import test from 'node:test';import assert from 'node:assert/strict';
import {readPMFMetrics} from '../dist/pmf-metrics.js';
import {generatePMFScorecard} from '../dist/pmf-scorecard.js';
for(const input of ['LTV: INR 1 lakh; CAC: INR 20000','LTV: 2 lakhs; CAC: 40000','LTV: 1 crore; CAC: 2000000','LTV: 1 million USD; CAC: 200000','LTV: 1e6; CAC: 200000','LTV: 100000 to 200000; CAC: 20000','LTV: 100000-200000; CAC: 20000','Observed monthly churn: 100 basis points.','Observed monthly churn: 100 bps.','Observed monthly churn: 1% to 3%.'])test('M105 hold complete notation '+input,()=>{
 const reading = readPMFMetrics(input);
 const args = {product:'Lending software',target_market:'fintech',current_metrics:input};
 const first = generatePMFScorecard(args);
 // 1 lakh = 100000 and 1 crore = 10000000. Never score a truncated prefix.
 if (input === 'LTV: INR 1 lakh; CAC: INR 20000') {
   assert.deepEqual(reading.issues, []);
   assert.deepEqual(reading.values, {ltv:100000, cac:20000, ltvCacRatio:5});
   assert.match(first, /LTV:CAC Ratio \| 5\.0x/);
 } else {
   const expected = {
     'LTV: 2 lakhs; CAC: 40000': {ltv:200000, cac:40000},
     'LTV: 1 crore; CAC: 2000000': {ltv:10000000, cac:2000000},
     'LTV: 1 million USD; CAC: 200000': {ltv:1000000, cac:200000},
   };
   assert.ok(reading.issues.length);
   assert.deepEqual(reading.values, expected[input] ?? {});
   if (expected[input]) assert.match(reading.issues.join(' '), /currency units/);
   assert.match(first, /Cannot score these metrics/);
 }
 assert.doesNotMatch(first,/0\.0x|100%.*CRITICAL/);
 assert.equal(generatePMFScorecard(args),first);
 assert.equal(generatePMFScorecard(args),first);
});
test('M105 supported scalar controls remain available',()=>{const a=readPMFMetrics('LTV: $100000; CAC: $20000; Monthly churn: 1%');assert.equal(a.values.ltv,100000);assert.equal(a.values.cac,20000);assert.equal(a.values.churn,1);assert.deepEqual(a.issues,[]);});

test('M105 a supplied ISO assessment date is not a numeric interval',()=>{
 const args={product:'Lending software',target_market:'fintech',current_metrics:'Observed NPS: 40; Assessment date: 2026-10-31'};const text=generatePMFScorecard(args);assert.doesNotMatch(text,/Cannot score/);assert.match(text,/Analysis Date:\*\* 2026-10-31/);
});
