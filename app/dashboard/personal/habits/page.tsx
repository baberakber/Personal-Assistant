"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type HabitLog = { date: string; done: boolean };
type Habit = {
  id: string;
  name: string;
  frequency: string;
  target?: string | null;
  color: string | null;
  logs: HabitLog[];
  doneToday?: boolean;
};

const CACHE_KEY = "personal:habits";

const COLORS = [
  "bg-blue-500", "bg-green-500", "bg-purple-500", "bg-amber-500",
  "bg-rose-500", "bg-cyan-500", "bg-orange-500", "bg-teal-500",
];

function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function getStreak(logs: HabitLog[]): number {
  const doneSet = new Set(logs.filter((l) => l.done).map((l) => l.date));
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const str = d.toISOString().slice(0, 10);
    if (doneSet.has(str)) streak++;
    else break;
  }
  return streak;
}

export default function HabitsPage() {
  const cached = getCachedJson<Habit[]>(CACHE_KEY);
  const [habits, setHabits] = useState<Habit[]>(() => cached ?? []);
  const [loading, setLoading] = useState(() => cached === undefined);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [target, setTarget] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [submitting, setSubmitting] = useState(false);
  const days = getLast7Days();
  const todayStr = new Date().toISOString().slice(0, 10);

  function load() {
    setLoading(getCachedJson<Habit[]>(CACHE_KEY) === undefined);
    fetchJsonCached<Habit[]>(CACHE_KEY, "/api/personal/habits")
      .then((data) => { if (Array.isArray(data)) setHabits(data); })
      .finally(() => setLoading(false));
  }
  function reload() {
    refetchJson<Habit[]>(CACHE_KEY, "/api/personal/habits")
      .then((data) => { if (Array.isArray(data)) setHabits(data); });
  }
  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/personal/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, frequency, target: target || undefined, color }),
      });
      setName(""); setTarget(""); setShowForm(false); reload();
    } finally { setSubmitting(false); }
  }

  async function logToday(habit: Habit) {
    await fetch(`/api/personal/habits/${habit.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: todayStr }),
    });
    reload();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this habit?")) return;
    await fetch(`/api/personal/habits/${id}`, { method: "DELETE" });
    reload();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Habits</h2>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? "Cancel" : "Add habit"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="card p-5 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Habit name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Exercise"
              className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Frequency</label>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value as "daily" | "weekly")}
              className="input-field">
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Target</label>
            <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="e.g. 30 min, 1 hour"
              className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--foreground)] mb-1">Color</label>
            <div className="flex gap-2 flex-wrap pt-1">
              {COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full ${c} ${color === c ? "ring-2 ring-offset-2 ring-[var(--primary)]" : ""}`} />
              ))}
            </div>
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
              {submitting ? "Adding…" : "Add habit"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {habits.map((h) => {
          const doneSet = new Set(h.logs.filter((l) => l.done).map((l) => l.date));
          const doneToday = doneSet.has(todayStr);
          const streak = getStreak(h.logs);
          return (
            <div key={h.id} className="card card-hover p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className={`w-3 h-3 rounded-full ${h.color ?? "bg-[var(--primary)]"}`} />
                  <span className="font-medium text-[var(--foreground)]">{h.name}</span>
                  {h.target && <span className="text-xs text-[var(--muted)]">({h.target})</span>}
                  <span className="text-xs text-[var(--muted)] capitalize">{h.frequency}</span>
                  {streak > 0 && (
                    <span className="text-xs bg-[var(--warning-bg)] text-[var(--warning)] rounded px-1.5 py-0.5">
                      🔥 {streak} day streak
                    </span>
                  )}
                </div>
                <div className="flex gap-3">
                  {!doneToday && (
                    <button onClick={() => logToday(h)}
                      className="text-xs bg-[var(--success-bg)] text-[var(--success)] rounded px-2 py-1 hover:opacity-90">
                      Done today
                    </button>
                  )}
                  {doneToday && (
                    <span className="text-xs bg-[var(--success-bg)] text-[var(--success)] rounded px-2 py-1">✓ Done</span>
                  )}
                  <button onClick={() => handleDelete(h.id)} className="text-xs text-[var(--danger)] hover:underline">Delete</button>
                </div>
              </div>
              {/* Last 7 days grid */}
              <div className="flex gap-1.5">
                {days.map((d) => {
                  const done = doneSet.has(d);
                  const label = new Date(d).toLocaleDateString(undefined, { weekday: "short" });
                  return (
                    <div key={d} className="flex flex-col items-center gap-1" title={d}>
                      <div className={`w-7 h-7 rounded ${done ? (h.color ?? "bg-[var(--primary)]") : "bg-[var(--muted-bg)]"}`} />
                      <span className="text-[10px] text-[var(--muted)]">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        {habits.length === 0 && (
          <p className="text-[var(--muted)] text-sm">No habits yet. Add one to start tracking.</p>
        )}
      </div>
    </div>
  );
}
