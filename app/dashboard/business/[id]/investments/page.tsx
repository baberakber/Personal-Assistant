"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type Investment = {
  id: string;
  amount: number;
  date: string;
  investorName: string | null;
  type: string | null;
  description: string | null;
  notes: string | null;
};

const INVESTMENT_TYPES = ["Owner Capital", "Partner Capital", "Loan", "Angel Investment"];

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

export default function BusinessInvestmentsPage() {
  const params = useParams();
  const businessId = params.id as string;
  const itemsKey = `biz:investments:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;
  const businessInfoKey = `biz:info:${businessId}`;

  const [items, setItems] = useState<Investment[]>(
    () => (getCachedJson<Investment[]>(itemsKey) ?? []) as Investment[]
  );
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<Investment[]>(itemsKey) === undefined);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [investorName, setInvestorName] = useState("");
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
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

    fetchJsonCached<Investment[]>(itemsKey, `/api/investments?businessId=${businessId}`)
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

  async function refreshInvestments() {
    setLoading(getCachedJson<Investment[]>(itemsKey) === undefined);
    const data = await refetchJson<Investment[]>(itemsKey, `/api/investments?businessId=${businessId}`);
    if (Array.isArray(data)) setItems(data);
    setLoading(false);
  }

  function resetForm() {
    setAmount("");
    setDate(new Date().toISOString().slice(0, 10));
    setInvestorName("");
    setType("");
    setDescription("");
    setNotes("");
    setShowForm(false);
    setEditingId(null);
  }

  function startEdit(inv: Investment) {
    setEditingId(inv.id);
    setAmount(String(inv.amount));
    setDate(new Date(inv.date).toISOString().slice(0, 10));
    setInvestorName(inv.investorName ?? "");
    setType(inv.type ?? "");
    setDescription(inv.description ?? "");
    setNotes(inv.notes ?? "");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        amount: parseFloat(amount),
        date: new Date(date).toISOString(),
        investorName: investorName || null,
        type: type || null,
        description: description || null,
        notes: notes || null,
      };
      const url = editingId ? `/api/investments/${editingId}` : "/api/investments";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? payload : { businessId, ...payload }),
      });
      if (!res.ok) return;
      resetForm();
      await refreshInvestments();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this investment?")) return;
    await fetch(`/api/investments/${id}`, { method: "DELETE" });
    await refreshInvestments();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Investments (capital)</h2>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="btn-primary"
        >
          {showForm ? "Cancel" : "Add investment"}
        </button>
      </div>
      {showForm && (
        <form onSubmit={handleSubmit} className="card p-5 space-y-4">
          <h3 className="text-lg font-medium text-[var(--foreground)]">
            {editingId ? "Edit investment" : "Add investment"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Investor</label>
              <input
                type="text"
                value={investorName}
                onChange={(e) => setInvestorName(e.target.value)}
                placeholder="e.g. Baber"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="input-field">
                <option value="">—</option>
                {INVESTMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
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
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
            {submitting ? (editingId ? "Saving…" : "Adding…") : editingId ? "Save" : "Add"}
          </button>
        </form>
      )}
      <div className="card overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Date</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Investor</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Type</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Amount</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Notes</th>
              <th className="p-3 w-20" />
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id} className="border-b border-[var(--border)] last:border-0">
                <td className="p-3 text-[var(--foreground)]">{formatDate(e.date)}</td>
                <td className="p-3 text-[var(--foreground)]">{e.investorName ?? "—"}</td>
                <td className="p-3 text-[var(--muted)]">{e.type ?? "—"}</td>
                <td className="p-3 font-medium text-[var(--foreground)]">{formatMoney(e.amount, currency)}</td>
                <td className="p-3 text-[var(--muted)]">{e.notes ?? e.description ?? "—"}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(e)}
                      className="text-sm text-[var(--primary)] hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(e.id)}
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
          <p className="p-4 text-[var(--muted)] text-sm">No investments yet. Add capital above.</p>
        )}
      </div>
    </div>
  );
}
