"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson } from "@/lib/clientJsonCache";

type Overview = {
  business: { currency: string };
  summary?: { totalRevenue: number; totalExpenses: number; netProfit: number; profitMargin: number };
  totals: { expenses: number; incomes: number; fixedCostsMonthly: number };
  thisMonth: { expenses: number; incomes: number; profitLoss: number };
  ytd: { expenses: number; incomes: number; profitLoss: number };
};

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function BusinessProfitLossPage() {
  const params = useParams();
  const businessId = params.id as string;
  const overviewKey = `biz:overview:${businessId}`;

  const emptyOverview: Overview = {
    business: { currency: "USD" },
    totals: { expenses: 0, incomes: 0, fixedCostsMonthly: 0 },
    thisMonth: { expenses: 0, incomes: 0, profitLoss: 0 },
    ytd: { expenses: 0, incomes: 0, profitLoss: 0 },
  };
  const [data, setData] = useState<Overview>(() => getCachedJson<Overview>(overviewKey) ?? emptyOverview);
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<Overview>(overviewKey) === undefined);

  useEffect(() => {
    fetchJsonCached<Overview>(overviewKey, `/api/businesses/${businessId}/overview`)
      .then((res) => setData(res ?? emptyOverview))
      .finally(() => setLoading(false));
  }, [businessId]);


  const currency = data.business.currency;
  const summary = data.summary ?? {
    totalRevenue: data.totals.incomes,
    totalExpenses: data.totals.expenses + data.totals.fixedCostsMonthly * 12,
    netProfit: data.totals.incomes - data.totals.expenses - data.totals.fixedCostsMonthly * 12,
    profitMargin: 0,
  };

  const rows = [
    { label: "Total Revenue", value: summary.totalRevenue },
    { label: "− Total Expenses", value: -data.totals.expenses },
    { label: "− Fixed Costs (YTD equiv)", value: -data.totals.fixedCostsMonthly * (new Date().getMonth() + 1) },
  ];

  return (
    <div className="space-y-6">
      <h2 className="section-heading">Profit & Loss</h2>
      <p className="text-[var(--muted)] text-sm">
        Profit = Income − Expenses − Fixed Costs
      </p>
      <div className="card overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Item</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)] text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-[var(--border)]">
                <td className="p-3 text-[var(--foreground)]">{r.label}</td>
                <td
                  className={`p-3 text-right font-medium ${
                    r.value < 0 ? "text-[var(--danger)]" : "text-[var(--foreground)]"
                  }`}
                >
                  {formatMoney(r.value, currency)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[var(--border)] bg-[var(--muted-bg)]">
              <td className="p-3 font-semibold text-[var(--foreground)]">Net Profit</td>
              <td
                className={`p-3 text-right font-semibold ${
                  summary.netProfit >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"
                }`}
              >
                {formatMoney(summary.netProfit, currency)}
              </td>
            </tr>
            <tr className="bg-[var(--muted-bg)]">
              <td className="p-3 text-sm text-[var(--muted)]">Profit Margin</td>
              <td className="p-3 text-right font-medium text-[var(--foreground)]">
                {summary.profitMargin.toFixed(1)}%
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">This month P&L</p>
          <p
            className={`text-xl font-semibold mt-1 ${
              data.thisMonth.profitLoss >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"
            }`}
          >
            {formatMoney(data.thisMonth.profitLoss, currency)}
          </p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">YTD P&L</p>
          <p
            className={`text-xl font-semibold mt-1 ${
              data.ytd.profitLoss >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"
            }`}
          >
            {formatMoney(data.ytd.profitLoss, currency)}
          </p>
        </div>
      </div>
    </div>
  );
}
