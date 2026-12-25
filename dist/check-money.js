// A unit belongs to one call. Neither location nor amount identifies a currency.
export function checkMoney(input) {
    // escapeDeep protects a standalone dollar sign before the amount is known.
    const unit = typeof input === "string" ? input.trim() : "";
    const label = unit === "\\$" ? "$" : unit;
    const currency = label && /^(?:[a-z]{3}|\p{Sc})$/iu.test(label) ? label : null;
    // Apply the label after formatting. Handoff values, amounts and unit
    // prices each keep their original display precision.
    const labelValue = (value) => currency ? `${currency} ${value}` : `${value} (currency not supplied)`;
    const amount = (n) => labelValue(Math.round(n).toLocaleString("en-US"));
    const rate = (n) => labelValue(Number(n.toPrecision(8)).toLocaleString("en-US", {
        minimumFractionDigits: 2, maximumFractionDigits: 16,
    }));
    return { currency, amount, rate, labelValue };
}
//# sourceMappingURL=check-money.js.map