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
export interface SegmentRetention {
    name: string;
    grr: number;
}
interface PMFFacts {
    dimensions: number;
    customers?: number;
    conflict?: string;
    segments: readonly SegmentRetention[];
    critical: boolean;
    grr?: number;
    nrr?: number;
    churn?: number;
    payback?: number;
    survey?: number;
}
type PMFVerdict = 'These two facts disagree' | 'Too early to call' | 'Narrow to the stronger segment' | 'Fix retention first' | 'Do not scale yet' | 'Scale';
export declare function yearlyLoss(churn: number, months: number): number;
export declare function surveyIsBorderline(share: number): boolean;
export declare function pmfCall(facts: PMFFacts): {
    verdict: PMFVerdict;
    rule: string;
};
export {};
//# sourceMappingURL=pmf-rules.d.ts.map