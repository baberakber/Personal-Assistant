"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type Sub = {
  id: string;
  description: string;
  amount: number;
  frequency: string;
  nextDueDate: string | null;
  category: string | null;
};

function formatMoney(n: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
}

function daysUntil(d: string | null): number | null {
  if (!d) return null;
  const diff = new Date(d).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function SubscriptionsPage() {
  const cacheKey = "personal:subscriptions";
  const cachedSubs = getCachedJson<Sub[]>(cacheKey);

  const [subs, setSubs] = useState<Sub[]>(() => cachedSubs ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedSubs === undefined);
  const [showForm, setShowForm] = useState(false);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [nextDueDate, setNextDueDate] = useState("");
  const [category, setCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [currency, setCurrency] = useState("USD");

  function load() {
    setLoading(getCachedJson<Sub[]>(cacheKey) === undefined);
    void fetchJsonCached<Sub[]>(cacheKey, "/api/personal/subscriptions").then((data) => {
      if (Array.isArray(data)) setSubs(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<Sub[]>(cacheKey, "/api/personal/subscriptions");
    if (Array.isArray(data)) setSubs(data);
  }

  useEffect(() => {
    load();
  }, []);
  useEffect(() => { fetch("/api/user/currency").then((r) => r.json()).then((d) => setCurrency(d.currency ?? "USD")); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/personal/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: desc, amount: parseFloat(amount), frequency,
          nextDueDate: nextDueDate || undefined,
          category: category || undefined,
        }),
      });
      setDesc(""); setAmount(""); setNextDueDate(""); setCategory(""); setShowForm(false);
      await refresh();
    } finally { setSubmitting(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete subscription?")) return;
    await fetch(`/api/personal/subscriptions/${id}`, { method: "DELETE" });
    await refresh();
  }

  const monthlyTotal = subs.reduce((acc, s) => {
    if (s.frequency === "monthly") return acc + s.amount;
    if (s.frequency === "yearly") return acc + s.amount / 12;
    if (s.frequency === "weekly") return acc + s.amount * 4.33;
    return acc;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="section-heading">Subscriptions</h2>
          {subs.length > 0 && (
            <p className="text-sm text-slate-500 dark:text-slate-400">Monthly cost: {formatMoney(monthlyTotal, currency)}</p>
          )}
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700">
          {showForm ? "Cancel" : "Add subscription"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} required placeholder="e.g. Netflix"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount</label>
            <input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Frequency</label>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as "weekly" | "monthly" | "yearly")}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2">
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Next due date</label>
            <input type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Entertainment"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={submitting}
              className="rounded-lg bg-blue-600 text-white px-4 py-2 font-medium hover:bg-blue-700 disabled:opacity-50">
              {submitting ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Name</th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Amount</th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Frequency</th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Next due</th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Category</th>
              <th className="p-3 w-20" />
            </tr>
          </thead>
          <tbody>
            {subs.map((s) => {
              const days = daysUntil(s.nextDueDate);
              return (
                <tr key={s.id} className="border-b border-slate-100 dark:border-slate-700/50">
                  <td className="p-3 font-medium text-slate-900 dark:text-white">{s.description}</td>
                  <td className="p-3 text-slate-900 dark:text-white">{formatMoney(s.amount, currency)} / {s.frequency}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-400 capitalize">{s.frequency}</td>
                  <td className="p-3">
                    {s.nextDueDate ? (
                      <span className={`text-sm ${days !== null && days <= 7 ? "text-amber-600 dark:text-amber-400 font-medium" : "text-slate-600 dark:text-slate-400"}`}>
                        {new Date(s.nextDueDate).toLocaleDateString()}
                        {days !== null && days <= 7 && ` (${days}d)`}
                      </span>
                    ) : "—"}
                  </td>
                  <td className="p-3 text-slate-600 dark:text-slate-400">{s.category ?? "—"}</td>
                  <td className="p-3">
                    <button onClick={() => handleDelete(s.id)} className="text-red-600 dark:text-red-400 text-sm hover:underline">Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {subs.length === 0 && <p className="p-4 text-slate-500 dark:text-slate-400 text-sm">No subscriptions yet.</p>}
      </div>
    </div>
  );
}
