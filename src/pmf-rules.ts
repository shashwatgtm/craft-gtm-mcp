import { counted } from "./utils.js";
export const PMF_RULES = {
  minDimensions: 3,
  minCustomers: 30,
  minNpsResponses: 30,
  minGrr: 85,
  minNrr: 100,
  segmentGap: 15,
  maxYearlyChurn: 20,
  maxScalePayback: 24,
  paybackRisk: 18,
  paidShareRisk: 50,
  surveyLine: 40,
  surveyBorderlineLow: 35,
  surveyBorderlineHigh: 45,
  retentionRoundingPoints: 1,
  shortTermRetentionGap: 10,
};
interface DecisionFacts {
  dimensions: number;
  customers?: number;
  critical: boolean;
  conflict?: string;
  segments: {name: string; grr: number}[];
  grr?: number;
  nrr?: number;
  churn?: number;
  payback?: number;
  survey?: number;
}

const r = PMF_RULES;
export const exampleDefaults = `These thresholds are example defaults. Replace them with your own targets before deciding. The examples use GRR of ${r.minGrr}%, NRR of ${r.minNrr}%, ${r.minCustomers} paying customers, a ${r.segmentGap} point gap in segment retention, ${r.maxYearlyChurn}% yearly churn, ${r.maxScalePayback} months for CAC payback and a survey band of ${r.surveyBorderlineLow}% to ${r.surveyBorderlineHigh}%.`;

export function yearlyLoss(churn: number, months: number) {
  return months === 12 ? churn : 100 * (1 - (1 - churn / 100) ** (12 / months));
}
export function surveyIsBorderline(share: number) {
  return share >= PMF_RULES.surveyBorderlineLow && share <= PMF_RULES.surveyBorderlineHigh;
}
export function pmfCall(facts: DecisionFacts) {
  const { dimensions, customers, conflict, segments, grr, nrr, churn, payback, survey } = facts;
  // P3. An impossible pair should be fixed even when the rest of the data is thin.
  if (conflict)
    return { verdict: 'These two facts disagree', rule: conflict };
  // P1. No call about fit from a thin set of measures or a small paying cohort.
  const thin = [
    dimensions < r.minDimensions && `Only ${dimensions} ${dimensions === 1 ? 'dimension was' : 'dimensions were'} scored. The example uses ${r.minDimensions}.`,
    customers !== undefined && customers < r.minCustomers && `You supplied ${counted(customers, "paying customer")}. The example uses ${r.minCustomers}.`,
  ].filter(Boolean);
  if (thin.length)
    return { verdict: 'Too early to call', rule: thin.join(' ') };
  // P4. Compare verified retention by segment before using a blended figure.
  const strongest = segments[0];
  const weaker = segments.at(-1);
  if (strongest && weaker && strongest.grr >= r.minGrr && strongest.grr - weaker.grr >= r.segmentGap) {
    return {
      verdict: 'Narrow to the stronger segment',
      rule: `${strongest.name} has ${strongest.grr}% gross revenue retention, at or above ${r.minGrr}%, and ${strongest.grr - weaker.grr} percentage points more than ${weaker.name} at ${weaker.grr}%. The example uses a gap of ${r.segmentGap} points.`,
    };
  }
  // P3 and P4. Weak retention is actionable even when a different measure is strong.
  const losses = [
    nrr !== undefined && nrr < r.minNrr && `Net revenue retention of ${nrr}% is below ${r.minNrr}%.`,
    grr !== undefined && grr < r.minGrr && `Gross revenue retention of ${grr}% is below ${r.minGrr}%.`,
    churn !== undefined && churn > r.maxYearlyChurn && `Yearly logo churn of ${Number(churn.toFixed(1))}% is above ${r.maxYearlyChurn}%.`,
  ].filter(Boolean);
  if (losses.length)
    return { verdict: 'Fix retention first', rule: losses.join(' ') };
  const gaps = [
    grr === undefined && `Supply gross revenue retention to check the ${r.minGrr}% example threshold.`,
    nrr === undefined && `Supply net revenue retention to check the ${r.minNrr}% example threshold.`,
    customers === undefined && `Confirm the paying customer count to compare with the example of ${r.minCustomers}.`,
  ].filter(Boolean);
  if (gaps.length)
    return { verdict: 'Too early to call', rule: gaps.join(' ') };
  // Measured constraints need action even when the sample is adequate.
  const blockers = [
    facts.critical && 'A critical dimension needs attention before increasing spend. Review the priority actions.',
    payback !== undefined && payback > r.maxScalePayback && `CAC payback of ${Number(payback.toFixed(1))} months exceeds the ${r.maxScalePayback} month example for scaling.`,
    survey !== undefined && !surveyIsBorderline(survey) && survey < r.surveyLine && `The supplied survey is below the ${r.surveyLine}% comparison line and outside the ${r.surveyBorderlineLow}% to ${r.surveyBorderlineHigh}% borderline band. Check it alongside the other measures.`,
  ].filter(Boolean);
  if (blockers.length)
    return { verdict: 'Do not scale yet', rule: blockers.join(' ') };
  return {
    verdict: 'Scale',
    rule: [
      `At least ${r.minDimensions} dimensions scored and at least ${r.minCustomers} paying customers. Gross revenue retention is at least ${r.minGrr}% and net revenue retention is at least ${r.minNrr}%.`,
      churn !== undefined && `Yearly logo churn is at most ${r.maxYearlyChurn}%.`,
      payback !== undefined && `CAC payback is at most ${r.maxScalePayback} months.`,
      survey !== undefined && (surveyIsBorderline(survey)
        ? `The survey is borderline between ${r.surveyBorderlineLow}% and ${r.surveyBorderlineHigh}% and the other facts support the decision.`
        : `The supplied survey meets the ${r.surveyLine}% comparison line.`),
    ].filter(Boolean).join(' '),
  };
}
