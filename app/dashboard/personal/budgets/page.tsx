"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type Budget = {
  id: string;
  category: string | null;
  amount: number;
  period: string;
};

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(amount);
}

export default function PersonalBudgetsPage() {
  const cacheKey = "personal:budgets";
  const cachedItems = getCachedJson<Budget[]>(cacheKey);

  const [items, setItems] = useState<Budget[]>(() => cachedItems ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedItems === undefined);
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [submitting, setSubmitting] = useState(false);
  const [currency, setCurrency] = useState("USD");

  function load() {
    setLoading(getCachedJson<Budget[]>(cacheKey) === undefined);
    void fetchJsonCached<Budget[]>(cacheKey, "/api/personal/budgets").then((data) => {
      if (Array.isArray(data)) setItems(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<Budget[]>(cacheKey, "/api/personal/budgets");
    if (Array.isArray(data)) setItems(data);
  }

  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    fetch("/api/user/currency").then((r) => r.json()).then((d) => setCurrency(d.currency ?? "USD"));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/personal/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: category || undefined,
          amount: parseFloat(amount),
          period,
        }),
      });
      if (!res.ok) return;
      setCategory("");
      setAmount("");
      setPeriod("monthly");
      setShowForm(false);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this budget?")) return;
    await fetch(`/api/personal/budgets/${id}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">
          Personal budgets
        </h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700"
        >
          {showForm ? "Cancel" : "Add budget"}
        </button>
      </div>
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Category (optional)
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Groceries"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Amount
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Period
            </label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as "monthly" | "yearly")}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2"
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 text-white px-4 py-2 font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
      )}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Category
              </th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Amount
              </th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Period
              </th>
              <th className="p-3 w-20" />
            </tr>
          </thead>
          <tbody>
            {items.map((b) => (
              <tr
                key={b.id}
                className="border-b border-slate-100 dark:border-slate-700/50"
              >
                <td className="p-3 text-slate-900 dark:text-white">
                  {b.category ?? "Total"}
                </td>
                <td className="p-3 font-medium text-slate-900 dark:text-white">
                  {formatMoney(b.amount, currency)}
                </td>
                <td className="p-3 text-slate-600 dark:text-slate-400 capitalize">
                  {b.period}
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
                    className="text-red-600 dark:text-red-400 text-sm hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="p-4 text-slate-500 dark:text-slate-400 text-sm">
            No budgets yet. Add one above.
          </p>
        )}
      </div>
    </div>
  );
}
