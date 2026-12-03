import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import handler from '../netlify/functions/scale-paid-site.mjs';

const [source, workerBuild] = process.argv.slice(2);
assert.ok(source, 'Pass the path to the patched Scale Paid Site checkout.');
const root = resolve(source);
const worker = workerBuild && (await import(pathToFileURL(resolve(workerBuild, 'server/index.js')))).default;
if (worker) {
  const provenance = JSON.parse(await readFile(resolve(workerBuild, 'PROVENANCE.json'), 'utf8'));
  const vendor = await worker.fetch(new Request(`https://scale-paid.test${provenance.browser_exceljs.path}`));
  assert.equal(vendor.status, 200);
  const hash = createHash('sha256').update(Buffer.from(await vendor.arrayBuffer())).digest('hex');
  assert.equal(hash, provenance.browser_exceljs.sha256);
  for (const [route, file] of [['/', 'index.html'], ['/app.mjs', 'app.mjs'], ['/upload.mjs', 'upload.mjs']]) {
    const response = await worker.fetch(new Request(`https://scale-paid.test${route}`));
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), await readFile(resolve(root, file)));
  }
  console.log(`PASS Worker serves the patched form and recorded ExcelJS digest ${hash}.`);
}
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const origin = 'https://scale-paid.test';
const excel = existsSync(resolve(root, 'vendor/exceljs.min.js'))
  ? 'vendor/exceljs.min.js' : 'node_modules/exceljs/dist/exceljs.min.js';
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/site.css', ['site.css', 'text/css']],
  ['/app.mjs', ['app.mjs', 'text/javascript']],
  ['/upload.mjs', ['upload.mjs', 'text/javascript']],
  ['/vendor/exceljs.min.js', [excel, 'text/javascript']],
  ['/assets/scale-paid-sample-customer-list.csv', ['assets/scale-paid-sample-customer-list.csv', 'text/csv']],
]);
const header = ['id', 'signed', 'segment', 'monthly_fee', 'acquisition_channel', 'one_time_fee', 'current_monthly_fee'];
const paidRows = Array.from({ length: 24 }, (_, i) => [
  `TEST${i + 1}`, i < 12 ? '2025-01-10' : '2025-04-10', 'Example segment', 1000, 'Paid search', 1000, 2000,
]);
const records = [];
const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message));

try {
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    const body = request.postData();
    const incoming = new Request(url, { method: request.method(), headers: request.headers(), body });
    if (url.pathname === '/api/scale-paid-check') {
      const response = worker ? await worker.fetch(incoming) : await handler(incoming);
      const result = await response.json();
      records.push({ ...JSON.parse(body), result: result.result });
      return route.fulfill({ status: response.status, json: result });
    }
    if (worker) {
      const response = await worker.fetch(incoming);
      return route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) });
    }
    const file = files.get(url.pathname);
    if (!file) return route.fulfill({ status: 404 });
    return route.fulfill({ body: await readFile(resolve(root, file[0])), contentType: file[1] });
  });

  const uploadCSV = rows => page.locator('#file').setInputFiles({
    name: 'test.csv', mimeType: 'text/csv', buffer: Buffer.from([header, ...rows].map(row => row.join(',')).join('\n')),
  });
  const cac = page.locator('[data-input="paid_cac"]');
  const margin = page.locator('[data-input="margin_percent"]');
  const checkedCAC = page.locator('[name="paid_cac_verified"]');
  const checkedMargin = page.locator('[name="gross_margin_verified"]');
  async function submit(button = '#customer-run') {
    const response = page.waitForResponse(response => new URL(response.url()).pathname === '/api/scale-paid-check');
    await page.locator(button).click();
    assert.equal((await response).status(), 200);
    await page.getByText(/^Result ready\./).waitFor();
    return records.at(-1);
  }

  await page.goto(origin);
  await page.locator('[value="stay"]').check();
  await uploadCSV(paidRows);
  await page.getByText(/^24 rows ready/).waitFor();
  await page.locator('[name="as_of"]').fill('2026-10-01');
  await page.locator('[name="billing_term"]').selectOption('annual');
  await cac.fill('4000');
  await margin.fill('50');
  await page.locator('[data-input="payback_line_months"]').fill('12');
  const keep = page.locator('[name="keep_percent"]');
  await keep.fill('80');

  let record = await submit();
  assert.equal(record.input.worksheet_count, 1);
  assert.equal(record.input.customers.every(row => row.acquisition_channel === 'Paid search'), true);
  assert.equal(record.input.paid_cac_verified, false);
  assert.equal(record.input.gross_margin_verified, false);
  assert.equal(record.result.stop_rule.base_verdict, 'PASS');
  assert.equal(record.result.verdict, 'NO_VERDICT');
  assert.equal(await page.locator('#answer > .badge').textContent(), 'Not enough data yet');
  assert.equal(await page.getByText('Verify paid acquisition cost and gross margin against the records for these customers.').count(), 2);

  await checkedCAC.check();
  record = await submit();
  assert.equal(record.input.paid_cac_verified, true);
  assert.equal(record.input.gross_margin_verified, false);
  assert.equal(record.result.verdict, 'NO_VERDICT');

  await checkedMargin.check();
  record = await submit();
  assert.equal(record.input.gross_margin_verified, true);
  assert.equal(record.result.groups[0].verdict, 'SCALE');
  assert.equal(await page.locator('#answer .verdict .badge').textContent(), 'Scale');

  await keep.fill('');
  record = await submit();
  assert.equal(record.result.keep_line, null);
  assert.equal(record.result.groups[0].verdict, 'NO_VERDICT');
  assert.equal(await page.getByText(/^MISSING: keep line/).count(), 1);
  assert.doesNotMatch(await page.locator('#answer').textContent(), /against the 80% keep line/);
  await keep.fill('80');

  await cac.fill('4100');
  assert.equal(await checkedCAC.isChecked(), false);
  assert.equal(await checkedMargin.isChecked(), true);
  record = await submit();
  assert.equal(record.result.groups[0].verdict, 'NO_VERDICT');
  await page.locator('#booking-reason').selectOption({ index: 1 });
  await page.locator('#attach').check();
  await page.locator('#book').click();
  assert.match(await page.locator('#booking-note').inputValue(), /Whole list: Not enough data yet/);
  console.log('PASS CSV sends channel, count and separate verification. Unverified evidence withholds spending guidance.');

  await page.addScriptTag({ url: '/vendor/exceljs.min.js' });
  async function uploadWorkbook(rows, hiddenSheet = false) {
    const bytes = await page.evaluate(async ({ rows, hiddenSheet }) => {
      const book = new globalThis.ExcelJS.Workbook();
      book.addWorksheet('Customers').addRows(rows);
      if (hiddenSheet) book.addWorksheet('Other', { state: 'hidden' });
      return Array.from(new Uint8Array(await book.xlsx.writeBuffer()));
    }, { rows: [header, ...rows], hiddenSheet });
    await page.locator('#file').setInputFiles({
      name: 'test.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(bytes),
    });
  }

  // The 24 accepted rows keep 100% and recover 4100 / (1000 × .5) = 8.2
  // months. The zero-fee 25th row keeps the upload from qualifying for spend.
  await uploadWorkbook([...paidRows, ['TEST25', '2025-01-10', 'Example segment', 0, 'Paid search', 1000, 2000]]);
  await page.getByText(/^25 rows ready/).waitFor();
  await checkedCAC.check();
  await checkedMargin.check();
  record = await submit();
  assert.equal(record.result.echo.rows_used, 24);
  assert.deepEqual(record.result.rejected_rows.map(row => row.index), [24]);
  assert.equal(record.result.groups[0].verdict, 'NO_VERDICT');
  assert.equal(await page.getByText(/^Correct the rejected rows/).count(), 2);
  assert.doesNotMatch(await page.locator('#answer').textContent(), /Approve more paid budget|run a second capped quarter/);
  console.log('PASS The paid workbook with a rejected row withholds spend throughout the result.');

  await uploadWorkbook(paidRows.map((row, i) => i === 0 ? [...row.slice(0, 4), 'Partner', ...row.slice(5)] : row));
  await page.getByText(/^24 rows ready/).waitFor();
  assert.equal(await checkedMargin.isChecked(), false);
  await checkedCAC.check();
  await checkedMargin.check();
  record = await submit();
  assert.equal(record.input.worksheet_count, 1);
  assert.equal(record.input.customers[0].acquisition_channel, 'Partner');
  assert.equal(record.result.groups[0].verdict, 'NO_VERDICT');

  await uploadWorkbook(paidRows, true);
  await page.getByText(/Use an Excel workbook with one worksheet/).waitFor();
  const beforeInvalidSubmit = records.length;
  await page.locator('#customer-run').click();
  await page.getByText('Choose a customer file or use the sample first.').waitFor();
  assert.equal(records.length, beforeInvalidSubmit);
  assert.equal(await checkedCAC.isChecked(), false);
  assert.equal(await checkedMargin.isChecked(), false);
  console.log('PASS Excel sends one worksheet and refuses a hidden second worksheet locally.');

  await page.locator('#sample').click();
  await page.getByText(/sample rows ready/).waitFor();
  assert.equal(await checkedCAC.isChecked(), false);
  assert.equal(await checkedMargin.isChecked(), false);

  await uploadCSV(paidRows);
  await page.getByText(/^24 rows ready/).waitFor();
  await page.locator('[value="value"]').check();
  await page.locator('[name="billing_term"]').selectOption('annual');
  await cac.fill('4000');
  await margin.fill('50');
  await page.locator('[name="required_ratio"]').fill('3');
  await checkedCAC.check();
  await checkedMargin.check();
  record = await submit();
  const value = record.result.value[1];
  assert.ok(value.total_value > value.decision_value);
  assert.match(await page.locator('#answer .verdict').textContent(), /Value used for the decision/);
  assert.equal(await page.getByRole('columnheader', { name: 'Current fee scenario value', includeHidden: true }).count(), 1);
  console.log('PASS The value check displays decision value and current fee scenario as distinct amounts.');

  await page.locator('[name="required_ratio"]').fill('2');
  for (const [load, rows, expectedOneTimeFee] of [
    // At starting fees, 20 months × 1000 × .5 = 10000, but all fees are unknown.
    [uploadCSV, paidRows.map(row => [...row.slice(0, 5), '', '']), null],
    // Twelve known fees contribute 12 × 1000 × .5 = 6000. Twelve blanks
    // prevent a full average, even though every current monthly fee is 2000.
    [uploadWorkbook, paidRows.map((row, i) => [...row.slice(0, 5), i < 12 ? 1000 : '', 2000]), null],
    // All 24 explicitly record zero. 10000 / 4000 = 2.5 clears the line of 2.
    // The blank current fees leave the current scenario unknown.
    [uploadWorkbook, paidRows.map(row => [...row.slice(0, 5), 0, '']), 0],
  ]) {
    await load(rows);
    await page.getByText(/^24 rows ready/).waitFor();
    await checkedCAC.check();
    await checkedMargin.check();
    record = await submit();
    const { input, result } = record;
    const unknown = expectedOneTimeFee === null;
    assert.equal(input.customers.at(-1).one_time_fee, unknown ? undefined : 0);
    assert.equal(result.value[1].one_time_fee_margin, expectedOneTimeFee);
    assert.equal(result.value[1].decision_value, unknown ? null : 10000);
    assert.equal(result.value[1].total_value, null);
    assert.equal(result.groups[0].verdict, unknown ? 'NO_VERDICT' : 'SCALE');
    await page.getByText('How lifetime value was calculated', { exact: true }).click();
    const cells = page.getByRole('row', { name: /^Whole list / }).getByRole('cell');
    assert.deepEqual(await cells.allTextContents(), [
      'Whole list', '10,000', unknown ? 'MISSING' : '0',
      unknown ? 'MISSING' : '10,000', unknown ? 'MISSING' : '2.5', 'MISSING', 'MISSING',
    ]);
  }
  console.log('PASS CSV and XLSX preserve blank and zero fees and display MISSING only for unsupported values.');

  await page.locator('[value="payback"]').check();
  await page.locator('[name="average_arr"]').fill('12000');
  await page.locator('#quick-check summary').click();
  await page.locator('[name="margin_percent"]').fill('');
  record = await submit('#run');
  assert.equal('worksheet_count' in record.input, false);
  assert.equal('paid_cac_verified' in record.input, false);
  assert.equal('gross_margin_verified' in record.input, false);
  assert.equal(record.result.verdict, 'NO_VERDICT');
  assert.equal(await page.getByText('Add gross margin to see when paid acquisition cost is recovered.').count(), 1);
  assert.deepEqual(pageErrors, []);
  console.log('PASS Quick payback remains separate from file and verification inputs.');
} finally {
  await browser.close();
}
