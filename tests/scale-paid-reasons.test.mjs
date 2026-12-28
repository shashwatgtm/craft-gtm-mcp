import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { generateScalePaidCheck } from "../dist/scale-paid-check.js";
import { inputs } from "./hardening-20261224/fixtures.mjs";

const limits = {
  product: "Inventory planning software for distributors",
  interview_persona: "Inventory manager", churn_reasons: "Manual stock counts",
  business_model: "saas_subscription", billing_term: "annual", as_of: "2026-12-15",
  stop_line: 0.8, payback_line_months: 12, gross_margin: 0.78,
  paid_cac: 14000, blended_cac: 9000, test_cap: 60000,
  win_rate_floor: 0.12, win_rate_target: 0.2,
};

function run(customers, changes = {}) {
  return generateScalePaidCheck({ ...limits, customers, ...changes }, { useExampleLines: false });
}

const ceo = text => text.match(/^CEO: .*$/m)[0];
const demand = text => text.match(/^Demand generation head: .*$/m)[0];
const decision = "approve paid scale only where a group passes every check. No group does today. ";

test("two distributors inside the payback line are leads", () => {
  const customers = Array.from({ length: 30 }, (_, i) => {
    const year = 2024 + Math.floor(i / 12);
    const day = "-" + String(i % 12 + 1).padStart(2, "0") + "-10";
    return {
      id: "D" + (i + 1), signed: year + day,
      segment: i % 2 ? "regional distributors" : "national distributors",
      monthly_fee: i % 2 ? 2000 : 4000,
      ...([2, 5, 8, 14].includes(i + 1) ? { stopped: (year + 1) + day } : {}),
    };
  });
  const { text, structuredContent: data } = run(customers);
  assert.deepEqual(data.groups.map(g => [g.base, data.money.by_group[g.name].payback_months.toFixed(1)]),
    [[11, "4.5"], [10, "9.0"]]);
  assert.equal(ceo(text), "CEO: Hold paid expansion on any group below the stop line, require a named executive signature at 2027-03-15 to keep or lift any hold, and approve paid scale only where a group passes every check. No group does today. A lead, not proof: national distributors, regional distributors.");
});

function rows(segment, count, losses = 0, fee = 2000, singleQuarter = false) {
  return Array.from({ length: count }, (_, i) => ({
    segment, id: segment + i, monthly_fee: fee,
    signed: singleQuarter || i < 5 ? "2025-01-01" : "2025-04-01",
    ...(i < losses ? { stopped: "2026-01-01" } : {}),
  }));
}

const strong = rows("Cedar", 20);
const small = rows("Ash", 4);
const held = rows("Oak", 10, 4);
const lead = rows("Pine", 10);
const expensive = rows("Elm", 20, 0, 500);
for (const [customers, changes, reason] of [
  [small, {}, "Too few customers to read: Ash."],
  [strong, { stop_line: undefined }, "Waiting for your keep line: Cedar."],
  [strong, { payback_line_months: undefined }, "Waiting for your payback line: Cedar."],
  [held, {}, "Below your keep line: Oak."],
  [lead, {}, "A lead, not proof: Pine."],
  [rows("Birch", 40, 2), {}, "Held back because the whole base is on hold: Birch."],
  [rows("Fir", 20, 0, 2000, true), {}, "Waiting for two signing quarters past month 12: Fir."],
  [expensive, {}, "Paid payback above your line: Elm."],
  [strong, { paid_cac: undefined }, "Paid payback not known: Cedar."],
  [[...expensive, ...lead, ...small, ...held], {},
    "Too few customers to read: Ash. Below your keep line: Oak. A lead, not proof: Pine. Held back because the whole base is on hold: Elm."],
  [[], {}, "There is no group to read yet."],
]) {
  test("CEO reasons: " + reason, () => {
    const line = ceo(run(customers, changes).text);
    assert.equal(line.slice(line.indexOf("approve paid scale")), decision + reason);
  });
}

test("CEO names only the scale group when another group is a lead", () => {
  assert.equal(ceo(run([...lead, ...strong]).text),
    "CEO: Hold paid expansion on any group below the stop line, require a named executive signature at 2027-03-15 to keep or lift any hold, and approve paid scale only where the group passes (Cedar).");
});

const wait = "Demand generation head: No group is ready for a paid test. Build no targeting list yet, and repeat the check at 2027-03-15.";
const target = name => "Demand generation head: Build the targeting list for " + name +
  " from pre-signup signals before 2027-01-19, track all-in cost per opportunity against the payback line, and stop the test if opportunity counts land at or below the stop count.";
for (const [name, customers, expected, changes] of [
  ["all held", held, wait],
  ["all too few", small, wait],
  ["one capped test", lead, target("Pine")],
  ["one scale group", strong, target("Cedar")],
  ["missing limits", small, "Demand generation head: Confirm both spending limits before 2027-01-19 and repeat the check before selecting a group.", { stop_line: undefined }],
]) {
  test("Demand generation: " + name, () => assert.equal(demand(run(customers, changes).text), expected));
}

// Read the rendered card independently of the verdict logic.
const labels = [
  ["Too few customers to read", /Too few customers to read\.$/],
  ["Waiting for your keep line", /The minimum retention share is needed for a verdict\.$/],
  ["Waiting for your payback line", /The longest acceptable paid payback is needed for a verdict\.$/],
  ["Below your keep line", /Below your \d+% keep line\.$/],
  ["A lead, not proof", /a lead, not proof/i],
  ["Held back because the whole base is on hold", /The base is on hold,/],
  ["Waiting for two signing quarters past month 12", /The base needs two signing quarters past month 12\.$/],
  ["Paid payback above your line", /Paid payback is .* above your /],
  ["Paid payback not known", /Add paid acquisition cost and gross margin to check payback\.$/],
];

function checkReasons({ text, structuredContent: data }) {
  assert.doesNotMatch(text, /no group passes paid payback/i);
  const line = ceo(text);
  if (data.groups.some(g => g.verdict === "SCALE")) {
    assert.ok(!line.includes(decision));
    return;
  }
  const card = text.split("## Check this first")[0].split("\n").filter(s => s.startsWith("- **"));
  assert.equal(card.length, data.groups.length);
  const buckets = labels.map(() => []);
  for (const [i, group] of data.groups.entries()) {
    const name = group.name.replaceAll("_", " ");
    assert.ok(card[i].startsWith("- **" + name + ": "), card[i]);
    const index = labels.findIndex(([, pattern]) => pattern.test(card[i]));
    assert.ok(index >= 0, card[i]);
    if (labels[index][0] === "Paid payback above your line") {
      assert.ok(data.money.by_group[group.name].payback_months > data.payback_line_months);
    }
    buckets[index].push(name);
  }
  const reasons = buckets.map((names, i) => names.length ? labels[i][0] + ": " + names.join(", ") + "." : "")
    .filter(Boolean).join(" ");
  // A held group is also named in the unchanged opening instruction.
  assert.equal(line.slice(line.indexOf("approve paid scale")), decision + (reasons || "There is no group to read yet."));
}

test("stored scale inputs agree with their Answer Cards", () => {
  const fixtures = new URL("./fixtures/", import.meta.url);
  const read = file => JSON.parse(readFileSync(new URL(file, fixtures)));
  const stored = [inputs.scale_paid_check, read("scale-paid-site/sample.json")];
  for (const file of readdirSync(new URL("scale-paid-check/", fixtures)).filter(f => /^rt\d+.*\.json$/.test(f))) {
    const row = read("scale-paid-check/" + file);
    stored.push(row.input ?? row);
  }
  for (const cases of [read("round5-reader-cases.json"), read("missing-input-cases.json"),
    read("segment-check/existing-tool-responses.json").cases, read("scale-paid-check/main-ec13f3f-other-tools.json")]) {
    for (const row of cases) if (row.tool === "scale_paid_check") stored.push(row.args);
  }
  for (const input of stored) {
    checkReasons(generateScalePaidCheck(input, { useExampleLines: false }));
    checkReasons(generateScalePaidCheck(input));
  }
});

test("2,000 seeded inputs agree with their Answer Cards", () => {
  let seed = 20261228;
  const pick = n => Math.floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n);
  for (let i = 0; i < 2000; i++) {
    const customers = Array.from({ length: pick(6) }, (_, j) => {
      const count = 1 + pick(40);
      return rows("Grove" + j, count, pick(1 + Math.min(count, 6)), 500 + pick(8) * 500, pick(4) === 0);
    }).flat();
    checkReasons(run(customers, {
      billing_term: pick(2) ? "annual" : "monthly",
      stop_line: pick(8) ? [0.5, 0.7, 0.8, 0.9][pick(4)] : undefined,
      payback_line_months: pick(8) ? 3 + pick(18) : undefined,
      paid_cac: pick(5) ? 1000 + pick(30000) : undefined,
    }));
  }
});
