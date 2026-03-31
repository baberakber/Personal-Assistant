"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getCachedJson, invalidateCachedJson, setCachedJson } from "@/lib/clientJsonCache";

type InitialExpense = {
  id: string;
  amount: number;
  date: string;
  category: string | null;
  description: string | null;
  vendor: string | null;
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

export default function BusinessInitialExpensePage() {
  const params = useParams();
  const businessId = params.id as string;
  const itemsKey = `biz:initial-expenses:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;

  const cachedItems = getCachedJson<InitialExpense[]>(itemsKey);

  const [items, setItems] = useState<InitialExpense[]>(() => cachedItems ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedItems === undefined);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [currency, setCurrency] = useState<string>(() =>
    coerceCachedCurrency(getCachedJson<unknown>(currencyKey))
  );
  const [editingId, setEditingId] = useState<string | null>(null);

  async function safeFetchJson<T>(input: string): Promise<{ status: number; data: T | null; text: string }> {
    const r = await fetch(input);
    const text = await r.text();
    if (!text.trim()) {
      return { status: r.status, data: null, text: "" };
    }
    try {
      const parsed = JSON.parse(text) as T;
      return { status: r.status, data: parsed, text };
    } catch {
      return { status: r.status, data: null, text };
    }
  }

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const existing = getCachedJson<unknown>(currencyKey);
    if (existing !== undefined) {
      const existingCurrency = coerceCachedCurrency(existing);
      setCurrency(existingCurrency);
      // Normalize cache in case it contains the full business object.
      if (typeof existing !== "string") setCachedJson(currencyKey, existingCurrency);
      return;
    }

    safeFetchJson<{ currency?: string }>(`/api/businesses/${businessId}`).then(({ status, data }) => {
      if (cancelled) return;
      if (status === 401) {
        setError("Please log in to view this business.");
        return;
      }
      if (typeof data?.currency === "string" && data.currency) {
        setCachedJson(currencyKey, data.currency);
        setCurrency(data.currency);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [businessId]);

  async function load(force = false) {
    setError(null);
    const existing = getCachedJson<InitialExpense[]>(itemsKey);
    if (!force && existing) {
      setItems(existing);
      setLoading(false);
      return;
    }

    // Only show spinner if we don't already have cached data.
    if (existing === undefined) setLoading(true);

    try {
      const { status, data } = await safeFetchJson<InitialExpense[]>(
        `/api/initial-expenses?businessId=${encodeURIComponent(businessId)}`
      );

      if (status === 401) {
        setError("Please log in to view this business.");
        return;
      }

      if (Array.isArray(data)) {
        setItems(data);
        setCachedJson(itemsKey, data);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load initial expenses");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setError(null);
    load(false);
  }, [businessId]);

  function resetForm() {
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setCategory("");
    setDescription("");
    setVendor("");
    setShowForm(false);
    setEditingId(null);
  }

  function startEdit(item: InitialExpense) {
    setEditingId(item.id);
    setAmount(String(item.amount));
    setDate(new Date(item.date).toISOString().slice(0, 10));
    setCategory(item.category ?? "");
    setDescription(item.description ?? "");
    setVendor(item.vendor ?? "");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        amount: parseFloat(amount),
        date: new Date(date).toISOString(),
        category: category || null,
        description: description || null,
        vendor: vendor || null,
      };
      const url = editingId ? `/api/initial-expenses/${editingId}` : "/api/initial-expenses";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? payload : { businessId, ...payload }),
      });
      if (!res.ok) {
        setError("Failed to save initial expense.");
        return;
      }
      resetForm();
      // Force refresh after mutations.
      invalidateCachedJson(itemsKey);
      await load(true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this initial expense?")) return;
    await fetch(`/api/initial-expenses/${id}`, { method: "DELETE" });
    invalidateCachedJson(itemsKey);
    await load(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Initial expense</h2>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="btn-primary"
        >
          {showForm ? "Cancel" : "Add initial expense"}
        </button>
      </div>
      {error && (
        <p className="text-sm text-[var(--danger)] bg-[var(--danger-bg)] rounded-app-sm px-3 py-2">
          {error}
        </p>
      )}
      <p className="text-sm text-[var(--muted)]">
        One-time startup or setup costs for the company (e.g. registration, equipment, deposits).
      </p>
      {showForm && (
        <form onSubmit={handleSubmit} className="card p-5 space-y-4">
          <h3 className="text-lg font-medium text-[var(--foreground)]">
            {editingId ? "Edit initial expense" : "Add initial expense"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Amount</label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Registration"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Vendor</label>
              <input
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional"
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? (editingId ? "Saving…" : "Adding…") : editingId ? "Save" : "Add"}
          </button>
        </form>
      )}
      <div className="card overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Date</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Amount</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Category</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Vendor</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Description</th>
              <th className="p-3 w-28" />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-[var(--border)] last:border-0">
                <td className="p-3 text-[var(--foreground)]">{formatDate(item.date)}</td>
                <td className="p-3 font-medium text-[var(--foreground)]">{formatMoney(item.amount, currency)}</td>
                <td className="p-3 text-[var(--muted)]">{item.category ?? "—"}</td>
                <td className="p-3 text-[var(--muted)]">{item.vendor ?? "—"}</td>
                <td className="p-3 text-[var(--muted)] max-w-[200px] truncate" title={item.description ?? undefined}>
                  {item.description ?? "—"}
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="text-sm text-[var(--primary)] hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-sm text-[var(--danger)] hover:underline"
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
          <p className="p-4 text-[var(--muted)] text-sm">No initial expenses yet. Add one above.</p>
        )}
      </div>
    </div>
  );
}
