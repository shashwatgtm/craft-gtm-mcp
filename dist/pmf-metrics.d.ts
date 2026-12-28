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
    paidCustomerCount?: number;
    customerCount?: number;
    churnMonths?: number;
    retentionMonths?: number;
}
export declare function normalizeDecimalCommas(text: string): string;
export declare function readPMFMetrics(rawInput: string, product?: string): MetricReading;
export declare function retentionConflict(reading: MetricReading, preLaunch: boolean): string | undefined;
//# sourceMappingURL=pmf-metrics.d.ts.map