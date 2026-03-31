"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type Task = {
  id: string;
  title: string;
  done: boolean;
  priority: string;
  dueDate: string | null;
  category?: string | null;
  notes?: string | null;
};

const CACHE_KEY = "personal:tasks";

const PRIORITY_COLORS: Record<string, string> = {
  high: "text-[var(--danger)]",
  medium: "text-[var(--warning)]",
  low: "text-[var(--success)]",
};

function formatDate(s: string | null) {
  if (!s) return null;
  return new Date(s).toLocaleDateString();
}

function isOverdue(s: string | null) {
  if (!s) return false;
  return new Date(s) < new Date();
}

export default function TasksPage() {
  const cached = getCachedJson<Task[]>(CACHE_KEY);
  const [tasks, setTasks] = useState<Task[]>(() => cached ?? []);
  const [loading, setLoading] = useState(() => cached === undefined);
  const [showDone, setShowDone] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [category, setCategory] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function load() {
    setLoading(getCachedJson<Task[]>(CACHE_KEY) === undefined);
    fetchJsonCached<Task[]>(CACHE_KEY, "/api/personal/tasks")
      .then((data) => { if (Array.isArray(data)) setTasks(data); })
      .finally(() => setLoading(false));
  }
  function reload() {
    refetchJson<Task[]>(CACHE_KEY, "/api/personal/tasks")
      .then((data) => { if (Array.isArray(data)) setTasks(data); });
  }
  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/personal/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, dueDate: dueDate || undefined, priority, category: category || undefined, notes: notes || undefined }),
      });
      setTitle(""); setDueDate(""); setPriority("medium"); setCategory(""); setNotes(""); setShowForm(false); reload();
    } finally { setSubmitting(false); }
  }

  async function toggleDone(t: Task) {
    await fetch(`/api/personal/tasks/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !t.done }),
    });
    reload();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete task?")) return;
    await fetch(`/api/personal/tasks/${id}`, { method: "DELETE" });
    reload();
  }

  const visible = showDone ? tasks : tasks.filter((t) => !t.done);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="section-heading">Tasks</h2>
        <div className="flex gap-2">
          <button onClick={() => setShowDone(!showDone)}
            className="rounded-app-sm border border-[var(--border)] px-3 py-2 text-sm text-[var(--foreground)] bg-[var(--card)] hover:bg-[var(--muted-bg)]">
            {showDone ? "Hide done" : "Show done"}
          </button>
          <button onClick={() => setShowForm(!showForm)}
            className="btn-primary">
            {showForm ? "Cancel" : "Add task"}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="card p-5 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Task title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Prepare CFA report"
              className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
              className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")}
              className="input-field">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
              <option value="">—</option>
              <option value="Work">Work</option>
              <option value="Personal">Personal</option>
              <option value="Study">Study</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional"
              className="input-field" />
          </div>
          <div className="sm:col-span-3 flex items-end">
            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
              {submitting ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {visible.map((t) => (
          <div key={t.id} className={`flex items-center gap-3 card px-4 py-3 ${t.done ? "opacity-60" : ""} ${isOverdue(t.dueDate) && !t.done ? "border-[var(--danger)]/50" : ""}`}>
            <button onClick={() => toggleDone(t)}
              className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${t.done ? "bg-[var(--primary)] border-[var(--primary)]" : "border-[var(--muted)] hover:border-[var(--primary)]"}`}>
              {t.done && <span className="text-white text-xs">✓</span>}
            </button>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${t.done ? "line-through text-[var(--muted)]" : "text-[var(--foreground)]"}`}>{t.title}</p>
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                {t.category && <span className="text-xs text-[var(--muted)]">{t.category}</span>}
                {t.dueDate && (
                  <span className={`text-xs ${isOverdue(t.dueDate) && !t.done ? "text-[var(--danger)]" : "text-[var(--muted)]"}`}>
                    Due {formatDate(t.dueDate)}{isOverdue(t.dueDate) && !t.done ? " · Overdue" : ""}
                  </span>
                )}
              </div>
              {t.notes && <p className="text-xs text-[var(--muted)] mt-0.5 truncate">{t.notes}</p>}
            </div>
            <span className={`text-xs font-medium capitalize ${PRIORITY_COLORS[t.priority]}`}>{t.priority}</span>
            <button onClick={() => handleDelete(t.id)} className="text-xs text-[var(--danger)] hover:underline shrink-0">Delete</button>
          </div>
        ))}
        {visible.length === 0 && (
          <p className="text-[var(--muted)] text-sm">
            {showDone ? "No tasks yet." : "No pending tasks. Great job!"}
          </p>
        )}
      </div>
    </div>
  );
}
