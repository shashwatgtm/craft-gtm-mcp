import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {generatePMFScorecard} from '../dist/pmf-scorecard.js';
import {call} from './overnight-reader-helper.mjs';

const result = current_metrics => generatePMFScorecard({
  product:'Billing software', target_market:'enterprise_saas', current_metrics,
});
const measured = '120 paying customers; GRR 91%; NRR 108%; monthly churn 0.5%; NPS 60; activation 80%; LTV:CAC 5x';
for (const [name, signal, action] of [
  ['Long payback', 'CAC payback 25 months; 52% very disappointed', 'PAYBACK'],
  ['Below band survey', 'CAC payback 12 months; 34% very disappointed', 'SURVEY'],
]) {
  test(name + ' gives a measured decision and a specific action', () => {
    const answer = result(measured + '; ' + signal);
    assert.match(answer, /^## Do not scale yet$/m);
    assert.doesNotMatch(answer, /Too early to call/);
    assert.ok(answer.includes('## Priority Actions\n\n1. ' + action + ':'));
  });
}

test('Every risk sentence begins in sentence case', () => {
  assert.ok(result('NPS 60').includes('**Risk line:** CAC payback not given. Growth not given. Paid channel share of new ARR not given.'));
  assert.match(result(measured + '; CAC payback 12 months; growth 13%; paid channel share 30%'), /CAC payback 12 months\. Growth 13%\. Paid channel share of new ARR 30%\./);
});

test('Too early withholds the overall score and explains dimension scores', () => {
  const answer = result('NPS 60');
  assert.match(answer, /^## Too early to call$/m);
  assert.match(answer, /\| Supplied figures \| Withheld \|/);
  assert.doesNotMatch(answer.split('## Dimension Scores')[0], /\d\/10/);
  assert.match(answer, /Individual scores compare measured dimensions/);
});

for (const cutoff of ['GRR of 85%', 'NRR of 100%', '30 paying customers', '15 point gap', '20% yearly churn', '24 months for CAC payback', '35% to 45%']) {
  test(cutoff + ' is a replaceable example', () => {
    for (const metrics of ['NPS 60', measured, measured + '; CAC payback 25 months']) {
      const notice = result(metrics).split('\n').find(line => line.includes('thresholds are example defaults'));
      assert.ok(notice?.includes('Replace them with your own targets') && notice.includes(cutoff));
    }
  });
}

// Use the same Markdown renderer as the form, without running its DOM event handlers.
const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const app = read('assets/app.js');
const render = runInNewContext(app.slice(app.indexOf('function esc('), app.indexOf('\n  }',app.indexOf('function markdown(')) + 4) + '\nmarkdown');
const page = read('tools/pmf-scorecard/index.html');
const examples = [...page.matchAll(/class="hxr-body hx-result-body hx-sample-body">([\s\S]*?)<\/div>\s*<p class="hx-sample-more"/g)];
const excerpt = text => render(text.split('\n\n').slice(1,5).join('\n\n')).replaceAll('h5', 'h3');
test('Public fill example matches the complete hosted response and preview', async () => {
  const args = JSON.parse(page.match(/data-example>(.+?)<\/script>/)[1]);
  const answer = (await call('pmf_scorecard', args)).content[0].text;
  assert.match(answer, /^## Too early to call$/m);
  assert.equal(examples[0][1], excerpt(answer));
  assert.ok(page.includes('class="hxr-body hx-result-body hx-output">' + render(answer) + '</div></details>'));
});
test('Public worked example shows the decision for its own inputs', async () => {
  const fields = page.split('id="worked-example"')[1].split('</details>')[0];
  const args = Object.fromEntries([...fields.matchAll(/<li><strong>([^<]+)<\/strong>: ([^<]+)<\/li>/g)].map(([,label,value]) => [
    label.toLowerCase().replaceAll(' ','_'), ['Product','Current metrics','Customer feedback'].includes(label) ? value : value.replaceAll(' ','_'),
  ]));
  const answer = (await call('pmf_scorecard', args)).content[0].text;
  assert.match(answer, /^## Too early to call$/m);
  assert.equal(examples[1][1], excerpt(answer));
});
