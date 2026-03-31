"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type FixedCost = {
  id: string;
  description: string;
  amount: number;
  frequency: string;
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

export default function BusinessFixedCostsPage() {
  const params = useParams();
  const businessId = params.id as string;
  const itemsKey = `biz:fixed-costs:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;
  const businessInfoKey = `biz:info:${businessId}`;

  const [items, setItems] = useState<FixedCost[]>(
    () => (getCachedJson<FixedCost[]>(itemsKey) ?? []) as FixedCost[]
  );
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<FixedCost[]>(itemsKey) === undefined);
  const [showForm, setShowForm] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"weekly" | "monthly" | "yearly">("monthly");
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

    fetchJsonCached<FixedCost[]>(itemsKey, `/api/fixed-costs?businessId=${businessId}`)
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

  async function refreshFixedCosts() {
    setLoading(getCachedJson<FixedCost[]>(itemsKey) === undefined);
    const data = await refetchJson<FixedCost[]>(itemsKey, `/api/fixed-costs?businessId=${businessId}`);
    if (Array.isArray(data)) setItems(data);
    setLoading(false);
  }

  function resetForm() {
    setDescription("");
    setAmount("");
    setFrequency("monthly");
    setShowForm(false);
    setEditingId(null);
  }

  function startEdit(fc: FixedCost) {
    setEditingId(fc.id);
    setDescription(fc.description);
    setAmount(String(fc.amount));
    setFrequency(fc.frequency as "weekly" | "monthly" | "yearly");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        description,
        amount: parseFloat(amount),
        frequency,
      };
      const url = editingId ? `/api/fixed-costs/${editingId}` : "/api/fixed-costs";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? payload : { businessId, ...payload }),
      });
      if (!res.ok) return;
      resetForm();
      await refreshFixedCosts();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this fixed cost?")) return;
    await fetch(`/api/fixed-costs/${id}`, { method: "DELETE" });
    await refreshFixedCosts();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">
          Fixed costs
        </h2>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700"
        >
          {showForm ? "Cancel" : "Add fixed cost"}
        </button>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Recurring costs (rent, salaries, subscriptions) used in P&L.
      </p>
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-4">
            {editingId ? "Edit fixed cost" : "Add fixed cost"}
          </h3>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Rent"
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
              Frequency
            </label>
            <select
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value as "weekly" | "monthly" | "yearly")
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2"
            >
              <option value="weekly">Weekly</option>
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
                Description
              </th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Amount
              </th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Frequency
              </th>
              <th className="p-3 w-20" />
            </tr>
          </thead>
          <tbody>
            {items.map((fc) => (
              <tr
                key={fc.id}
                className="border-b border-slate-100 dark:border-slate-700/50"
              >
                <td className="p-3 text-slate-900 dark:text-white">
                  {fc.description}
                </td>
                <td className="p-3 font-medium text-slate-900 dark:text-white">
                  {formatMoney(fc.amount, currency)} / {fc.frequency}
                </td>
                <td className="p-3 text-slate-600 dark:text-slate-400 capitalize">
                  {fc.frequency}
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(fc)}
                      className="text-blue-600 dark:text-blue-400 text-sm hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(fc.id)}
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
            No fixed costs yet. Add one above.
          </p>
        )}
      </div>
    </div>
  );
}
