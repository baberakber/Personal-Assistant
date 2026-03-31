"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson } from "@/lib/clientJsonCache";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

type Overview = {
  business: { currency: string };
  summary?: { totalRevenue: number; totalExpenses: number; netProfit: number; profitMargin: number };
  totals: { expenses: number; incomes: number; fixedCostsMonthly: number };
  thisMonth: { expenses: number; incomes: number; profitLoss: number };
  ytd: { expenses: number; incomes: number; profitLoss: number };
  chartData: { month: string; label: string; expenses: number; income: number }[];
  budgetVsActual?: { category: string; actual: number }[];
};

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

const CHART_COLORS = ["#0d9488", "#059669", "#475569", "#dc2626", "#d97706", "#0891b2"];

export default function BusinessAnalyticsPage() {
  const params = useParams();
  const businessId = params.id as string;
  const overviewKey = `biz:overview:${businessId}`;

  const emptyOverview: Overview = {
    business: { currency: "USD" },
    totals: { expenses: 0, incomes: 0, fixedCostsMonthly: 0 },
    thisMonth: { expenses: 0, incomes: 0, profitLoss: 0 },
    ytd: { expenses: 0, incomes: 0, profitLoss: 0 },
    chartData: [],
  };
  const [data, setData] = useState<Overview>(() => getCachedJson<Overview>(overviewKey) ?? emptyOverview);
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<Overview>(overviewKey) === undefined);

  useEffect(() => {
    fetchJsonCached<Overview>(overviewKey, `/api/businesses/${businessId}/overview`)
      .then((res) => {
        if (res) setData(res);
      })
      .finally(() => setLoading(false));
  }, [businessId]);


  const currency = data.business.currency;
  const summary = data.summary ?? {
    totalRevenue: data.totals.incomes,
    totalExpenses: data.totals.expenses,
    netProfit: data.totals.incomes - data.totals.expenses,
    profitMargin: data.totals.incomes > 0 ? ((data.totals.incomes - data.totals.expenses) / data.totals.incomes) * 100 : 0,
  };

  const profitChartData = (data.chartData ?? []).map((d) => ({
    ...d,
    profit: d.income - d.expenses,
  }));

  const expenseCategoryData = (data.budgetVsActual ?? []).map((b) => ({
    name: b.category,
    value: b.actual,
  }));

  return (
    <div className="space-y-6">
      <h2 className="section-heading">Analytics</h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">Total Revenue</p>
          <p className="text-xl font-semibold mt-1 text-[var(--foreground)]">
            {formatMoney(summary.totalRevenue, currency)}
          </p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">Total Expenses</p>
          <p className="text-xl font-semibold mt-1 text-[var(--danger)]">
            {formatMoney(summary.totalExpenses, currency)}
          </p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">Net Profit</p>
          <p
            className={`text-xl font-semibold mt-1 ${
              summary.netProfit >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"
            }`}
          >
            {formatMoney(summary.netProfit, currency)}
          </p>
        </div>
        <div className="card card-hover p-5">
          <p className="text-sm text-[var(--muted)]">Profit Margin</p>
          <p className="text-xl font-semibold mt-1 text-[var(--foreground)]">
            {summary.profitMargin.toFixed(1)}%
          </p>
        </div>
      </div>

      {profitChartData.length > 0 && (
        <div className="card card-hover p-5">
          <h3 className="section-heading mb-3">Monthly profit</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitChartData}>
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip
                  formatter={(value: number) => formatMoney(value, currency)}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label}
                />
                <Legend />
                <Bar dataKey="profit" fill="#0d9488" name="Profit" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {data.chartData?.length > 0 && (
        <div className="card card-hover p-5">
          <h3 className="section-heading mb-3">Revenue vs expenses (last 6 months)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chartData}>
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip
                  formatter={(value: number) => formatMoney(value, currency)}
                />
                <Legend />
                <Bar dataKey="income" fill="#0d9488" name="Revenue" />
                <Bar dataKey="expenses" fill="#dc2626" name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {expenseCategoryData.length > 0 && (
        <div className="card card-hover p-5">
          <h3 className="section-heading mb-3">Expense by category (this month)</h3>
          <div className="h-64 flex items-center gap-4">
            <ResponsiveContainer width="50%" height="100%">
              <PieChart>
                <Pie
                  data={expenseCategoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {expenseCategoryData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatMoney(v, currency)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1">
              {expenseCategoryData.map((c, i) => (
                <div key={c.name} className="flex items-center gap-2 text-sm">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                  />
                  <span className="text-[var(--foreground)]">{c.name}</span>
                  <span className="text-[var(--muted)]">{formatMoney(c.value, currency)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
