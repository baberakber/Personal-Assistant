"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type Income = {
  id: string;
  amount: number;
  date: string;
  source: string | null;
  description: string | null;
};

function formatDate(s: string) {
  return new Date(s).toLocaleDateString();
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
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

export default function BusinessIncomesPage() {
  const params = useParams();
  const businessId = params.id as string;
  const itemsKey = `biz:incomes:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;
  const businessInfoKey = `biz:info:${businessId}`;

  const [items, setItems] = useState<Income[]>(
    () => (getCachedJson<Income[]>(itemsKey) ?? []) as Income[]
  );
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<Income[]>(itemsKey) === undefined);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [source, setSource] = useState("");
  const [description, setDescription] = useState("");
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

    fetchJsonCached<Income[]>(itemsKey, `/api/incomes?businessId=${businessId}`)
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

  async function refreshIncomes() {
    setLoading(getCachedJson<Income[]>(itemsKey) === undefined);
    const data = await refetchJson<Income[]>(itemsKey, `/api/incomes?businessId=${businessId}`);
    if (Array.isArray(data)) setItems(data);
    setLoading(false);
  }

  function resetForm() {
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setSource("");
    setDescription("");
    setShowForm(false);
    setEditingId(null);
  }

  function startEdit(inc: Income) {
    setEditingId(inc.id);
    setAmount(String(inc.amount));
    setDate(new Date(inc.date).toISOString().slice(0, 10));
    setSource(inc.source ?? "");
    setDescription(inc.description ?? "");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        amount: parseFloat(amount),
        date: new Date(date).toISOString(),
        source: source || null,
        description: description || null,
      };
      const url = editingId ? `/api/incomes/${editingId}` : "/api/incomes";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? payload : { businessId, ...payload }),
      });
      if (!res.ok) return;
      resetForm();
      await refreshIncomes();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this income?")) return;
    await fetch(`/api/incomes/${id}`, { method: "DELETE" });
    await refreshIncomes();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">
          Income / Revenue
        </h2>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700"
        >
          {showForm ? "Cancel" : "Add income"}
        </button>
      </div>
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-4">
            {editingId ? "Edit income" : "Add income"}
          </h3>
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
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Source
            </label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="e.g. Sales"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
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
                Date
              </th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Amount
              </th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Source
              </th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Description
              </th>
              <th className="p-3 w-20" />
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr
                key={e.id}
                className="border-b border-slate-100 dark:border-slate-700/50"
              >
                <td className="p-3 text-slate-900 dark:text-white">
                  {formatDate(e.date)}
                </td>
                <td className="p-3 font-medium text-green-700 dark:text-green-400">
                  {formatMoney(e.amount, currency)}
                </td>
                <td className="p-3 text-slate-600 dark:text-slate-400">
                  {e.source ?? "—"}
                </td>
                <td className="p-3 text-slate-600 dark:text-slate-400">
                  {e.description ?? "—"}
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(e)}
                      className="text-blue-600 dark:text-blue-400 text-sm hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(e.id)}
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
            No income entries yet. Add one above.
          </p>
        )}
      </div>
    </div>
  );
}
