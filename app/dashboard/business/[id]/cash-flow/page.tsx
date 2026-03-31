"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson, setCachedJson } from "@/lib/clientJsonCache";

type CashFlowData = {
  cashIn: number;
  cashOut: number;
  cashBalance: number;
};

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function coerceCachedCurrency(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "currency" in value) {
    const currency = (value as { currency?: unknown }).currency;
    if (typeof currency === "string") return currency;
  }
  return "USD";
}

export default function BusinessCashFlowPage() {
  const params = useParams();
  const businessId = params.id as string;
  const cashFlowKey = `biz:cashflow:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;
  const businessInfoKey = `biz:info:${businessId}`;

  const [data, setData] = useState<CashFlowData>(() => getCachedJson<CashFlowData>(cashFlowKey) ?? { cashIn: 0, cashOut: 0, cashBalance: 0 });
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<CashFlowData>(cashFlowKey) === undefined);
  const [currency, setCurrency] = useState<string>(() =>
    coerceCachedCurrency(getCachedJson<unknown>(currencyKey))
  );

  useEffect(() => {
    fetchJsonCached<{ currency?: unknown }>(businessInfoKey, `/api/businesses/${businessId}`).then((b) => {
      if (typeof b?.currency === "string" && b.currency) {
        setCurrency(b.currency);
        setCachedJson(currencyKey, b.currency);
      }
    });

    fetchJsonCached<{ cashFlow?: CashFlowData }>(cashFlowKey, `/api/businesses/${businessId}/overview`)
      .then((res) => { if (res?.cashFlow) setData(res.cashFlow); })
      .finally(() => setLoading(false));
  }, [businessId]);


  return (
    <div className="space-y-6">
      <h2 className="section-heading">Cash Flow</h2>
      <p className="text-[var(--muted)] text-sm">
        Cash Flow = Cash In − Cash Out. Positive balance indicates liquidity.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">Cash In</p>
          <p className="text-xl font-semibold mt-1 text-[var(--success)]">
            {formatMoney(data.cashIn, currency)}
          </p>
          <p className="text-xs text-[var(--muted)] mt-1">Investments + Revenue</p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">Cash Out</p>
          <p className="text-xl font-semibold mt-1 text-[var(--danger)]">
            {formatMoney(data.cashOut, currency)}
          </p>
          <p className="text-xs text-[var(--muted)] mt-1">Expenses + Fixed Costs</p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">Cash Balance</p>
          <p
            className={`text-xl font-semibold mt-1 ${
              data.cashBalance >= 0 ? "text-[var(--foreground)]" : "text-[var(--danger)]"
            }`}
          >
            {formatMoney(data.cashBalance, currency)}
          </p>
          <p className="text-xs text-[var(--muted)] mt-1">Liquidity</p>
        </div>
      </div>
    </div>
  );
}
