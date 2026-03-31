import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { startOfMonth, endOfMonth, addDays, format } from "date-fns";

/**
 * GET /api/messaging/digest?userId=<id>
 * Returns a text digest for the user. Call daily via cron-job.org or similar.
 * To push to Telegram, pass sendTelegram=true and ensure TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID are set.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  if (!userId)
    return NextResponse.json({ error: "userId required" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const soon = addDays(now, 7);

  const [
    tasks,
    habits,
    personalExpenses,
    personalBudgets,
    subscriptions,
    savingsGoals,
  ] = await Promise.all([
    prisma.task.findMany({
      where: { userId, done: false },
      orderBy: { dueDate: "asc" },
    }),
    prisma.habit.findMany({
      where: { userId },
      include: {
        logs: { where: { date: now.toISOString().slice(0, 10) } },
      },
    }),
    prisma.personalExpense.findMany({
      where: { userId, date: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.personalBudget.findMany({ where: { userId } }),
    prisma.personalSubscription.findMany({
      where: { userId, nextDueDate: { lte: soon } },
      orderBy: { nextDueDate: "asc" },
    }),
    prisma.savingsGoal.findMany({ where: { userId } }),
  ]);

  const todayStr = now.toISOString().slice(0, 10);
  const tasksDueToday = tasks.filter(
    (t) => t.dueDate && t.dueDate.toISOString().slice(0, 10) <= todayStr
  );
  const habitsNotDone = habits.filter((h) => h.logs.length === 0);

  const totalExpenses = personalExpenses.reduce((a, e) => a + e.amount, 0);
  const budgetTotal = personalBudgets
    .filter((b) => !b.category)
    .reduce(
      (a, b) => a + (b.period === "yearly" ? b.amount / 12 : b.amount),
      0
    );

  const lines: string[] = [
    `Good morning, ${user.name ?? user.email.split("@")[0]}! Here is your daily digest:`,
    "",
  ];

  if (tasksDueToday.length > 0) {
    lines.push(`Tasks due today (${tasksDueToday.length}):`);
    tasksDueToday.slice(0, 5).forEach((t) => lines.push(`  • ${t.title}`));
    lines.push("");
  }

  if (habitsNotDone.length > 0) {
    lines.push(
      `Habits pending today: ${habitsNotDone.map((h) => h.name).join(", ")}`
    );
    lines.push("");
  }

  if (budgetTotal > 0) {
    const pct = Math.round((totalExpenses / budgetTotal) * 100);
    lines.push(
      `This month: spent $${totalExpenses.toFixed(0)} of $${budgetTotal.toFixed(0)} budget (${pct}%)`
    );
    lines.push("");
  }

  if (subscriptions.length > 0) {
    lines.push("Upcoming renewals:");
    subscriptions.slice(0, 5).forEach((s) => {
      const due = s.nextDueDate ? format(s.nextDueDate, "MMM d") : "soon";
      lines.push(`  • ${s.description}: $${s.amount} on ${due}`);
    });
    lines.push("");
  }

  if (savingsGoals.length > 0) {
    lines.push("Savings progress:");
    savingsGoals.slice(0, 3).forEach((g) => {
      const pct = Math.min(
        100,
        Math.round((g.currentAmount / g.targetAmount) * 100)
      );
      lines.push(
        `  • ${g.title}: $${g.currentAmount.toFixed(0)} / $${g.targetAmount.toFixed(0)} (${pct}%)`
      );
    });
    lines.push("");
  }

  const digest = lines.join("\n");

  // Optional: send to Telegram
  const chatId = process.env.TELEGRAM_DIGEST_CHAT_ID;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (chatId && token && searchParams.get("sendTelegram") === "true") {
    await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: digest }),
      }
    );
  }

  return NextResponse.json({ digest });
}
