import { type SegmentRetention } from './pmf-rules.js';
/** Metric values use their own units and retention bases. Missing values are absent. */
export interface MetricReading {
    values: Record<string, number | undefined>;
    currencies: Record<string, string | undefined>;
    evidence: string[];
    issues: string[];
    unread: string[];
    segments: SegmentRetention[];
    churnMonths?: number;
    retentionMonths?: number;
    customerCount?: number;
    paidCustomerCount?: number;
}
export declare function readPMFMetrics(rawInput: string, product?: string): MetricReading;
export declare function retentionConflict(reading: MetricReading, preLaunch: boolean): string | undefined;
//# sourceMappingURL=pmf-metrics.d.ts.map