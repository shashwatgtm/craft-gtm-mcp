export declare function monthIndex(name: string): number;
/** Undefined means unrecognised syntax. Null means an impossible calendar day. */
export declare function exactCalendarDate(text: string): Date | null | undefined;
/** Distinguish an omitted assessment date from a date that needs correction. */
export declare function readAssessmentDate(text: string): {
    date: Date | null;
    correction?: string;
};
export declare function suppliedAssessmentDate(text: string): Date | null;
//# sourceMappingURL=supplied-date.d.ts.map