"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type PersonalLoan = {
  id: string;
  lender: string;
  description: string | null;
  totalAmount: number;
  outstandingAmount: number;
  interestRate: number | null;
  startDate: string | null;
  endDate: string | null;
  monthlyPayment: number | null;
  nextDueDate: string | null;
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

export default function PersonalLoansPage() {
  const cacheKey = "personal:loans";
  const cachedLoans = getCachedJson<PersonalLoan[]>(cacheKey);

  const [loans, setLoans] = useState<PersonalLoan[]>(() => cachedLoans ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedLoans === undefined);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    lender: "",
    description: "",
    totalAmount: "",
    outstandingAmount: "",
    monthlyPayment: "",
    interestRate: "",
    startDate: "",
    endDate: "",
    nextDueDate: "",
  });

  function load() {
    setLoading(getCachedJson<PersonalLoan[]>(cacheKey) === undefined);
    void fetchJsonCached<PersonalLoan[]>(cacheKey, "/api/personal/loans").then((data) => {
      if (Array.isArray(data)) setLoans(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<PersonalLoan[]>(cacheKey, "/api/personal/loans");
    if (Array.isArray(data)) setLoans(data);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.lender || !form.totalAmount || !form.outstandingAmount) return;
    setSaving(true);
    try {
      const res = await fetch("/api/personal/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lender: form.lender,
          description: form.description || undefined,
          totalAmount: Number(form.totalAmount),
          outstandingAmount: Number(form.outstandingAmount),
          interestRate: form.interestRate ? Number(form.interestRate) : undefined,
          monthlyPayment: form.monthlyPayment ? Number(form.monthlyPayment) : undefined,
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
          nextDueDate: form.nextDueDate || undefined,
        }),
      });
      if (res.ok) {
        await refresh();
        setForm({
          lender: "",
          description: "",
          totalAmount: "",
          outstandingAmount: "",
          monthlyPayment: "",
          interestRate: "",
          startDate: "",
          endDate: "",
          nextDueDate: "",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/personal/loans/${id}`, { method: "DELETE" });
    if (res.ok) await refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="page-heading">Personal loans</h1>
          <p className="text-sm text-[var(--muted)]">
            Add personal loans that you need to return, track the outstanding amount, and see when the next payment is due.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="form-label">Lender</label>
            <input
              className="input"
              value={form.lender}
              onChange={(e) => setForm((f) => ({ ...f, lender: e.target.value }))}
              placeholder="Friend / Bank name"
              required
            />
          </div>
          <div>
            <label className="form-label">Total amount</label>
            <input
              type="number"
              min={0}
              className="input"
              value={form.totalAmount}
              onChange={(e) => setForm((f) => ({ ...f, totalAmount: e.target.value }))}
              placeholder="Overall loan amount"
              required
            />
          </div>
          <div>
            <label className="form-label">Outstanding amount</label>
            <input
              type="number"
              min={0}
              className="input"
              value={form.outstandingAmount}
              onChange={(e) =>
                setForm((f) => ({ ...f, outstandingAmount: e.target.value }))
              }
              placeholder="Amount still to return"
              required
            />
          </div>
          <div>
            <label className="form-label">Monthly payment (optional)</label>
            <input
              type="number"
              min={0}
              className="input"
              value={form.monthlyPayment}
              onChange={(e) =>
                setForm((f) => ({ ...f, monthlyPayment: e.target.value }))
              }
              placeholder="Planned EMI"
            />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="form-label">Interest rate % (optional)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              className="input"
              value={form.interestRate}
              onChange={(e) =>
                setForm((f) => ({ ...f, interestRate: e.target.value }))
              }
              placeholder="e.g. 10.5"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="loan-start-date">
              Start date (optional)
            </label>
            <input
              id="loan-start-date"
              type="date"
              className="input"
              value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="loan-end-date">
              Planned end date (optional)
            </label>
            <input
              id="loan-end-date"
              type="date"
              className="input"
              value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="loan-next-due">
              Next payment due (optional)
            </label>
            <input
              id="loan-next-due"
              type="date"
              className="input"
              value={form.nextDueDate}
              onChange={(e) =>
                setForm((f) => ({ ...f, nextDueDate: e.target.value }))
              }
            />
          </div>
        </div>
        <div>
          <label className="form-label">Notes</label>
          <textarea
            className="input min-h-[60px]"
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            placeholder="Optional notes about this loan"
          />
        </div>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Add loan"}
        </button>
      </form>

      <div className="card p-5">
        <h2 className="section-heading mb-3">Your loans</h2>
        {loading ? (
          <p className="text-sm text-[var(--muted)]">Loading…</p>
        ) : loans.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No loans added yet. Use the form above to add a personal loan you need to return.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
                  <th className="py-2 pr-4">Lender</th>
                  <th className="py-2 pr-4">Outstanding</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2 pr-4">Next payment</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((l) => {
                  const d = daysUntil(l.nextDueDate);
                  const isDueSoon = d !== null && d >= 0 && d <= 7;
                  const isOverdue = d !== null && d < 0;
                  return (
                    <tr
                      key={l.id}
                      className="border-b border-[var(--border)]/60 last:border-0"
                    >
                      <td className="py-2 pr-4">
                        <div className="font-medium text-[var(--foreground)]">
                          {l.lender}
                        </div>
                        {l.description && (
                          <div className="text-xs text-[var(--muted)] mt-0.5">
                            {l.description}
                          </div>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-[var(--foreground)]">
                        {l.outstandingAmount.toLocaleString()}
                      </td>
                      <td className="py-2 pr-4 text-[var(--muted)]">
                        {l.totalAmount.toLocaleString()}
                      </td>
                      <td className="py-2 pr-4 text-[var(--foreground)]">
                        {formatDate(l.nextDueDate)}
                      </td>
                      <td className="py-2 pr-4">
                        {d === null ? (
                          <span className="badge badge-muted">No schedule</span>
                        ) : isOverdue ? (
                          <span className="badge badge-danger">
                            Overdue by {Math.abs(d)} days
                          </span>
                        ) : isDueSoon ? (
                          <span className="badge badge-warning">
                            Due in {d} days
                          </span>
                        ) : (
                          <span className="badge badge-success">On track</span>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-right">
                        <button
                          type="button"
                          className="text-xs text-[var(--danger)] hover:underline"
                          onClick={() => handleDelete(l.id)}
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

