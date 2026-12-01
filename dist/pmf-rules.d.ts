export declare const PMF_RULES: {
    readonly minDimensions: 3;
    readonly minCustomers: 30;
    readonly minNpsResponses: 30;
    readonly minGrr: 85;
    readonly minNrr: 100;
    readonly segmentGap: 15;
    readonly maxYearlyChurn: 20;
    readonly maxScalePayback: 24;
    readonly paybackRisk: 18;
    readonly paidShareRisk: 50;
    readonly surveyLine: 40;
    readonly surveyBorderlineLow: 35;
    readonly surveyBorderlineHigh: 45;
    readonly retentionRoundingPoints: 1;
};
export declare function yearlyLoss(churn: number, months: number): number;
export declare function surveyIsBorderline(share: number): boolean;
type Segment = {
    name: string;
    grr: number;
};
type Facts = {
    dimensions: number;
    customers?: number;
    conflict?: string;
    segments: Segment[];
    grr?: number;
    nrr?: number;
    churn?: number;
    payback?: number;
    survey?: number;
};
export declare function pmfCall(facts: Facts): {
    verdict: string;
    rule: string;
};
export {};
//# sourceMappingURL=pmf-rules.d.ts.map