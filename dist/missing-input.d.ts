interface InputSchema {
    properties?: Record<string, InputSchema>;
    required?: readonly string[];
    items?: InputSchema;
    minItems?: number;
}
export declare function isMissing(value: unknown): boolean;
export declare function missingInput(path: string, instruction?: string): string;
export declare function requiredInputMessages(value: unknown, schema: InputSchema, path?: string): string[];
export {};
//# sourceMappingURL=missing-input.d.ts.map