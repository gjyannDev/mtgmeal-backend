export const parseSignatureHeader = (header: string) => {
  return header.split(",").reduce((acc: Record<string, string>, part) => {
    const [k, v] = part.split("=");
    if (k && v) acc[k] = v;
    return acc;
  }, {});
};

// Helper: integer-safe split into `n` parts where first few get +1 remainder
export const splitIntegerEven = (total: number, n: number): number[] => {
  const parts: number[] = new Array(n).fill(0);
  if (n <= 0) return parts;
  const base = Math.floor(total / n);
  let rem = total - base * n; // remainder >= 0 and < n
  for (let i = 0; i < n; i++) {
    parts[i] = base + (rem > 0 ? 1 : 0);
    if (rem > 0) rem--;
  }
  return parts;
};

export const buildMatchStage = (conditions: Record<string, any>) => {
  return Object.fromEntries(
    Object.entries(conditions).filter(([_, value]) => {
      if (value === undefined || value === null) return false;
      if (typeof value === "string" && value.trim() === "") return false;
      if (
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.keys(value).length === 0
      )
        return false;
      return true;
    }),
  );
};

export function toCentavos(amount: number): number {
  return Math.round(amount * 100);
}

export function formatCurrencyAmount(amount: number): string {
  // Assuming amount is in centavos
  const value = amount / 100;
  return value.toLocaleString("en-US");
}
