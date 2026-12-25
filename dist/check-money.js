// A unit belongs to one call. Neither location nor amount identifies a currency.
export function checkMoney(input) {
    // The input guard handles missing evidence. Keep names, abbreviations and
    // local symbols as supplied. Restore escaped dollars in currency labels
    // such as US$ without undoing escaping on arbitrary markup.
    const unit = typeof input === "string" ? input.trim() : "";
    const currency = /^[\p{L}\p{M}\p{Sc}. ]*\\\$[\p{L}\p{M}\p{Sc}. ]*$/u.test(unit)
        ? unit.replace("\\$", "$") : unit || null;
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