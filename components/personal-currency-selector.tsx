"use client";

import { useEffect, useState } from "react";
import { CURRENCIES } from "@/lib/currencies";
import { fetchJsonCached, getCachedJson, setCachedJson } from "@/lib/clientJsonCache";

const CACHE_KEY = "personal:user-currency";

export default function PersonalCurrencySelector() {
  const cached = getCachedJson<{ currency?: string }>(CACHE_KEY);
  const [currency, setCurrency] = useState<string>(() => cached?.currency ?? "USD");
  const [loading, setLoading] = useState(() => cached === undefined);

  useEffect(() => {
    fetchJsonCached<{ currency?: string }>(CACHE_KEY, "/api/user/currency")
      .then((d) => {
        if (d?.currency) setCurrency(d.currency);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleChange(value: string) {
    setCurrency(value);
    setCachedJson(CACHE_KEY, { currency: value });
    await fetch("/api/user/currency", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency: value }),
    });
  }

  if (loading) return null;

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-[var(--muted)] font-medium">Currency</label>
      <select
        value={currency}
        onChange={(e) => handleChange(e.target.value)}
        className="input-field w-auto min-w-[5.5rem] py-1.5 text-sm"
        aria-label="Personal currency"
      >
        {CURRENCIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.value}
          </option>
        ))}
      </select>
    </div>
  );
}
