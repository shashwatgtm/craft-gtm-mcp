export declare const PMF_RULES: {
    minDimensions: number;
    minCustomers: number;
    minNpsResponses: number;
    minGrr: number;
    minNrr: number;
    segmentGap: number;
    maxYearlyChurn: number;
    maxScalePayback: number;
    paybackRisk: number;
    paidShareRisk: number;
    surveyLine: number;
    surveyBorderlineLow: number;
    surveyBorderlineHigh: number;
    retentionRoundingPoints: number;
    retentionGapWithoutPeriod: number;
};
interface DecisionFacts {
    dimensions: number;
    customers?: number;
    critical: boolean;
    conflict?: string;
    segments: {
        name: string;
        grr: number;
    }[];
    grr?: number;
    nrr?: number;
    churn?: number;
    payback?: number;
    survey?: number;
}
export declare const exampleDefaults: string;
export declare function yearlyLoss(churn: number, months: number): number;
export declare function surveyIsBorderline(share: number): boolean;
export declare function pmfCall(facts: DecisionFacts): {
    verdict: string;
    rule: string;
};
export {};
//# sourceMappingURL=pmf-rules.d.ts.map