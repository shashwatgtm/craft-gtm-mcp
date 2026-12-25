// A unit belongs to one call. Neither location nor amount identifies a currency.
export function checkMoney(input) {
    // escapeDeep protects a standalone dollar sign before the amount is known.
    const unit = typeof input === "string" ? input.trim() : "";
    const label = unit === "\\$" ? "$" : unit;
    const currency = label && /^(?:[a-z]{3}|\p{Sc})$/iu.test(label) ? label : null;
    const amount = (n, minimumFractionDigits = 0) => {
        // Suppress binary rounding noise without overflowing large whole amounts
        // or displaying a small nonzero unit price as zero.
        const display = Number.isInteger(n) ? n : Number(n.toPrecision(15));
        const value = display !== 0 && Math.abs(display) < 1e-16
            ? String(display)
            : display.toLocaleString("en-US", { minimumFractionDigits, maximumFractionDigits: 16 });
        return currency ? `${currency} ${value}` : `${value} (currency not supplied)`;
    };
    return { currency, amount };
}
//# sourceMappingURL=check-money.js.map