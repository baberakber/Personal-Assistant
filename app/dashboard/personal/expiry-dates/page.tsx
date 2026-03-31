"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type PersonalCard = {
  id: string;
  label: string;
  last4: string | null;
  issuer: string | null;
  expiryDate: string;
  notes: string | null;
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function daysUntil(dateStr: string) {
  const today = new Date();
  const target = new Date(dateStr);
  const diffMs = target.getTime() - today.setHours(0, 0, 0, 0);
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export default function PersonalExpiryDatesPage() {
  const cacheKey = "personal:expiry-dates";
  const cachedCards = getCachedJson<PersonalCard[]>(cacheKey);

  const [cards, setCards] = useState<PersonalCard[]>(() => cachedCards ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedCards === undefined);
  const [form, setForm] = useState({
    label: "",
    last4: "",
    issuer: "",
    expiryDate: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(getCachedJson<PersonalCard[]>(cacheKey) === undefined);
    void fetchJsonCached<PersonalCard[]>(cacheKey, "/api/personal/cards").then((data) => {
      if (Array.isArray(data)) setCards(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<PersonalCard[]>(cacheKey, "/api/personal/cards");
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
      const res = await fetch("/api/personal/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: form.label,
          last4: form.last4 || undefined,
          issuer: form.issuer || undefined,
          expiryDate: form.expiryDate,
          notes: form.notes || undefined,
        }),
      });
      if (res.ok) {
        const created: PersonalCard = await res.json();
        setCards((prev) => {
          const next = [...prev, created].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
          setCachedJson(cacheKey, next);
          return next;
        });
        setForm({ label: "", last4: "", issuer: "", expiryDate: "", notes: "" });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/personal/cards/${id}`, { method: "DELETE" });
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
          <h1 className="page-heading">Card expiry dates</h1>
          <p className="text-sm text-[var(--muted)]">
            Track your personal cards and get alerts 15 days before expiry until you update the date.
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
            <label className="form-label" htmlFor="card-expiry-date">
              Expiry date
            </label>
            <input
              id="card-expiry-date"
              type="date"
              className="input"
              value={form.expiryDate}
              onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
              required
            />
          </div>
        </div>
        <div>
          <label className="form-label">Notes</label>
          <textarea
            className="input min-h-[60px]"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Optional notes"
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
          <p className="text-sm text-[var(--muted)]">No cards yet. Add your first card above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
                  <th className="py-2 pr-4">Card</th>
                  <th className="py-2 pr-4">Issuer</th>
                  <th className="py-2 pr-4">Expiry</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((c) => {
                  const d = daysUntil(c.expiryDate);
                  const isSoon = d >= 0 && d <= 15;
                  const isExpired = d < 0;
                  return (
                    <tr key={c.id} className="border-b border-[var(--border)]/60 last:border-0">
                      <td className="py-2 pr-4">
                        <div className="font-medium text-[var(--foreground)]">
                          {c.label}
                          {c.last4 && <span className="text-[var(--muted)] text-xs ml-1">•••• {c.last4}</span>}
                        </div>
                        {c.notes && <div className="text-xs text-[var(--muted)] mt-0.5">{c.notes}</div>}
                      </td>
                      <td className="py-2 pr-4 text-[var(--foreground)]">{c.issuer ?? "-"}</td>
                      <td className="py-2 pr-4 text-[var(--foreground)]">{formatDate(c.expiryDate)}</td>
                      <td className="py-2 pr-4">
                        {isExpired ? (
                          <span className="badge badge-danger">Expired {Math.abs(d)} days ago</span>
                        ) : isSoon ? (
                          <span className="badge badge-warning">Expiring in {d} days</span>
                        ) : (
                          <span className="badge badge-muted">Valid</span>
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

