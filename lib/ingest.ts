import { prisma } from "@/lib/db";
import { parseMessage } from "@/lib/messaging-parser";

export type IngestInput = {
  message: string;
  userId: string;
  businessId?: string;
};

export type IngestResult =
  | { ok: true; created: string; id: string }
  | { error: string; hint?: string; status: number };

export async function runIngest(input: IngestInput): Promise<IngestResult> {
  const { message, userId, businessId: explicitBusinessId } = input;
  const parsed = parseMessage(message);
  if (!parsed) {
    return {
      error: "Could not parse message.",
      hint: "Commands: expense 50 coffee | income 200 sales | investment 100 equipment | fixed 500 rent monthly | note text | task title [by date] | done title | habit name | goal save 100 Laptop",
      status: 400,
    };
  }

  const cmd = parsed.command;

  // ---- Personal commands ----
  if (cmd.type === "note") {
    const words = cmd.text.split(/\s+/);
    const title = words.slice(0, 5).join(" ");
    const content = cmd.text;
    const note = await prisma.note.create({
      data: { userId, title, content },
    });
    return { ok: true, created: "note", id: note.id };
  }

  if (cmd.type === "task") {
    const task = await prisma.task.create({
      data: {
        userId,
        title: cmd.title,
        dueDate: cmd.dueDate ? new Date(cmd.dueDate) : null,
        priority: "medium",
      },
    });
    return { ok: true, created: "task", id: task.id };
  }

  if (cmd.type === "done") {
    const tasks = await prisma.task.findMany({
      where: { userId, done: false, title: { contains: cmd.titleFragment } },
    });
    if (tasks.length === 0) {
      return { error: `No pending task matching "${cmd.titleFragment}"`, status: 404 };
    }
    const task = tasks[0];
    await prisma.task.update({ where: { id: task.id }, data: { done: true } });
    return { ok: true, created: "task_done", id: task.id };
  }

  if (cmd.type === "habit") {
    const habits = await prisma.habit.findMany({
      where: { userId, name: { contains: cmd.name } },
    });
    if (habits.length === 0) {
      return { error: `No habit matching "${cmd.name}"`, status: 404 };
    }
    const habit = habits[0];
    const dateStr = new Date().toISOString().slice(0, 10);
    const log = await prisma.habitLog.upsert({
      where: { habitId_date: { habitId: habit.id, date: dateStr } },
      update: { done: true },
      create: { habitId: habit.id, date: dateStr, done: true },
    });
    return { ok: true, created: "habit_log", id: log.id };
  }

  if (cmd.type === "goal_save") {
    const goals = await prisma.savingsGoal.findMany({
      where: { userId, title: { contains: cmd.title } },
    });
    if (goals.length === 0) {
      return { error: `No savings goal matching "${cmd.title}"`, status: 404 };
    }
    const goal = goals[0];
    const updated = await prisma.savingsGoal.update({
      where: { id: goal.id },
      data: { currentAmount: goal.currentAmount + cmd.amount },
    });
    return { ok: true, created: "savings_goal_update", id: updated.id };
  }

  // ---- Business commands ----
  let businessId = explicitBusinessId;
  if (!businessId && parsed.businessName) {
    const business = await prisma.business.findFirst({
      where: { userId, name: { contains: parsed.businessName } },
    });
    businessId = business?.id ?? undefined;
  }
  if (!businessId) {
    const defaultBusiness = await prisma.business.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
    businessId = defaultBusiness?.id ?? undefined;
  }
  if (!businessId) {
    return { error: "No business found. Create a business in the app first.", status: 400 };
  }

  const business = await prisma.business.findFirst({ where: { id: businessId, userId } });
  if (!business) return { error: "Business not found", status: 404 };

  const date = new Date();

  switch (cmd.type) {
    case "expense": {
      const expense = await prisma.expense.create({
        data: { businessId, amount: cmd.amount, date, category: cmd.category ?? null, description: cmd.description ?? null },
      });
      return { ok: true, created: "expense", id: expense.id };
    }
    case "investment": {
      const investment = await prisma.investment.create({
        data: { businessId, amount: cmd.amount, date, type: cmd.investmentType ?? null, description: cmd.description ?? null },
      });
      return { ok: true, created: "investment", id: investment.id };
    }
    case "income": {
      const income = await prisma.income.create({
        data: { businessId, amount: cmd.amount, date, source: cmd.source ?? null, description: cmd.description ?? null },
      });
      return { ok: true, created: "income", id: income.id };
    }
    case "fixed": {
      const fixedCost = await prisma.fixedCost.create({
        data: { businessId, description: cmd.description, amount: cmd.amount, frequency: cmd.frequency },
      });
      return { ok: true, created: "fixedCost", id: fixedCost.id };
    }
    default:
      return { error: "Unknown command", status: 400 };
  }
}
