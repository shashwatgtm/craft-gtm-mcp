interface RequiredSchema {
    required?: readonly string[];
    properties?: Record<string, RequiredSchema>;
    items?: RequiredSchema;
    minItems?: number;
}
export declare function isMissing(value: unknown): boolean;
export declare function missingInput(path: string, instruction?: string): string;
export declare function requiredInputMessages(value: unknown, schema: RequiredSchema, path?: string): string[];
export {};
//# sourceMappingURL=missing-input.d.ts.map