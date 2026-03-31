import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import { startOfMonth, endOfMonth, addDays, startOfDay, endOfDay, subDays } from "date-fns";

function habitStreak(logs: { date: string }[], todayStrParam: string): number {
  let streak = 0;
  let d = new Date(todayStrParam);
  const logSet = new Set(logs.map((l) => (typeof l.date === "string" ? l.date : new Date(l.date).toISOString().slice(0, 10))));
  while (true) {
    const key = d.toISOString().slice(0, 10);
    if (!logSet.has(key)) break;
    streak++;
    d = subDays(d, 1);
  }
  return streak;
}

export async function GET(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });
  const userId = token?.sub;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);
    const soon = addDays(now, 7);
    const todayStr = now.toISOString().slice(0, 10);
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);

    const logsSinceStr = subDays(now, 60).toISOString().slice(0, 10);

    const [
      monthExpenses,
      monthIncomes,
      allExpensesAgg,
      allIncomesAgg,
      budgets,
      allTasks,
      habits,
      savingsGoals,
      subscriptions,
      notes,
      user,
    ] = await Promise.all([
      prisma.personalExpense.findMany({
        where: { userId, date: { gte: start, lte: end } },
        select: { amount: true, category: true, date: true },
      }),
      prisma.personalIncome.findMany({
        where: { userId, date: { gte: start, lte: end } },
        select: { amount: true, date: true },
      }),
      prisma.personalExpense.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      prisma.personalIncome.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      prisma.personalBudget.findMany({ where: { userId } }),
      prisma.task.findMany({
        where: { userId },
        orderBy: [{ done: "asc" }, { dueDate: "asc" }],
        select: { id: true, title: true, dueDate: true, priority: true, done: true },
      }),
      prisma.habit.findMany({
        where: { userId },
        include: {
          logs: {
            where: { date: { gte: logsSinceStr } },
            select: { date: true },
          },
        },
      }),
      prisma.savingsGoal.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
      prisma.personalSubscription.findMany({
        where: { userId },
        orderBy: { nextDueDate: "asc" },
      }),
      prisma.note.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: { id: true, title: true, category: true },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { currency: true },
      }),
    ]);

    const currency = user?.currency ?? "USD";

    // Use typed aliases for clarity
    const expenses = monthExpenses;
    const incomes = monthIncomes;

    const sum = (arr: { amount: number }[]) => arr.reduce((a, b) => a + b.amount, 0);

    const expensesThisMonth = sum(expenses);
    const incomesThisMonth = sum(incomes);

    const todayTasks = allTasks.filter(
      (t) => !t.done && t.dueDate && t.dueDate >= todayStart && t.dueDate <= todayEnd
    );
    const overdueTasks = allTasks.filter(
      (t) => !t.done && t.dueDate && t.dueDate < todayStart
    );
    const tasksForOverview = [...overdueTasks, ...todayTasks].slice(0, 10);

    const habitsWithStreak = habits.map((h) => {
      const logDates = h.logs.map((l) => (typeof l.date === "string" ? l.date : new Date(l.date).toISOString().slice(0, 10)));
      const doneToday = logDates.includes(todayStr);
      const streak = habitStreak(h.logs.map((l) => ({ date: typeof l.date === "string" ? l.date : new Date(l.date).toISOString().slice(0, 10) })), todayStr);
      const totalDays = 30;
      const completedDays = h.logs.filter((l) => {
        const d = new Date(l.date);
        return d >= subDays(now, totalDays) && d <= now;
      }).length;
      const completionPct = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
      return {
        id: h.id,
        name: h.name,
        target: h.target,
        frequency: h.frequency,
        doneToday,
        streak,
        completionPct,
        color: h.color,
      };
    });

    const budgetVsActual = budgets.map((b) => {
      const actual =
        b.category === null
          ? expensesThisMonth
          : expenses
              .filter((e) => e.category === b.category)
              .reduce((a, e) => a + e.amount, 0);
      const budgetAmount = b.period === "yearly" ? b.amount / 12 : b.amount;
      const remaining = Math.max(0, budgetAmount - actual);
      return {
        category: b.category ?? "Total",
        budget: budgetAmount,
        actual,
        remaining,
        percentUsed: budgetAmount > 0 ? (actual / budgetAmount) * 100 : 0,
      };
    });

    const totalBudgetRemaining = budgetVsActual.reduce((a, b) => a + b.remaining, 0);

    const categoryMap: Record<string, number> = {};
    expenses.forEach((e) => {
      const cat = e.category ?? "Other";
      categoryMap[cat] = (categoryMap[cat] ?? 0) + e.amount;
    });
    const categoryBreakdown = Object.entries(categoryMap)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const upcomingSubscriptions = subscriptions.filter(
      (s) => s.nextDueDate && s.nextDueDate <= soon
    );

    const response = NextResponse.json({
      currency,
      thisMonth: {
        expenses: expensesThisMonth,
        incomes: incomesThisMonth,
        savings: incomesThisMonth - expensesThisMonth,
      },
      totals: {
        expenses: allExpensesAgg._sum.amount ?? 0,
        incomes: allIncomesAgg._sum.amount ?? 0,
      },
      budgetVsActual,
      totalBudgetRemaining,
      categoryBreakdown,
      tasks: allTasks.filter((t) => !t.done).slice(0, 5),
      todayTasks: tasksForOverview,
      overdueCount: overdueTasks.length,
      habits: habitsWithStreak,
      savingsGoals,
      upcomingSubscriptions,
      recentNotes: notes,
    });
    response.headers.set("Cache-Control", "private, max-age=60, stale-while-revalidate=300");
    return response;
  } catch (err) {
    console.error("[personal/overview]", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { error: "Internal server error", message },
      { status: 500 }
    );
  }
}
