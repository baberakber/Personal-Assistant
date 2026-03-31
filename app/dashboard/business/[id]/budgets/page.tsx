"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type Budget = {
  id: string;
  category: string | null;
  amount: number;
  period: string;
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

export default function BusinessBudgetsPage() {
  const params = useParams();
  const businessId = params.id as string;
  const itemsKey = `biz:budgets:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;
  const businessInfoKey = `biz:info:${businessId}`;

  const [items, setItems] = useState<Budget[]>(
    () => (getCachedJson<Budget[]>(itemsKey) ?? []) as Budget[]
  );
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<Budget[]>(itemsKey) === undefined);
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [submitting, setSubmitting] = useState(false);
  const [currency, setCurrency] = useState<string>(() =>
    coerceCachedCurrency(getCachedJson<unknown>(currencyKey))
  );
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchJsonCached<{ currency?: unknown }>(businessInfoKey, `/api/businesses/${businessId}`).then((b) => {
      if (cancelled) return;
      if (typeof b?.currency === "string" && b.currency) {
        setCurrency(b.currency);
        setCachedJson(currencyKey, b.currency);
      }
    });

    fetchJsonCached<Budget[]>(itemsKey, `/api/budgets?businessId=${businessId}`)
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data)) setItems(data);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [businessId]);

  async function refreshBudgets() {
    setLoading(getCachedJson<Budget[]>(itemsKey) === undefined);
    const data = await refetchJson<Budget[]>(itemsKey, `/api/budgets?businessId=${businessId}`);
    if (Array.isArray(data)) setItems(data);
    setLoading(false);
  }

  function resetForm() {
    setCategory("");
    setAmount("");
    setPeriod("monthly");
    setShowForm(false);
    setEditingId(null);
  }

  function startEdit(b: Budget) {
    setEditingId(b.id);
    setCategory(b.category ?? "");
    setAmount(String(b.amount));
    setPeriod((b.period === "yearly" ? "yearly" : "monthly") as "monthly" | "yearly");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        category: category || null,
        amount: parseFloat(amount),
        period,
      };
      const url = editingId ? `/api/budgets/${editingId}` : "/api/budgets";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? payload : { businessId, ...payload }),
      });
      if (!res.ok) return;
      resetForm();
      await refreshBudgets();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this budget?")) return;
    await fetch(`/api/budgets/${id}`, { method: "DELETE" });
    await refreshBudgets();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">
          Budgets
        </h2>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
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
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-4">
            {editingId ? "Edit budget" : "Add budget"}
          </h3>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Category (optional, leave blank for total)
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Marketing"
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
              {submitting ? (editingId ? "Saving…" : "Adding…") : editingId ? "Save" : "Add"}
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(b)}
                      className="text-blue-600 dark:text-blue-400 text-sm hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="text-red-600 dark:text-red-400 text-sm hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="p-4 text-slate-500 dark:text-slate-400 text-sm">
            No budgets yet. Add one above. Budget vs actual is shown on the
            Overview tab.
          </p>
        )}
      </div>
    </div>
  );
}
