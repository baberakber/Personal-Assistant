"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type Expense = {
  id: string;
  amount: number;
  date: string;
  category: string | null;
  description: string | null;
};

function formatDate(s: string) { return new Date(s).toLocaleDateString(); }
function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
}

function coerceCachedCurrency(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "currency" in value) {
    const currency = (value as { currency?: unknown }).currency;
    if (typeof currency === "string") return currency;
  }
  return "USD";
}

function downloadCSV(items: Expense[], currency: string) {
  const rows = [
    ["Date", "Amount", "Currency", "Category", "Description"],
    ...items.map((e) => [formatDate(e.date), e.amount.toString(), currency, e.category ?? "", e.description ?? ""]),
  ];
  const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "expenses.csv"; a.click();
  URL.revokeObjectURL(url);
}

export default function BusinessExpensesPage() {
  const params = useParams();
  const businessId = params.id as string;
  const expensesKey = `biz:expenses:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;
  const businessInfoKey = `biz:info:${businessId}`;

  const [expenses, setExpenses] = useState<Expense[]>(
    () => (getCachedJson<Expense[]>(expensesKey) ?? []) as Expense[]
  );
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<Expense[]>(expensesKey) === undefined);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [currency, setCurrency] = useState<string>(() =>
    coerceCachedCurrency(getCachedJson<unknown>(currencyKey))
  );
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editDate, setEditDate] = useState("");

  useEffect(() => {
    let cancelled = false;

    // Currency refresh (cheap) - keep last value while updating.
    fetchJsonCached<{ currency?: unknown }>(businessInfoKey, `/api/businesses/${businessId}`).then((b) => {
      if (cancelled) return;
      if (typeof b?.currency === "string" && b.currency) {
        setCurrency(b.currency);
        setCachedJson(currencyKey, b.currency);
      }
    });

    fetchJsonCached<Expense[]>(expensesKey, `/api/expenses?businessId=${businessId}`)
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data)) setExpenses(data);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [businessId]);

  async function refreshExpenses() {
    // Don't flip loading to true if we already have cached data.
    setLoading(getCachedJson<Expense[]>(expensesKey) === undefined);
    const data = await refetchJson<Expense[]>(expensesKey, `/api/expenses?businessId=${businessId}`);
    if (Array.isArray(data)) setExpenses(data);
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, amount: parseFloat(amount), date: new Date(date).toISOString(), category: category || undefined, description: description || undefined }),
      });
      if (!res.ok) return;
      setAmount("");
      setDate(new Date().toISOString().slice(0, 10));
      setCategory("");
      setDescription("");
      setShowForm(false);
      await refreshExpenses();
    } finally { setSubmitting(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this expense?")) return;
    await fetch(`/api/expenses/${id}`, { method: "DELETE" });
    await refreshExpenses();
  }

  function startEdit(e: Expense) {
    setEditId(e.id);
    setEditAmount(e.amount.toString());
    setEditCategory(e.category ?? "");
    setEditDesc(e.description ?? "");
    setEditDate(new Date(e.date).toISOString().slice(0, 10));
  }

  async function handleEditSave(id: string) {
    await fetch(`/api/expenses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: parseFloat(editAmount),
        date: new Date(editDate).toISOString(),
        category: editCategory || null,
        description: editDesc || null,
      }),
    });
    setEditId(null);
    await refreshExpenses();
  }

  const filtered = expenses.filter((e) => {
    const d = new Date(e.date);
    if (filterFrom && d < new Date(filterFrom)) return false;
    if (filterTo && d > new Date(filterTo + "T23:59:59")) return false;
    return true;
  });
  const total = filtered.reduce((a, e) => a + e.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="section-heading">Expenses</h2>
        <div className="flex gap-2">
          <button onClick={() => downloadCSV(filtered, currency)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
            Export CSV
          </button>
          <button onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700">
            {showForm ? "Cancel" : "Add expense"}
          </button>
        </div>
      </div>

      {/* Date filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600 dark:text-slate-400">From</label>
          <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600 dark:text-slate-400">To</label>
          <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
        </div>
        {(filterFrom || filterTo) && (
          <button onClick={() => { setFilterFrom(""); setFilterTo(""); }} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">Clear</button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount</label>
            <input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Supplies"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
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
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Date</th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Amount</th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Category</th>
              <th className="p-3 text-sm font-medium text-slate-700 dark:text-slate-300">Description</th>
              <th className="p-3 w-32" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              editId === e.id ? (
                <tr key={e.id} className="border-b border-blue-100 dark:border-blue-700/50 bg-blue-50 dark:bg-blue-900/20">
                  <td className="p-2">
                    <input type="date" value={editDate} onChange={(ev) => setEditDate(ev.target.value)}
                      className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
                  </td>
                  <td className="p-2">
                    <input type="number" step="0.01" value={editAmount} onChange={(ev) => setEditAmount(ev.target.value)}
                      className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
                  </td>
                  <td className="p-2">
                    <input value={editCategory} onChange={(ev) => setEditCategory(ev.target.value)}
                      className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
                  </td>
                  <td className="p-2">
                    <input value={editDesc} onChange={(ev) => setEditDesc(ev.target.value)}
                      className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
                  </td>
                  <td className="p-2">
                    <div className="flex gap-2">
                      <button onClick={() => handleEditSave(e.id)} className="text-xs bg-blue-600 text-white rounded px-2 py-1">Save</button>
                      <button onClick={() => setEditId(null)} className="text-xs text-slate-600 dark:text-slate-400">Cancel</button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={e.id} className="border-b border-slate-100 dark:border-slate-700/50">
                  <td className="p-3 text-slate-900 dark:text-white">{formatDate(e.date)}</td>
                  <td className="p-3 font-medium text-slate-900 dark:text-white">{formatMoney(e.amount, currency)}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-400">{e.category ?? "—"}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-400">{e.description ?? "—"}</td>
                  <td className="p-3">
                    <div className="flex gap-3">
                      <button onClick={() => startEdit(e)} className="text-blue-600 dark:text-blue-400 text-sm hover:underline">Edit</button>
                      <button onClick={() => handleDelete(e.id)} className="text-red-600 dark:text-red-400 text-sm hover:underline">Delete</button>
                    </div>
                  </td>
                </tr>
              )
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-4 text-slate-500 dark:text-slate-400 text-sm">No expenses yet. Add one above.</p>}
        {filtered.length > 0 && (
          <div className="p-3 border-t border-slate-100 dark:border-slate-700/50 text-right">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Total: {formatMoney(total, currency)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
