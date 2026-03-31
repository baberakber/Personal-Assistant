/** Supported currencies for Business and Personal sections */
export const CURRENCIES = [
  { value: "USD", label: "USD (US Dollar)" },
  { value: "SAR", label: "SAR (Saudi Riyal)" },
  { value: "PKR", label: "PKR (Pakistani Rupee)" },
  { value: "EUR", label: "EUR (Euro)" },
  { value: "GBP", label: "GBP (British Pound)" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["value"];

export function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}
