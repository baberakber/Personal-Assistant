"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import Link from "next/link";

type BizSummary = {
  id: string;
  name: string;
  currency: string;
  expenses: number;
  incomes: number;
  fixedMonthly: number;
  profitLoss: number;
};

export default function BusinessComparisonCard() {
  const [data, setData] = useState<BizSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/businesses/comparison")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setData(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);

  if (loading || data.length < 2) return null;

  return (
    <div className="card card-hover p-6 shadow-app">
      <h3 className="section-heading mb-4">Business comparison (this month)</h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v: number) => `$${v.toFixed(0)}`} />
            <Legend />
            <Bar dataKey="incomes" name="Income" fill="#22c55e" />
            <Bar dataKey="expenses" name="Expenses" fill="#ef4444" />
            <Bar dataKey="profitLoss" name="P&L" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((b) => (
          <Link
            key={b.id}
            href={`/dashboard/business/${b.id}`}
            className="block rounded-app-sm border border-[var(--border)] p-3 card-hover"
          >
            <p className="font-medium text-[var(--foreground)] text-sm">{b.name}</p>
            <p className={`text-sm font-semibold mt-1 ${b.profitLoss >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
              P&L: ${b.profitLoss.toFixed(0)}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
