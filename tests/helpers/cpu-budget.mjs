// Keep the parent responsive so even a synchronous hang has a hard wall bound.
import assert from "node:assert/strict";
import { Worker, parentPort, workerData } from "node:worker_threads";

const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const rounds = 7;
// On Node 24 this corpus costs about twice the independent scan. Leave
// headroom for normal variation while detecting a uniform threefold slowdown.
const relativeLimit = 3.5;
const sum = values => values.reduce((a, b) => a + b, 0);

// An independent linear scan and string builder. Use the same inputs and allocation
// patterns without calling production code, so a slower escape cannot slow its own
// reference. The simplified rules here are only a measure of CPU cost.
const punctuation = new Set("[]()\\`<!#&@$-_=:");
function reference(text) {
  const marks = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    if (punctuation.has(text[i])) marks[i] = 1;
  }
  let out = "";
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    if (marks[i]) {
      out += text.slice(from, i) + "\\";
      from = i;
    }
  }
  return out + text.slice(from);
}

const clock = process.threadCpuUsage ?? process.cpuUsage;
function measure(fn, input, repetitions = 1) {
  const start = clock();
  let output;
  for (let run = 0; run < repetitions; run++) output = fn(input);
  const cpu = clock(start);
  if (typeof output !== "string") throw new Error("expected string output");
  return (cpu.user + cpu.system) / (1000 * repetitions);
}

function benchmark(fn, inputs) {
  const cases = inputs.map(input => {
    const quarter = input.slice(0, Math.ceil(input.length / 4));
    reference(input);
    fn(quarter);
    fn(input);
    return { input, quarter, small: [], full: [], growth: [] };
  });
  const ratios = [];
  // Alternate order and revisit each input across the whole run. Each pair
  // processes the same number of characters, even on coarse CPU clocks.
  for (let round = 0; round < rounds; round++) {
    let actual = 0;
    let baseline = 0;
    for (const sample of cases) {
      const { input, quarter } = sample;
      let quarterMs, fullMs;
      if (round % 2 === 0) {
        baseline += measure(reference, input);
        quarterMs = measure(fn, quarter, 4);
        fullMs = measure(fn, input);
      } else {
        fullMs = measure(fn, input);
        quarterMs = measure(fn, quarter, 4);
        baseline += measure(reference, input);
      }
      sample.small.push(quarterMs);
      sample.full.push(fullMs);
      sample.growth.push(fullMs / Math.max(quarterMs, 5));
      actual += fullMs;
    }
    // Sum a whole round before dividing. Some individual inputs barely
    // register on a coarse clock and some produce many more strings.
    if (!(baseline > 0 && actual > 0)) throw new Error("invalid CPU clock sample");
    ratios.push(actual / baseline);
    // Stop only when even perfect remaining rounds cannot rescue the median.
    if (ratios.filter(ratio => ratio >= relativeLimit).length > rounds / 2) break;
  }
  return {
    ratios,
    samples: cases.map(({ small, full, growth }) => ({
      quarterMs: median(small), fullMs: median(full), growth: median(growth),
    })),
  };
}

if (workerData?.cpuBudget) {
  const { moduleUrl, exportName, inputs } = workerData.cpuBudget;
  const fn = (await import(moduleUrl))[exportName];
  parentPort.postMessage(benchmark(fn, inputs));
}

export async function assertCpuBudget(moduleUrl, exportName, inputs, budgetMs, aggregate = false) {
  const worker = new Worker(new URL(import.meta.url), {
    workerData: { cpuBudget: { moduleUrl: String(moduleUrl), exportName, inputs } },
    // Give both sides room for the strings built from 200,000 characters.
    resourceLimits: { maxYoungGenerationSizeMb: 64 },
  });
  let timer;
  let result;
  try {
    result = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("timing worker exceeded 60000 ms wall bound")), 60000);
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.once("exit", code => reject(new Error(`timing worker exited without samples: ${code}`)));
    });
  } finally {
    clearTimeout(timer);
    await worker.terminate();
  }
  const { ratios, samples } = result;
  assert.equal(samples.length, inputs.length);
  assert.ok(ratios.every(Number.isFinite), "invalid CPU ratio");
  const ratio = median(ratios);
  console.log(`Escape CPU / reference by round: ${ratios.map(r => r.toFixed(2)).join(", ")}`);
  assert.ok(ratio < relativeLimit,
    `CPU budget exceeded relative to reference: ${ratio.toFixed(2)}x (limit ${relativeLimit}x)`);
  assert.equal(ratios.length, rounds);
  const large = samples.map(sample => sample.fullMs);
  console.log(`Median CPU ms by input: ${large.map(ms => ms.toFixed(2)).join(", ")}`);
  const checked = aggregate ? [sum(large)] : large;
  for (const [index, ms] of checked.entries()) {
    assert.ok(Number.isFinite(ms) && ms < budgetMs,
      `CPU budget exceeded: ${ms.toFixed(2)} ms >= ${budgetMs} ms (${aggregate ? "all inputs" : `input ${index}`})`);
  }
  for (const [index, { quarterMs, fullMs, growth }] of samples.entries()) {
    // Four times the input allows up to eight times the CPU. The 5 ms floor
    // above avoids dividing by timer noise for very cheap quarter calls.
    assert.ok(growth < 8, `superlinear CPU growth on input ${index}: ${growth.toFixed(2)}x ` +
      `(median times ${quarterMs.toFixed(2)} and ${fullMs.toFixed(2)} ms)`);
  }
}
