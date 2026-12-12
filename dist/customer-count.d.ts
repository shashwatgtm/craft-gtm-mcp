/** Reads the customer count from one text, or undefined. The first count in text order wins. */
export declare function readCustomerCountFrom(text: string): number | undefined;
/** Reads the customer count from the metrics first, then the product line. */
export declare function readCustomerCount(...texts: (string | undefined)[]): number | undefined;
//# sourceMappingURL=customer-count.d.ts.map