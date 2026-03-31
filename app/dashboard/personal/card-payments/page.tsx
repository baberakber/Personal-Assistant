"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type PersonalCard = {
  id: string;
  label: string;
  last4: string | null;
  issuer: string | null;
  expiryDate: string;
  pendingAmount: number;
  paymentDueDate: string | null;
  billingDayOfMonth: number | null;
  notes: string | null;
};

function formatDate(dateStr: string | null) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function daysUntil(dateStr: string | null) {
  if (!dateStr) return null;
  const today = new Date();
  const target = new Date(dateStr);
  const diffMs = target.getTime() - today.setHours(0, 0, 0, 0);
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export default function PersonalCardPaymentsPage() {
  const cacheKey = "personal:card-payments";
  const cachedCards = getCachedJson<PersonalCard[]>(cacheKey);

  const [cards, setCards] = useState<PersonalCard[]>(() => cachedCards ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedCards === undefined);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    label: "",
    last4: "",
    issuer: "",
    expiryDate: "",
    pendingAmount: "",
    paymentDueDate: "",
    billingDayOfMonth: "",
    notes: "",
  });

  function load() {
    setLoading(getCachedJson<PersonalCard[]>(cacheKey) === undefined);
    void fetchJsonCached<PersonalCard[]>(cacheKey, "/api/personal/card-payments").then((data) => {
      if (Array.isArray(data)) setCards(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<PersonalCard[]>(cacheKey, "/api/personal/card-payments");
    if (Array.isArray(data)) setCards(data);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.label || !form.expiryDate) return;
    setSaving(true);
    try {
      const res = await fetch("/api/personal/card-payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: form.label,
          last4: form.last4 || undefined,
          issuer: form.issuer || undefined,
          expiryDate: form.expiryDate,
          pendingAmount: form.pendingAmount ? Number(form.pendingAmount) : 0,
          paymentDueDate: form.paymentDueDate || undefined,
          billingDayOfMonth: form.billingDayOfMonth
            ? Number(form.billingDayOfMonth)
            : undefined,
          notes: form.notes || undefined,
        }),
      });
      if (res.ok) {
        const created: PersonalCard = await res.json();
        setCards((prev) => {
          const next = [...prev, created].sort(
            (a, b) =>
              new Date(a.paymentDueDate || a.expiryDate).getTime() -
              new Date(b.paymentDueDate || b.expiryDate).getTime()
          );
          setCachedJson(cacheKey, next);
          return next;
        });
        setForm({
          label: "",
          last4: "",
          issuer: "",
          expiryDate: "",
          pendingAmount: "",
          paymentDueDate: "",
          billingDayOfMonth: "",
          notes: "",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function updatePending(id: string, newAmount: number) {
    const res = await fetch(`/api/personal/card-payments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pendingAmount: newAmount }),
    });
    if (res.ok) {
      const updated: PersonalCard = await res.json();
      setCards((prev) => {
        const next = prev.map((c) => (c.id === id ? updated : c));
        setCachedJson(cacheKey, next);
        return next;
      });
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/personal/card-payments/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCards((prev) => {
        const next = prev.filter((c) => c.id !== id);
        setCachedJson(cacheKey, next);
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="page-heading">Card payments</h1>
          <p className="text-sm text-[var(--muted)]">
            Add your debit / credit cards and track their pending amounts and bill due dates.
            Update the pending amount each month after you pay the bill.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="form-label">Card name</label>
            <input
              className="input"
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              placeholder="HDFC Credit Card"
              required
            />
          </div>
          <div>
            <label className="form-label">Last 4 digits</label>
            <input
              className="input"
              value={form.last4}
              onChange={(e) => setForm((f) => ({ ...f, last4: e.target.value }))}
              maxLength={4}
              placeholder="1234"
            />
          </div>
          <div>
            <label className="form-label">Issuer / Bank</label>
            <input
              className="input"
              value={form.issuer}
              onChange={(e) => setForm((f) => ({ ...f, issuer: e.target.value }))}
              placeholder="Bank name"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="card-expiry-date-payments">
              Expiry date
            </label>
            <input
              id="card-expiry-date-payments"
              type="date"
              className="input"
              value={form.expiryDate}
              onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
              required
            />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="form-label">Pending amount</label>
            <input
              type="number"
              min={0}
              className="input"
              value={form.pendingAmount}
              onChange={(e) =>
                setForm((f) => ({ ...f, pendingAmount: e.target.value }))
              }
              placeholder="Current statement amount"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="card-payment-due">
              Payment due date
            </label>
            <input
              id="card-payment-due"
              type="date"
              className="input"
              value={form.paymentDueDate}
              onChange={(e) =>
                setForm((f) => ({ ...f, paymentDueDate: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="form-label">Billing day (optional)</label>
            <input
              type="number"
              min={1}
              max={31}
              className="input"
              value={form.billingDayOfMonth}
              onChange={(e) =>
                setForm((f) => ({ ...f, billingDayOfMonth: e.target.value }))
              }
              placeholder="e.g. 15"
            />
          </div>
        </div>
        <div>
          <label className="form-label">Notes</label>
          <textarea
            className="input min-h-[60px]"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Optional notes (e.g. rewards, autopay status)"
          />
        </div>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Add card"}
        </button>
      </form>

      <div className="card p-5">
        <h2 className="section-heading mb-3">Your cards</h2>
        {loading ? (
          <p className="text-sm text-[var(--muted)]">Loading…</p>
        ) : cards.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No cards added yet. Use the form above to add your first card.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
                  <th className="py-2 pr-4">Card</th>
                  <th className="py-2 pr-4">Pending</th>
                  <th className="py-2 pr-4">Due date</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((c) => {
                  const d = daysUntil(c.paymentDueDate);
                  const isDueSoon = d !== null && d >= 0 && d <= 7;
                  const isOverdue = d !== null && d < 0 && (c.pendingAmount ?? 0) > 0;
                  return (
                    <tr
                      key={c.id}
                      className="border-b border-[var(--border)]/60 last:border-0"
                    >
                      <td className="py-2 pr-4">
                        <div className="font-medium text-[var(--foreground)]">
                          {c.label}
                          {c.last4 && (
                            <span className="text-[var(--muted)] text-xs ml-1">
                              •••• {c.last4}
                            </span>
                          )}
                        </div>
                        {c.issuer && (
                          <div className="text-xs text-[var(--muted)] mt-0.5">
                            {c.issuer}
                          </div>
                        )}
                      </td>
                      <td className="py-2 pr-4">
                        <label className="sr-only" htmlFor={`pending-${c.id}`}>
                          Pending amount
                        </label>
                        <input
                          id={`pending-${c.id}`}
                          type="number"
                          min={0}
                          className="input w-32"
                          value={c.pendingAmount}
                          onChange={(e) =>
                            updatePending(c.id, Number(e.target.value || 0))
                          }
                        />
                      </td>
                      <td className="py-2 pr-4 text-[var(--foreground)]">
                        {formatDate(c.paymentDueDate)}
                      </td>
                      <td className="py-2 pr-4">
                        {c.pendingAmount === 0 ? (
                          <span className="badge badge-success">Paid</span>
                        ) : d === null ? (
                          <span className="badge badge-muted">No due date</span>
                        ) : isOverdue ? (
                          <span className="badge badge-danger">
                            Overdue by {Math.abs(d)} days
                          </span>
                        ) : isDueSoon ? (
                          <span className="badge badge-warning">Due in {d} days</span>
                        ) : (
                          <span className="badge badge-muted">Upcoming</span>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-right">
                        <button
                          type="button"
                          className="text-xs text-[var(--danger)] hover:underline"
                          onClick={() => handleDelete(c.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

