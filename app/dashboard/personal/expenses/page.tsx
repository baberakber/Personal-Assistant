"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type Expense = {
  id: string;
  amount: number;
  date: string;
  category: string | null;
  paymentMethod: string | null;
  description: string | null;
};

function formatDate(s: string) {
  return new Date(s).toLocaleDateString();
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(amount);
}

function downloadCSV(items: Expense[], currency: string) {
  const rows = [
    ["Date", "Amount", "Currency", "Category", "Payment", "Description"],
    ...items.map((e) => [
      formatDate(e.date),
      e.amount.toString(),
      currency,
      e.category ?? "",
      e.paymentMethod ?? "",
      e.description ?? "",
    ]),
  ];
  const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "personal-expenses.csv"; a.click();
  URL.revokeObjectURL(url);
}

export default function PersonalExpensesPage() {
  const cacheKey = "personal:expenses";
  const cachedItems = getCachedJson<Expense[]>(cacheKey);

  const [items, setItems] = useState<Expense[]>(() => cachedItems ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedItems === undefined);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [currency, setCurrency] = useState("USD");

  function load() {
    setLoading(getCachedJson<Expense[]>(cacheKey) === undefined);
    void fetchJsonCached<Expense[]>(cacheKey, "/api/personal/expenses").then((data) => {
      if (Array.isArray(data)) setItems(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<Expense[]>(cacheKey, "/api/personal/expenses");
    if (Array.isArray(data)) setItems(data);
    setLoading(false);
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
      const res = await fetch("/api/personal/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parseFloat(amount),
          date: new Date(date).toISOString(),
          category: category || undefined,
          paymentMethod: paymentMethod || undefined,
          description: description || undefined,
        }),
      });
      if (!res.ok) return;
      setAmount(""); setDate(new Date().toISOString().slice(0, 10)); setCategory(""); setPaymentMethod(""); setDescription(""); setShowForm(false);
      await refresh();
    } finally { setSubmitting(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this expense?")) return;
    await fetch(`/api/personal/expenses/${id}`, { method: "DELETE" });
    await refresh();
  }

  const filtered = items.filter((e) => {
    const d = new Date(e.date);
    if (filterFrom && d < new Date(filterFrom)) return false;
    if (filterTo && d > new Date(filterTo + "T23:59:59")) return false;
    return true;
  });

  const total = filtered.reduce((a, e) => a + e.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="section-heading">Personal expenses</h2>
        <div className="flex gap-2">
          <button onClick={() => downloadCSV(filtered, currency)}
            className="btn-secondary">
            Export CSV
          </button>
          <button onClick={() => setShowForm(!showForm)}
            className="btn-primary">
            {showForm ? "Cancel" : "Add expense"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-[var(--muted)]">From</label>
          <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)}
            className="input-field" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-[var(--muted)]">To</label>
          <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)}
            className="input-field" />
        </div>
        {(filterFrom || filterTo) && (
          <button onClick={() => { setFilterFrom(""); setFilterTo(""); }}
            className="text-sm text-[var(--primary)] hover:underline">Clear</button>
        )}
        {(filterFrom || filterTo) && (
          <span className="text-sm text-[var(--muted)] ml-auto">
            Total: <strong className="text-[var(--foreground)]">{formatMoney(total, currency)}</strong> ({filtered.length} items)
          </span>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit}
          className="card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Amount</label>
            <input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)}
              className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Category</label>
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Food, Transport, Bills"
              className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Payment method</label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input-field">
              <option value="">—</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Transfer">Transfer</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)}
              className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={submitting}
              className="btn-primary disabled:opacity-60">
              {submitting ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Date</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Amount</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Category</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Payment</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Description</th>
              <th className="p-3 w-20" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id} className="border-b border-[var(--border)]/50">
                <td className="p-3 text-[var(--foreground)]">{formatDate(e.date)}</td>
                <td className="p-3 font-medium text-[var(--foreground)]">{formatMoney(e.amount, currency)}</td>
                <td className="p-3 text-[var(--muted)]">{e.category ?? "—"}</td>
                <td className="p-3 text-[var(--muted)]">{e.paymentMethod ?? "—"}</td>
                <td className="p-3 text-[var(--muted)]">{e.description ?? "—"}</td>
                <td className="p-3">
                  <button onClick={() => handleDelete(e.id)} className="text-[var(--danger)] text-sm hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-4 text-[var(--muted)] text-sm">No expenses found.</p>}
        {filtered.length > 0 && (
          <div className="p-3 border-t border-[var(--border)]/50 text-right">
            <span className="text-sm font-medium text-[var(--foreground)]">Total: {formatMoney(total, currency)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
