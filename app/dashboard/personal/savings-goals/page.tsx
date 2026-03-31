"use client";

import { useEffect, useState } from "react";
import { fetchJsonCached, getCachedJson, refetchJson } from "@/lib/clientJsonCache";

type SavingsGoal = {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string | null;
  description: string | null;
};

function formatMoney(n: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 0 }).format(n);
}

export default function SavingsGoalsPage() {
  const cacheKey = "personal:savings-goals";
  const cachedGoals = getCachedJson<SavingsGoal[]>(cacheKey);

  const [goals, setGoals] = useState<SavingsGoal[]>(() => cachedGoals ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedGoals === undefined);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [addAmount, setAddAmount] = useState("");
  const [currency, setCurrency] = useState("USD");

  function load() {
    setLoading(getCachedJson<SavingsGoal[]>(cacheKey) === undefined);
    void fetchJsonCached<SavingsGoal[]>(cacheKey, "/api/personal/savings-goals").then((data) => {
      if (Array.isArray(data)) setGoals(data);
      setLoading(false);
    });
  }
  async function refresh() {
    const data = await refetchJson<SavingsGoal[]>(cacheKey, "/api/personal/savings-goals");
    if (Array.isArray(data)) setGoals(data);
  }

  useEffect(() => {
    load();
  }, []);
  useEffect(() => { fetch("/api/user/currency").then((r) => r.json()).then((d) => setCurrency(d.currency ?? "USD")); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/personal/savings-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title, targetAmount: parseFloat(target),
          deadline: deadline || undefined,
          description: description || undefined,
        }),
      });
      setTitle(""); setTarget(""); setDeadline(""); setDescription(""); setShowForm(false);
      await refresh();
    } finally { setSubmitting(false); }
  }

  async function handleSave(id: string) {
    const amt = parseFloat(addAmount);
    if (isNaN(amt) || amt <= 0) return;
    const goal = goals.find((g) => g.id === id);
    if (!goal) return;
    await fetch(`/api/personal/savings-goals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentAmount: goal.currentAmount + amt }),
    });
    setAddingTo(null); setAddAmount("");
    await refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete savings goal?")) return;
    await fetch(`/api/personal/savings-goals/${id}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="section-heading">Savings Goals</h2>
        <button onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700">
          {showForm ? "Cancel" : "Add goal"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. New laptop"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Target amount</label>
            <input type="number" step="0.01" required value={target} onChange={(e) => setTarget(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Deadline (optional)</label>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={submitting}
              className="rounded-lg bg-blue-600 text-white px-4 py-2 font-medium hover:bg-blue-700 disabled:opacity-50">
              {submitting ? "Adding…" : "Add goal"}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
          return (
            <div key={g.id} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
              <div className="flex justify-between items-start mb-1">
                <h3 className="font-semibold text-slate-900 dark:text-white">{g.title}</h3>
                <button onClick={() => handleDelete(g.id)} className="text-xs text-red-600 dark:text-red-400 hover:underline">Delete</button>
              </div>
              {g.description && <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{g.description}</p>}
              {g.deadline && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Deadline: {new Date(g.deadline).toLocaleDateString()}
                </p>
              )}
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-700 dark:text-slate-300">{formatMoney(g.currentAmount, currency)}</span>
                <span className="text-slate-500 dark:text-slate-400">{formatMoney(g.targetAmount, currency)}</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-3 mb-2">
                <div
                  className={`h-3 rounded-full transition-all ${pct >= 100 ? "bg-green-500" : "bg-blue-500"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex justify-between items-center">
                <span className={`text-sm font-medium ${pct >= 100 ? "text-green-600 dark:text-green-400" : "text-slate-700 dark:text-slate-300"}`}>
                  {pct}%{pct >= 100 ? " ✓ Goal reached!" : ""}
                </span>
                {addingTo === g.id ? (
                  <div className="flex gap-2">
                    <input type="number" step="0.01" value={addAmount} onChange={(e) => setAddAmount(e.target.value)}
                      placeholder="Amount" className="w-24 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-2 py-1 text-sm" />
                    <button onClick={() => handleSave(g.id)}
                      className="text-sm bg-green-600 text-white rounded-lg px-3 py-1 hover:bg-green-700">Save</button>
                    <button onClick={() => setAddingTo(null)} className="text-sm text-slate-600 dark:text-slate-400">Cancel</button>
                  </div>
                ) : (
                  <button onClick={() => setAddingTo(g.id)}
                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline">+ Add savings</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {goals.length === 0 && !showForm && (
        <p className="text-slate-500 dark:text-slate-400 text-sm">No savings goals yet. Create one to start tracking.</p>
      )}
    </div>
  );
}
