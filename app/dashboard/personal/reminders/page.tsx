"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson, setCachedJson } from "@/lib/clientJsonCache";

type PersonalReminder = {
  id: string;
  title: string;
  description: string | null;
  date: string;
  remindDaysBefore: number;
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

export default function PersonalRemindersPage() {
  const cacheKey = "personal:reminders";
  const cachedReminders = getCachedJson<PersonalReminder[]>(cacheKey);

  const [reminders, setReminders] = useState<PersonalReminder[]>(() => cachedReminders ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedReminders === undefined);
  const [form, setForm] = useState({
    title: "",
    description: "",
    date: "",
    remindDaysBefore: 3,
  });
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(getCachedJson<PersonalReminder[]>(cacheKey) === undefined);
    void fetchJsonCached<PersonalReminder[]>(cacheKey, "/api/personal/reminders").then((data) => {
      if (Array.isArray(data)) setReminders(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<PersonalReminder[]>(cacheKey, "/api/personal/reminders");
    if (Array.isArray(data)) setReminders(data);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.date) return;
    setSaving(true);
    try {
      const res = await fetch("/api/personal/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          description: form.description || undefined,
          date: form.date,
          remindDaysBefore: form.remindDaysBefore,
        }),
      });
      if (res.ok) {
        const created: PersonalReminder = await res.json();
        setReminders((prev) => {
          const next = [...prev, created].sort((a, b) => a.date.localeCompare(b.date));
          setCachedJson(cacheKey, next);
          return next;
        });
        setForm({ title: "", description: "", date: "", remindDaysBefore: 3 });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/personal/reminders/${id}`, { method: "DELETE" });
    if (res.ok) {
      setReminders((prev) => {
        const next = prev.filter((r) => r.id !== id);
        setCachedJson(cacheKey, next);
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="page-heading">Reminders</h1>
          <p className="text-sm text-[var(--muted)]">
            Add birthdays, anniversaries, and other important dates. You&apos;ll see alerts starting{" "}
            <span className="font-medium">3 days before</span> (or your custom window) until the date passes.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="form-label">Title</label>
            <input
              className="input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Mom's birthday"
              required
            />
          </div>
          <div>
            <label className="form-label" htmlFor="reminder-date">
              Date
            </label>
            <input
              id="reminder-date"
              type="date"
              className="input"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="form-label" htmlFor="reminder-days-before">
              Remind days before
            </label>
            <input
              id="reminder-days-before"
              type="number"
              min={0}
              max={365}
              className="input"
              value={form.remindDaysBefore}
              onChange={(e) =>
                setForm((f) => ({ ...f, remindDaysBefore: Number(e.target.value || 0) }))
              }
            />
          </div>
        </div>
        <div>
          <label className="form-label">Notes</label>
          <textarea
            className="input min-h-[60px]"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Optional details (e.g. gift ideas)"
          />
        </div>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Saving..." : "Add reminder"}
        </button>
      </form>

      <div className="card p-5">
        <h2 className="section-heading mb-3">Upcoming reminders</h2>
        {loading ? (
          <p className="text-sm text-[var(--muted)]">Loading…</p>
        ) : reminders.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No reminders yet. Add your first one above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reminders.map((r) => {
                  const d = daysUntil(r.date);
                  const startWindow = r.remindDaysBefore ?? 3;
                  const isDueSoon = d >= 0 && d <= startWindow;
                  const isPast = d < 0;
                  return (
                    <tr key={r.id} className="border-b border-[var(--border)]/60 last:border-0">
                      <td className="py-2 pr-4">
                        <div className="font-medium text-[var(--foreground)]">{r.title}</div>
                        {r.description && (
                          <div className="text-xs text-[var(--muted)] mt-0.5">{r.description}</div>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-[var(--foreground)]">{formatDate(r.date)}</td>
                      <td className="py-2 pr-4">
                        {isPast ? (
                          <span className="badge badge-muted">Passed</span>
                        ) : isDueSoon ? (
                          <span className="badge badge-warning">
                            In {d} days (reminding from {startWindow} days before)
                          </span>
                        ) : (
                          <span className="badge badge-success">Scheduled</span>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-right">
                        <button
                          type="button"
                          className="text-xs text-[var(--danger)] hover:underline"
                          onClick={() => handleDelete(r.id)}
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

