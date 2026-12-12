import { type MoneySummary, type BaseVerdict } from './scale-paid-check.js';
type Verdict = 'SCALE' | 'CAPPED_TEST' | 'HOLD' | 'NO_VERDICT';
export declare const ROLE_TEXT: Record<Verdict, Record<string, string>>;
export declare const WORKSHEET_ERROR = "Use an Excel workbook with one worksheet, or save the complete customer list as one CSV file.";
export declare function calculateScalePaidSite(raw: Record<string, unknown>): {
    measure: string;
    notes: string[];
    payback: {
        paid_cac: number | null;
        average_arr: number | null;
        before_margin_months: number | null;
        after_margin_months: number | null;
        line_months: number | null;
    };
    verdict: string;
    verdict_note: string;
    line_pass: boolean | null;
    roles: Record<string, string>;
    scope: string;
} | {
    scope: string;
    value?: ({
        verdict: Verdict;
        verdict_note: string;
        name: string;
        kind: string;
        base: number;
        starting_capped_value: number | null;
        expansion_value: number | null;
        one_time_fee_margin: number | null;
        total_value: number | null;
        ratio: number | null;
        decision_value: number | null;
        decision_ratio: number | null;
        required_ratio: number | undefined;
    } | null)[] | undefined;
    channel: {
        paid_rows: number;
        other_rows: number;
        missing_rows: number;
    };
    echo: unknown;
    rejected_rows: {
        index: number;
    }[];
    pending_customers: unknown[];
    paused_customers: unknown[];
    stop_rule: {
        base_verdict: BaseVerdict;
    };
    cohorts: unknown[];
    window: {
        start: string;
        base: number;
        kept_share: number;
    };
    groups: {
        verdict: Verdict;
        verdict_note: string;
        name: string;
        kind: "segment" | "tag";
        total_rows: number;
        base: number;
        lost: number;
        kept: number;
        kept_share: number;
        kept_pct: number;
        share_of_losses: number;
        share_of_losses_pct: number;
        share_of_base: number;
        share_of_base_pct: number;
        loses_more_than_share: boolean;
        line_pass: boolean | null;
        losses_to_fail: number | null;
        lead_not_proof: boolean;
        too_few_customers: boolean;
    }[];
    group_money: (MoneySummary | null)[];
    money: {
        whole_base: MoneySummary | null;
        by_group: {
            [k: string]: MoneySummary | null;
        };
    };
    keep_line: number | null;
    roles: {
        [k: string]: Record<string, string>;
    };
    payback_checkpoints: ({
        name: string;
        kind: string;
        months: null;
        basis: null;
        reached: number;
        kept: number;
        censored: number;
        share: null;
    } | {
        name: string;
        kind: string;
        months: number;
        basis: string;
        reached: number;
        kept: number;
        censored: number;
        share: number | null;
    })[];
    verdict: Verdict;
    verdict_note: string;
    measure: string;
    notes: string[];
    payback: {
        paid_cac: number | null;
        average_arr: number | null;
        before_margin_months: number | null;
        after_margin_months: number | null;
        line_months: number | null;
    };
    line_pass?: undefined;
};
export {};
//# sourceMappingURL=scale-paid-site.d.ts.map