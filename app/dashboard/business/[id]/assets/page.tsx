"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type Asset = {
  id: string;
  assetName: string;
  date: string;
  category: string | null;
  cost: number;
  depreciation: number | null;
  vendor: string | null;
  notes: string | null;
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

const ASSET_CATEGORIES = ["Machinery", "Equipment", "Furniture", "Vehicle", "IT", "Other"];

function coerceCachedCurrency(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "currency" in value) {
    const currency = (value as { currency?: unknown }).currency;
    if (typeof currency === "string") return currency;
  }
  return "USD";
}

export default function BusinessAssetsPage() {
  const params = useParams();
  const businessId = params.id as string;
  const itemsKey = `biz:assets:${businessId}`;
  const currencyKey = `biz:currency:${businessId}`;
  const businessInfoKey = `biz:info:${businessId}`;

  const [items, setItems] = useState<Asset[]>(
    () => (getCachedJson<Asset[]>(itemsKey) ?? []) as Asset[]
  );
  const [loading, setLoading] = useState<boolean>(() => getCachedJson<Asset[]>(itemsKey) === undefined);
  const [showForm, setShowForm] = useState(false);
  const [assetName, setAssetName] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("");
  const [cost, setCost] = useState("");
  const [depreciation, setDepreciation] = useState("");
  const [vendor, setVendor] = useState("");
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
        // Normalize cache to store only the ISO currency code string.
        setCachedJson(currencyKey, b.currency);
      }
    });

    fetchJsonCached<Asset[]>(itemsKey, `/api/assets?businessId=${businessId}`)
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

  async function refreshAssets() {
    setLoading(getCachedJson<Asset[]>(itemsKey) === undefined);
    const data = await refetchJson<Asset[]>(itemsKey, `/api/assets?businessId=${businessId}`);
    if (Array.isArray(data)) setItems(data);
    setLoading(false);
  }

  function resetForm() {
    setAssetName("");
    setDate(new Date().toISOString().slice(0, 10));
    setCategory("");
    setCost("");
    setDepreciation("");
    setVendor("");
    setNotes("");
    setShowForm(false);
    setEditingId(null);
  }

  function startEdit(a: Asset) {
    setEditingId(a.id);
    setAssetName(a.assetName);
    setDate(new Date(a.date).toISOString().slice(0, 10));
    setCategory(a.category ?? "");
    setCost(String(a.cost));
    setDepreciation(a.depreciation != null ? String(a.depreciation) : "");
    setVendor(a.vendor ?? "");
    setNotes(a.notes ?? "");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        assetName,
        date: new Date(date).toISOString(),
        category: category || null,
        cost: parseFloat(cost),
        depreciation: depreciation ? parseFloat(depreciation) : null,
        vendor: vendor || null,
        notes: notes || null,
      };
      const url = editingId ? `/api/assets/${editingId}` : "/api/assets";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? payload : { businessId, ...payload }),
      });
      if (!res.ok) return;
      resetForm();
      await refreshAssets();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this asset?")) return;
    await fetch(`/api/assets/${id}`, { method: "DELETE" });
    await refreshAssets();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Assets</h2>
        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="btn-primary"
        >
          {showForm ? "Cancel" : "Add asset"}
        </button>
      </div>
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="card p-5 space-y-4"
        >
          <h3 className="text-lg font-medium text-[var(--foreground)]">
            {editingId ? "Edit asset" : "Add asset"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Asset name</label>
              <input
                type="text"
                required
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="e.g. Cup Printing Machine"
                className="input-field"
              />
            </div>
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
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
              >
                <option value="">—</option>
                {ASSET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Cost</label>
              <input
                type="number"
                step="0.01"
                required
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Depreciation</label>
              <input
                type="number"
                step="0.01"
                value={depreciation}
                onChange={(e) => setDepreciation(e.target.value)}
                placeholder="Optional"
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
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Asset</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Category</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Cost</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Vendor</th>
              <th className="p-3 text-sm font-medium text-[var(--foreground)]">Notes</th>
              <th className="p-3 w-28" />
            </tr>
          </thead>
          <tbody>
            {items.map((a) => (
              <tr key={a.id} className="border-b border-[var(--border)] last:border-0">
                <td className="p-3 text-[var(--foreground)]">{formatDate(a.date)}</td>
                <td className="p-3 font-medium text-[var(--foreground)]">{a.assetName}</td>
                <td className="p-3 text-[var(--muted)]">{a.category ?? "—"}</td>
                <td className="p-3 text-[var(--foreground)]">{formatMoney(a.cost, currency)}</td>
                <td className="p-3 text-[var(--muted)]">{a.vendor ?? "—"}</td>
                <td className="p-3 text-[var(--muted)] max-w-[200px] truncate" title={a.notes ?? undefined}>
                  {a.notes ?? "—"}
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(a)}
                    className="text-sm text-[var(--primary)] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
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
          <p className="p-4 text-[var(--muted)] text-sm">No assets yet. Add one above.</p>
        )}
      </div>
    </div>
  );
}
