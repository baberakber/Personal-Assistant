"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type HealthEntry = {
  id: string;
  date: string;
  weight: number | null;
  steps: number | null;
  exerciseMinutes: number | null;
  sleepHours: number | null;
  notes: string | null;
};

const CACHE_KEY = "personal:health";

function formatDate(s: string) {
  return new Date(s).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function HealthPage() {
  const cached = getCachedJson<HealthEntry[]>(CACHE_KEY);
  const [entries, setEntries] = useState<HealthEntry[]>(() => cached ?? []);
  const [loading, setLoading] = useState(() => cached === undefined);
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [weight, setWeight] = useState("");
  const [steps, setSteps] = useState("");
  const [exerciseMinutes, setExerciseMinutes] = useState("");
  const [sleepHours, setSleepHours] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [editSteps, setEditSteps] = useState("");
  const [editExerciseMinutes, setEditExerciseMinutes] = useState("");
  const [editSleepHours, setEditSleepHours] = useState("");
  const [editNotes, setEditNotes] = useState("");

  function load() {
    setLoading(getCachedJson<HealthEntry[]>(CACHE_KEY) === undefined);
    fetchJsonCached<HealthEntry[]>(CACHE_KEY, "/api/personal/health")
      .then((data) => { if (Array.isArray(data)) setEntries(data); })
      .finally(() => setLoading(false));
  }
  function reload() {
    refetchJson<HealthEntry[]>(CACHE_KEY, "/api/personal/health")
      .then((data) => { if (Array.isArray(data)) setEntries(data); });
  }
  useEffect(() => {
    load();
  }, []);

  function toPayload(
    d: string,
    w: string,
    s: string,
    ex: string,
    sl: string,
    n: string
  ) {
    return {
      date: new Date(d).toISOString(),
      weight: w ? parseFloat(w) : undefined,
      steps: s ? parseInt(s, 10) : undefined,
      exerciseMinutes: ex ? parseInt(ex, 10) : undefined,
      sleepHours: sl ? parseFloat(sl) : undefined,
      notes: n || undefined,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/personal/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          toPayload(date, weight, steps, exerciseMinutes, sleepHours, notes)
        ),
      });
      setDate(new Date().toISOString().slice(0, 10));
      setWeight("");
      setSteps("");
      setExerciseMinutes("");
      setSleepHours("");
      setNotes("");
      setShowForm(false);
      reload();
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(entry: HealthEntry) {
    setEditId(entry.id);
    setEditDate(entry.date.slice(0, 10));
    setEditWeight(entry.weight != null ? String(entry.weight) : "");
    setEditSteps(entry.steps != null ? String(entry.steps) : "");
    setEditExerciseMinutes(
      entry.exerciseMinutes != null ? String(entry.exerciseMinutes) : ""
    );
    setEditSleepHours(
      entry.sleepHours != null ? String(entry.sleepHours) : ""
    );
    setEditNotes(entry.notes ?? "");
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    setSubmitting(true);
    try {
      await fetch(`/api/personal/health/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          toPayload(
            editDate,
            editWeight,
            editSteps,
            editExerciseMinutes,
            editSleepHours,
            editNotes
          )
        ),
      });
      setEditId(null);
      reload();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this entry?")) return;
    await fetch(`/api/personal/health/${id}`, { method: "DELETE" });
    reload();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Health Tracker</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          {showForm ? "Cancel" : "Log entry"}
        </button>
      </div>
      <p className="text-sm text-[var(--muted)]">
        Track weight, steps, exercise minutes, and sleep. One entry per day; adding for the same day updates that day.
      </p>

      {showForm && (
        <form onSubmit={handleSubmit} className="card p-5 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="—"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Steps</label>
              <input
                type="number"
                min={0}
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
                placeholder="—"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Exercise (min)</label>
              <input
                type="number"
                min={0}
                value={exerciseMinutes}
                onChange={(e) => setExerciseMinutes(e.target.value)}
                placeholder="—"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Sleep (hours)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                placeholder="—"
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
            {submitting ? "Saving…" : "Save"}
          </button>
        </form>
      )}

      {editId && (
        <form onSubmit={handleEditSubmit} className="card p-5 space-y-3 border-[var(--primary)]/40">
          <p className="text-sm font-medium text-[var(--primary)]">Editing entry</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Date</label>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={editWeight}
                onChange={(e) => setEditWeight(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Steps</label>
              <input
                type="number"
                min={0}
                value={editSteps}
                onChange={(e) => setEditSteps(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Exercise (min)</label>
              <input
                type="number"
                min={0}
                value={editExerciseMinutes}
                onChange={(e) => setEditExerciseMinutes(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Sleep (hours)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={editSleepHours}
                onChange={(e) => setEditSleepHours(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Notes</label>
            <input
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={submitting} className="btn-primary">
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditId(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {entries.map((entry) => (
          <div key={entry.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-4">
              <span className="font-medium text-[var(--foreground)]">
                {formatDate(entry.date)}
              </span>
              {entry.weight != null && (
                <span className="text-[var(--muted)]">Weight: {entry.weight} kg</span>
              )}
              {entry.steps != null && (
                <span className="text-[var(--muted)]">Steps: {entry.steps}</span>
              )}
              {entry.exerciseMinutes != null && (
                <span className="text-[var(--muted)]">Exercise: {entry.exerciseMinutes} min</span>
              )}
              {entry.sleepHours != null && (
                <span className="text-[var(--muted)]">Sleep: {entry.sleepHours} h</span>
              )}
              {entry.notes && (
                <span className="text-[var(--muted)] text-sm">{entry.notes}</span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => startEdit(entry)}
                className="text-sm text-[var(--primary)] font-medium hover:underline"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(entry.id)}
                className="text-sm text-[var(--danger)] hover:underline"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
      {entries.length === 0 && !showForm && (
        <p className="text-[var(--muted)] text-sm">No health entries yet. Log one above.</p>
      )}
    </div>
  );
}
