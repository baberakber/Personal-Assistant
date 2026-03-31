import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { startOfMonth, endOfMonth } from "date-fns";

export async function GET() {
  const session = await requireAuth();
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const businesses = await prisma.business.findMany({
    where: { userId: session.user.id },
    include: {
      expenses: { where: { date: { gte: monthStart, lte: monthEnd } } },
      incomes: { where: { date: { gte: monthStart, lte: monthEnd } } },
      fixedCosts: true,
    },
  });

  const result = businesses.map((b) => {
    const expenses = b.expenses.reduce((a, e) => a + e.amount, 0);
    const incomes = b.incomes.reduce((a, i) => a + i.amount, 0);
    const fixedMonthly = b.fixedCosts.reduce((a, f) => {
      if (f.frequency === "monthly") return a + f.amount;
      if (f.frequency === "yearly") return a + f.amount / 12;
      if (f.frequency === "weekly") return a + f.amount * 4.33;
      return a;
    }, 0);
    return {
      id: b.id,
      name: b.name,
      currency: b.currency,
      expenses,
      incomes,
      fixedMonthly,
      profitLoss: incomes - expenses - fixedMonthly,
    };
  });

  return NextResponse.json(result);
}
