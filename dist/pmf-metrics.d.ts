/** Deterministic metric reader. Never score a target, negation or conflicting pair as an observed fact. */
export interface MetricReading {
    values: Record<string, number>;
    currencies: Record<string, string>;
    evidence: string[];
    issues: string[];
    unread: string[];
    segments: {
        name: string;
        grr: number;
    }[];
    customerCount?: number;
    paidCustomerCount?: number;
    churnMonths?: number;
    retentionMonths?: number;
}
export declare function readPMFMetrics(rawInput: string): MetricReading;
export declare function retentionConflict(reading: MetricReading, preLaunch: boolean): string | undefined;
//# sourceMappingURL=pmf-metrics.d.ts.map