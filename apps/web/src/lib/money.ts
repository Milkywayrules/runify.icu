const SIGNS: Record<string, string> = { IDR: "Rp" };

/** Rp350K, Rp1.4M, USD 45. Exact: an amount that does not shorten cleanly is written out. */
export function shortMoney(amount: number, currency: string) {
  const sign = SIGNS[currency] ?? `${currency} `;
  if (amount >= 1_000_000 && amount % 10_000 === 0) return `${sign}${amount / 1_000_000}M`;
  if (amount >= 1_000 && amount % 100 === 0 && amount < 1_000_000)
    return `${sign}${amount / 1_000}K`;
  return `${sign}${amount.toLocaleString("en-US")}`;
}

/** The lowest and highest of the amounts; null when none is known. */
export function moneyRange(amounts: (number | null)[], currency: string) {
  const known = amounts.filter((amount) => amount !== null);
  if (known.length === 0) return null;
  const low = Math.min(...known);
  const high = Math.max(...known);
  if (high === 0) return "Free";
  const first = low === 0 ? "Free" : shortMoney(low, currency);
  return low === high ? first : `${first} to ${shortMoney(high, currency)}`;
}
