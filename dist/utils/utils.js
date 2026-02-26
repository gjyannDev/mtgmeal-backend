"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildMatchStage = exports.splitIntegerEven = exports.parseSignatureHeader = void 0;
exports.toCentavos = toCentavos;
exports.formatCurrencyAmount = formatCurrencyAmount;
const parseSignatureHeader = (header) => {
    return header.split(",").reduce((acc, part) => {
        const [k, v] = part.split("=");
        if (k && v)
            acc[k] = v;
        return acc;
    }, {});
};
exports.parseSignatureHeader = parseSignatureHeader;
// Helper: integer-safe split into `n` parts where first few get +1 remainder
const splitIntegerEven = (total, n) => {
    const parts = new Array(n).fill(0);
    if (n <= 0)
        return parts;
    const base = Math.floor(total / n);
    let rem = total - base * n; // remainder >= 0 and < n
    for (let i = 0; i < n; i++) {
        parts[i] = base + (rem > 0 ? 1 : 0);
        if (rem > 0)
            rem--;
    }
    return parts;
};
exports.splitIntegerEven = splitIntegerEven;
const buildMatchStage = (conditions) => {
    return Object.fromEntries(Object.entries(conditions).filter(([_, value]) => {
        if (value === undefined || value === null)
            return false;
        if (typeof value === "string" && value.trim() === "")
            return false;
        if (typeof value === "object" &&
            !Array.isArray(value) &&
            Object.keys(value).length === 0)
            return false;
        return true;
    }));
};
exports.buildMatchStage = buildMatchStage;
function toCentavos(amount) {
    return Math.round(amount * 100);
}
function formatCurrencyAmount(amount) {
    // Assuming amount is in centavos
    const value = amount / 100;
    return value.toLocaleString("en-US");
}
