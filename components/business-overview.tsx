"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson } from "@/lib/clientJsonCache";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type Overview = {
  business: { id: string; name: string; currency: string };
  totals: {
    expenses: number;
    investments: number;
    incomes: number;
    fixedCostsMonthly: number;
  };
  cashFlow?: { cashIn: number; cashOut: number; cashBalance: number };
  summary?: { totalRevenue: number; totalExpenses: number; netProfit: number; profitMargin: number };
  thisMonth: { expenses: number; incomes: number; profitLoss: number };
  ytd: { expenses: number; incomes: number; profitLoss: number };
  budgetVsActual: { category: string; budget: number; actual: number; percentUsed: number }[];
  chartData: { month: string; label: string; expenses: number; income: number }[];
};

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function BusinessOverview({
  businessId,
  currency,
}: {
  businessId: string;
  currency: string;
}) {
  const overviewKey = `biz:overview:${businessId}`;
  const emptyOverview: Overview = {
    business: { id: businessId, name: "", currency: currency },
    totals: { expenses: 0, investments: 0, incomes: 0, fixedCostsMonthly: 0 },
    thisMonth: { expenses: 0, incomes: 0, profitLoss: 0 },
    ytd: { expenses: 0, incomes: 0, profitLoss: 0 },
    budgetVsActual: [],
    chartData: [],
  };
  const [data, setData] = useState<Overview>(() => getCachedJson<Overview>(overviewKey) ?? emptyOverview);

  useEffect(() => {
    fetchJsonCached<Overview>(overviewKey, `/api/businesses/${businessId}/overview`)
      .then((res) => { if (res) setData(res); })
      .catch(() => {});
  }, [businessId]);

  const summary = data.summary ?? {
    totalRevenue: data.totals.incomes,
    totalExpenses: data.totals.expenses + data.totals.fixedCostsMonthly * 12,
    netProfit: data.totals.incomes - data.totals.expenses,
    profitMargin: data.totals.incomes > 0 ? ((data.totals.incomes - data.totals.expenses) / data.totals.incomes) * 100 : 0,
  };
  const cashFlow = data.cashFlow ?? {
    cashIn: data.totals.investments + data.totals.incomes,
    cashOut: data.totals.expenses,
    cashBalance: data.totals.investments + data.totals.incomes - data.totals.expenses,
  };

  const mainCards = [
    { title: "Total Investment", value: data.totals.investments, currency },
    { title: "Total Revenue", value: summary.totalRevenue, currency },
    { title: "Total Expenses", value: data.totals.expenses, currency },
    { title: "Net Profit", value: summary.netProfit, currency, negative: true },
    { title: "Cash Balance", value: cashFlow.cashBalance, currency, negative: true },
  ];

  const cards = [
    ...mainCards,
    { title: "This month – Expenses", value: data.thisMonth.expenses, currency },
    { title: "This month – Income", value: data.thisMonth.incomes, currency },
    { title: "This month – P&L", value: data.thisMonth.profitLoss, currency },
    { title: "Fixed costs (monthly)", value: data.totals.fixedCostsMonthly, currency },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.title} className="card card-hover group relative overflow-hidden p-5">
            <div
              aria-hidden
              className="absolute -left-20 -top-20 h-40 w-40 rounded-full bg-[var(--primary)] opacity-10 blur-2xl transition-opacity duration-300 group-hover:opacity-20"
            />
            <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-[var(--primary)] opacity-30" />
            <p className="relative text-sm text-[var(--muted)]">{c.title}</p>
            <p
              className={`relative mt-1 text-xl font-semibold ${
                (c.title.includes("P&L") && c.value < 0) || ("negative" in c && c.negative && c.value < 0)
                  ? "text-[var(--danger)]"
                  : "text-[var(--foreground)]"
              }`}
            >
              {formatMoney(c.value, c.currency)}
            </p>
          </div>
        ))}
      </div>

      {data.budgetVsActual.length > 0 && (
        <div className="card card-hover p-5">
          <h3 className="section-heading mb-3">
            Budget vs actual (this month)
          </h3>
          <div className="space-y-2">
            {data.budgetVsActual.map((b) => (
              <div key={b.category} className="flex items-center gap-4">
                <span className="w-24 text-[var(--foreground)] text-sm">
                  {b.category}
                </span>
                <span className="text-sm text-[var(--muted)]">
                  {formatMoney(b.actual, currency)} / {formatMoney(b.budget, currency)}
                </span>
                <span
                  className={`text-sm font-medium ${
                    b.percentUsed > 100 ? "text-[var(--danger)]" : "text-[var(--foreground)]"
                  }`}
                >
                  {b.percentUsed.toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.chartData.length > 0 && (
        <div className="card card-hover p-5">
          <h3 className="section-heading mb-3">
            Last 6 months
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chartData}>
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip
                  formatter={(value: number) => formatMoney(value, currency)}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label}
                />
                <Legend />
                <Bar dataKey="income" fill="#0d9488" name="Income" />
                <Bar dataKey="expenses" fill="#dc2626" name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
