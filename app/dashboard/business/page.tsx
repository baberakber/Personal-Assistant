"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BusinessComparisonCard from "@/components/business-comparison";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type Business = {
  id: string;
  name: string;
  currency: string;
  businessType?: string | null;
  startDate?: string | null;
  ownerPartners?: string | null;
  initialCapital?: number | null;
  businessCategory?: string | null;
};

function downloadBackup(data: object, businessName: string) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeName = businessName.replace(/[^a-zA-Z0-9-_]/g, "_");
  a.download = `backup-${safeName}-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BusinessListPage() {
  const cacheKey = "businesses:list";

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [businessType, setBusinessType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [ownerPartners, setOwnerPartners] = useState("");
  const [initialCapital, setInitialCapital] = useState("");
  const [businessCategory, setBusinessCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const cached = getCachedJson<Business[]>(cacheKey);
    if (cached !== undefined) {
      setBusinesses(cached);
      setLoading(false);
    }
    fetchJsonCached<Business[]>(cacheKey, "/api/businesses")
      .then((data) => { if (Array.isArray(data)) setBusinesses(data); })
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(b: Business) {
    const message = `Delete "${b.name}"? A backup file will be downloaded first. This cannot be undone.`;
    if (!confirm(message)) return;

    setError("");
    setDeletingId(b.id);
    try {
      const backupRes = await fetch(`/api/businesses/${b.id}/backup`);
      if (backupRes.ok) {
        const backupData = await backupRes.json();
        downloadBackup(backupData, b.name);
      }

      const deleteRes = await fetch(`/api/businesses/${b.id}`, { method: "DELETE" });
      if (!deleteRes.ok) {
        setError("Failed to delete business");
        return;
      }
      setBusinesses((prev) => prev.filter((x) => x.id !== b.id));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          currency,
          businessType: businessType || undefined,
          startDate: startDate || undefined,
          ownerPartners: ownerPartners || undefined,
          initialCapital: initialCapital ? parseFloat(initialCapital) : undefined,
          businessCategory: businessCategory || undefined,
        }),
      });
      if (!res.ok) {
        let msg = "Failed to add business";
        try {
          const data = await res.json();
          msg = data?.error?.message ?? data?.message ?? msg;
        } catch {
          const text = await res.text();
          if (text) msg = text.slice(0, 250);
        }
        setError(msg);
        return;
      }
      const biz = await res.json().catch(() => null);
      if (!biz) {
        setError("Business created but response could not be parsed.");
        return;
      }
      setBusinesses((prev) => [biz, ...prev]);
      setName("");
      setCurrency("USD");
      setBusinessType("");
      setStartDate("");
      setOwnerPartners("");
      setInitialCapital("");
      setBusinessCategory("");
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="page-heading">Businesses</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className={showForm ? "btn-secondary" : "btn-primary"}
        >
          {showForm ? "Cancel" : "Add business"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="card p-6 space-y-4 max-w-2xl shadow-app-md">
          {error && (
            <p className="text-sm text-[var(--danger)] bg-[var(--danger-bg)] rounded-app-sm px-3 py-2">{error}</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="business-name" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Business name</label>
              <input
                id="business-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. HyperPack"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="business-type" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Business type</label>
              <select
                id="business-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="input-field"
              >
                <option value="">—</option>
                <option value="Manufacturing">Manufacturing</option>
                <option value="Retail">Retail</option>
                <option value="Services">Services</option>
                <option value="Trading">Trading</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="business-category" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Category</label>
              <input
                id="business-category"
                value={businessCategory}
                onChange={(e) => setBusinessCategory(e.target.value)}
                placeholder="Optional"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="business-start" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Start date</label>
              <input
                id="business-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="business-currency" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Currency</label>
              <select
                id="business-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="input-field"
              >
                <option value="USD">USD</option>
                <option value="SAR">SAR</option>
                <option value="PKR">PKR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            <div>
              <label htmlFor="business-owners" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Owner / Partners</label>
              <input
                id="business-owners"
                value={ownerPartners}
                onChange={(e) => setOwnerPartners(e.target.value)}
                placeholder="Optional"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="business-capital" className="block text-sm font-medium text-[var(--foreground)] mb-1.5">Initial capital</label>
              <input
                id="business-capital"
                type="number"
                step="0.01"
                value={initialCapital}
                onChange={(e) => setInitialCapital(e.target.value)}
                placeholder="e.g. 50000"
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
            {submitting ? "Adding…" : "Add business"}
          </button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {businesses.map((b) => (
          <div key={b.id} className="card card-hover p-6 flex flex-col shadow-app">
            <Link href={`/dashboard/business/${b.id}`} className="flex-1 min-w-0">
              <h2 className="section-heading">{b.name}</h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                {b.businessType && <span>{b.businessType}</span>}
                {b.businessType && b.currency && " · "}
                {b.currency}
                {b.initialCapital != null && ` · ${b.currency} ${Number(b.initialCapital).toLocaleString()} initial`}
              </p>
            </Link>
            <div className="mt-4 pt-4 border-t border-[var(--border)] flex justify-between items-center gap-2">
              <Link
                href={`/dashboard/business/${b.id}`}
                className="btn-secondary text-sm py-1.5 px-3"
              >
                Open
              </Link>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); handleDelete(b); }}
                disabled={deletingId === b.id}
                className="btn-danger text-sm py-1.5 px-3 disabled:opacity-50"
              >
                {deletingId === b.id ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        ))}
      </div>
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      {businesses.length === 0 && !showForm && (
        <p className="text-[var(--muted)]">
          No businesses yet. Click &quot;Add business&quot; to create one.
        </p>
      )}
      <BusinessComparisonCard />
    </div>
  );
}
