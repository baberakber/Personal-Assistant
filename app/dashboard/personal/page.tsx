"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import Link from "next/link";
import { fetchJsonCached, getCachedJson, setCachedJson } from "@/lib/clientJsonCache";

type CategoryItem = { category: string; amount: number };
type Task = { id: string; title: string; dueDate: string | null; priority: string; done?: boolean };
type HabitOverview = { id: string; name: string; doneToday: boolean; streak: number; completionPct: number; target?: string | null };
type SavingsGoal = { id: string; title: string; targetAmount: number; currentAmount: number };
type Subscription = { id: string; description: string; amount: number; nextDueDate: string | null };
type NoteOverview = { id: string; title: string; category?: string | null };

type Overview = {
  currency: string;
  thisMonth: { expenses: number; incomes: number; savings: number };
  totals: { expenses: number; incomes: number };
  budgetVsActual: { category: string; budget: number; actual: number; remaining: number; percentUsed: number }[];
  totalBudgetRemaining?: number;
  categoryBreakdown: CategoryItem[];
  tasks: Task[];
  todayTasks: Task[];
  overdueCount: number;
  habits: HabitOverview[];
  savingsGoals: SavingsGoal[];
  upcomingSubscriptions: Subscription[];
  recentNotes: NoteOverview[];
};

const PIE_COLORS = ["#0d9488", "#059669", "#475569", "#0f766e", "#64748b", "#0891b2", "#d97706", "#94a3b8"];

function formatMoney(n: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n);
}

function formatDate(s: string | null) {
  return s ? new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
}

function normalizeOverview(parsed: unknown): Overview {
  const p = parsed as Partial<Overview>;
  return {
    currency: typeof p.currency === "string" ? p.currency : "USD",
    thisMonth:
      p.thisMonth ?? { expenses: 0, incomes: 0, savings: 0 },
    totals:
      p.totals ?? { expenses: 0, incomes: 0 },
    budgetVsActual: Array.isArray(p.budgetVsActual) ? p.budgetVsActual : [],
    totalBudgetRemaining: typeof p.totalBudgetRemaining === "number" ? p.totalBudgetRemaining : 0,
    categoryBreakdown: Array.isArray(p.categoryBreakdown) ? p.categoryBreakdown : [],
    tasks: Array.isArray(p.tasks) ? p.tasks : [],
    todayTasks: Array.isArray(p.todayTasks) ? p.todayTasks : [],
    overdueCount: typeof p.overdueCount === "number" ? p.overdueCount : 0,
    habits: Array.isArray(p.habits) ? p.habits : [],
    savingsGoals: Array.isArray(p.savingsGoals) ? p.savingsGoals : [],
    upcomingSubscriptions: Array.isArray(p.upcomingSubscriptions) ? p.upcomingSubscriptions : [],
    recentNotes: Array.isArray(p.recentNotes) ? p.recentNotes : [],
  };
}

export default function PersonalDashboardPage() {
  const cacheKey = "personal:overview";
  const cached = getCachedJson<unknown>(cacheKey);

  const [data, setData] = useState<Overview>(() => normalizeOverview(cached ?? {}));
  const [loading, setLoading] = useState<boolean>(() => cached === undefined);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setErrorStatus(null);
    setErrorMessage(null);
    fetchJsonCached<unknown>(cacheKey, "/api/personal/overview")
      .then((parsed) => {
        if (parsed !== null) {
          const normalized = normalizeOverview(parsed);
          setCachedJson(cacheKey, parsed);
          setData(normalized);
        } else {
          setErrorMessage("Failed to load dashboard");
        }
      })
      .catch((e) => {
        setErrorStatus(0);
        setErrorMessage(e instanceof Error ? e.message : "Network error");
      })
      .finally(() => setLoading(false));
  }, []);

  if (errorMessage && !loading) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-6 text-center">
        <p className="text-[var(--muted)] mb-2">
          {errorStatus === 401
            ? "Please log in again to view your dashboard."
            : "Failed to load dashboard."}
        </p>
        {errorMessage && (
          <p className="text-sm text-[var(--muted)] mb-3 font-mono max-w-md mx-auto break-words">
            {errorMessage}
          </p>
        )}
        {errorStatus === 401 ? (
          <a href="/login" className="text-[var(--primary)] font-medium hover:underline">
            Go to login
          </a>
        ) : (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  const currency = data.currency ?? "USD";
  const maxStreak = data.habits.length ? Math.max(...data.habits.map((h) => h.streak), 0) : 0;

  return (
    <div className="space-y-6">
      <h1 className="page-heading sr-only">Personal overview</h1>

      {/* Widget row 1: Today's Tasks, Habit Progress, Monthly Spending */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card card-hover p-5">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[var(--muted)] text-sm font-medium">Today&apos;s Tasks</span>
            <Link href="/dashboard/personal/tasks" className="text-xs text-[var(--primary)] font-medium hover:underline">View all</Link>
          </div>
          {data.todayTasks.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No tasks due today.</p>
          ) : (
            <ul className="space-y-2">
              {data.todayTasks.slice(0, 5).map((t) => (
                <li key={t.id} className="text-sm flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] shrink-0" />
                  <span className="text-[var(--foreground)] truncate">{t.title}</span>
                  {t.dueDate && <span className="text-xs text-[var(--muted)] ml-auto shrink-0">{formatDate(t.dueDate)}</span>}
                </li>
              ))}
            </ul>
          )}
          {data.overdueCount > 0 && (
            <p className="text-xs text-[var(--danger)] mt-2">{data.overdueCount} overdue</p>
          )}
        </div>

        <div className="card card-hover p-5">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[var(--muted)] text-sm font-medium">Habit Progress</span>
            <Link href="/dashboard/personal/habits" className="text-xs text-[var(--primary)] font-medium hover:underline">Manage</Link>
          </div>
          {data.habits.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No habits yet.</p>
          ) : (
            <>
              {maxStreak > 0 && (
                <p className="text-lg font-semibold text-[var(--foreground)] mb-2">
                  🔥 {maxStreak} day streak
                </p>
              )}
              <ul className="space-y-2">
                {data.habits.slice(0, 4).map((h) => (
                  <li key={h.id} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${h.doneToday ? "bg-[var(--success)]" : "bg-[var(--muted-bg)]"}`} />
                      <span className="text-[var(--foreground)]">{h.name}</span>
                      {h.target && <span className="text-[var(--muted)] text-xs">({h.target})</span>}
                    </span>
                    <span className="text-[var(--muted)] text-xs">{h.completionPct}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="card card-hover p-5">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[var(--muted)] text-sm font-medium">Monthly Spending</span>
            <Link href="/dashboard/personal/expenses" className="text-xs text-[var(--primary)] font-medium hover:underline">Details</Link>
          </div>
          <p className="text-xl font-semibold text-[var(--foreground)]">
            {formatMoney(data.thisMonth.expenses, currency)}
          </p>
          <p className="text-xs text-[var(--muted)] mt-1">This month</p>
        </div>
      </div>

      {/* Widget row 2: Budget Remaining, Upcoming Bills, Savings Progress */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card card-hover p-5">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[var(--muted)] text-sm font-medium">Budget Remaining</span>
            <Link href="/dashboard/personal/budgets" className="text-xs text-[var(--primary)] font-medium hover:underline">Budgets</Link>
          </div>
          <p className="text-xl font-semibold text-[var(--foreground)]">
            {formatMoney(data.totalBudgetRemaining ?? 0, currency)}
          </p>
          <p className="text-xs text-[var(--muted)] mt-1">This month</p>
        </div>

        <div className="card card-hover p-5 border-[var(--warning)]/30 bg-[var(--warning-bg)]/50">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[var(--warning)] text-sm font-medium">Upcoming Bills</span>
            <Link href="/dashboard/personal/subscriptions" className="text-xs text-[var(--warning)] font-medium hover:underline">Subscriptions</Link>
          </div>
          {data.upcomingSubscriptions.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No upcoming renewals.</p>
          ) : (
            <ul className="space-y-1.5">
              {data.upcomingSubscriptions.slice(0, 3).map((s) => (
                <li key={s.id} className="flex justify-between text-sm">
                  <span className="text-[var(--foreground)] truncate">{s.description}</span>
                  <span className="text-[var(--muted)] shrink-0">
                    {formatMoney(s.amount, currency)} {s.nextDueDate ? formatDate(s.nextDueDate) : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card card-hover p-5">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[var(--muted)] text-sm font-medium">Savings Progress</span>
            <Link href="/dashboard/personal/savings-goals" className="text-xs text-[var(--primary)] font-medium hover:underline">View all</Link>
          </div>
          {data.savingsGoals.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No savings goals yet.</p>
          ) : (
            <div className="space-y-2">
              {data.savingsGoals.slice(0, 2).map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
                return (
                  <div key={g.id}>
                    <div className="flex justify-between text-xs mb-0.5">
                      <span className="text-[var(--foreground)] truncate">{g.title}</span>
                      <span className="text-[var(--muted)]">{pct}%</span>
                    </div>
                    <div className="w-full bg-[var(--muted-bg)] rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full ${pct >= 100 ? "bg-[var(--success)]" : "bg-[var(--primary)]"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Notes Quick Access */}
      <div className="card card-hover p-5">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[var(--muted)] text-sm font-medium">Notes Quick Access</span>
          <Link href="/dashboard/personal/notes" className="text-xs text-[var(--primary)] font-medium hover:underline">All notes</Link>
        </div>
        {data.recentNotes.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No notes yet.</p>
        ) : (
          <ul className="space-y-2">
            {data.recentNotes.map((n) => (
              <li key={n.id}>
                <Link href={`/dashboard/personal/notes?edit=${n.id}`} className="text-sm text-[var(--foreground)] hover:text-[var(--primary)] hover:underline truncate block">
                  {n.title}
                  {n.category && <span className="text-[var(--muted)] text-xs ml-1">({n.category})</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Budget vs actual (this month) */}
      {data.budgetVsActual.length > 0 && (
        <div className="card card-hover p-5">
          <h3 className="section-heading mb-3">Budget vs actual (this month)</h3>
          <div className="space-y-3">
            {data.budgetVsActual.map((b) => (
              <div key={b.category} className="flex items-center gap-4">
                <span className="w-28 text-sm text-[var(--foreground)]">{b.category}</span>
                <div className="flex-1 bg-[var(--muted-bg)] rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${b.percentUsed > 100 ? "bg-[var(--danger)]" : "bg-[var(--primary)]"}`}
                    style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                  />
                </div>
                <span className="text-xs text-[var(--muted)] w-28 text-right">
                  {formatMoney(b.actual, currency)} / {formatMoney(b.budget, currency)} · {formatMoney(b.remaining, currency)} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Spending by category */}
      {data.categoryBreakdown.length > 0 && (
        <div className="card card-hover p-5">
          <h3 className="section-heading mb-3">Spending by category (this month)</h3>
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="h-52 w-full sm:w-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.categoryBreakdown} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={90} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {data.categoryBreakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatMoney(v, currency)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1">
              {data.categoryBreakdown.map((c, i) => (
                <div key={c.category} className="flex items-center gap-2 text-sm">
                  <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="text-[var(--foreground)]">{c.category}</span>
                  <span className="text-[var(--muted)]">{formatMoney(c.amount, currency)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
