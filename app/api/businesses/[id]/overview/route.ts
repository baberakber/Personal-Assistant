import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { startOfMonth, endOfMonth, startOfYear, endOfYear, subMonths } from "date-fns";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id: businessId } = await params;
  const business = await prisma.business.findFirst({
    where: { id: businessId, userId: session.user.id },
  });
  if (!business) return NextResponse.json(null, { status: 404 });

  const now = new Date();
  const thisMonthStart = startOfMonth(now);
  const thisMonthEnd = endOfMonth(now);
  const ytdStart = startOfYear(now);
  const ytdEnd = endOfYear(now);
  const chart6Start = startOfMonth(subMonths(now, 5));

  const [
    expensesAgg,
    investmentsAgg,
    incomesAgg,
    monthExpenses,
    monthIncomes,
    ytdExpenses,
    ytdIncomes,
    chartExpenses,
    chartIncomes,
    fixedCosts,
    budgets,
  ] = await Promise.all([
    prisma.expense.aggregate({ where: { businessId }, _sum: { amount: true } }),
    prisma.investment.aggregate({ where: { businessId }, _sum: { amount: true } }),
    prisma.income.aggregate({ where: { businessId }, _sum: { amount: true } }),
    prisma.expense.findMany({
      where: { businessId, date: { gte: thisMonthStart, lte: thisMonthEnd } },
      select: { amount: true, category: true },
    }),
    prisma.income.findMany({
      where: { businessId, date: { gte: thisMonthStart, lte: thisMonthEnd } },
      select: { amount: true },
    }),
    prisma.expense.aggregate({
      where: { businessId, date: { gte: ytdStart, lte: ytdEnd } },
      _sum: { amount: true },
    }),
    prisma.income.aggregate({
      where: { businessId, date: { gte: ytdStart, lte: ytdEnd } },
      _sum: { amount: true },
    }),
    prisma.expense.findMany({
      where: { businessId, date: { gte: chart6Start } },
      select: { amount: true, date: true },
    }),
    prisma.income.findMany({
      where: { businessId, date: { gte: chart6Start } },
      select: { amount: true, date: true },
    }),
    prisma.fixedCost.findMany({ where: { businessId } }),
    prisma.budget.findMany({ where: { businessId } }),
  ]);

  const sum = (arr: { amount: number }[]) => arr.reduce((a, b) => a + b.amount, 0);
  const sumInRange = (
    arr: { amount: number; date: Date }[],
    start: Date,
    end: Date
  ) =>
    arr
      .filter((x) => x.date >= start && x.date <= end)
      .reduce((a, b) => a + b.amount, 0);

  const totalExpenses = expensesAgg._sum.amount ?? 0;
  const totalInvestments = investmentsAgg._sum.amount ?? 0;
  const totalIncomes = incomesAgg._sum.amount ?? 0;
  const expensesThisMonth = sum(monthExpenses);
  const incomesThisMonth = sum(monthIncomes);
  const expensesYtd = ytdExpenses._sum.amount ?? 0;
  const incomesYtd = ytdIncomes._sum.amount ?? 0;

  // Fixed costs: normalize to monthly
  const fixedCostMonthly = fixedCosts.reduce((acc, fc) => {
    if (fc.frequency === "monthly") return acc + fc.amount;
    if (fc.frequency === "yearly") return acc + fc.amount / 12;
    if (fc.frequency === "weekly") return acc + fc.amount * 4.33;
    return acc;
  }, 0);
  const totalFixedCostMonthly = fixedCostMonthly;

  // Cash flow: Cash In (investments + income) - Cash Out (expenses + fixed costs)
  const cashIn = totalInvestments + totalIncomes;
  const fixedCostYtd = totalFixedCostMonthly * (now.getMonth() + 1);
  const cashOut = totalExpenses + fixedCostYtd;
  const cashBalance = cashIn - cashOut;

  const profitLossThisMonth = incomesThisMonth - expensesThisMonth - totalFixedCostMonthly;
  const profitLossYtd = incomesYtd - expensesYtd - fixedCostYtd;
  const totalRevenue = totalIncomes;
  const totalExpensesAll = totalExpenses + fixedCostYtd;
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  // Budget vs actual (monthly): compare to expenses in that category this month
  const budgetVsActual = budgets.map((b) => {
    const actual =
      b.category === null
        ? expensesThisMonth
        : monthExpenses
            .filter((e) => e.category === b.category)
            .reduce((a, e) => a + e.amount, 0);
    const budgetAmount = b.period === "yearly" ? b.amount / 12 : b.amount;
    return {
      category: b.category ?? "Total",
      budget: budgetAmount,
      actual,
      period: b.period,
      percentUsed: budgetAmount > 0 ? (actual / budgetAmount) * 100 : 0,
    };
  });

  // Last 6 months for chart (only uses data from chart6Start onwards)
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(now, 5 - i);
    const s = startOfMonth(d);
    const e = endOfMonth(d);
    return {
      month: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      expenses: sumInRange(chartExpenses, s, e),
      income: sumInRange(chartIncomes, s, e),
    };
  });

  const response = NextResponse.json({
    business,
    totals: {
      expenses: totalExpenses,
      investments: totalInvestments,
      incomes: totalIncomes,
      fixedCostsMonthly: totalFixedCostMonthly,
      fixedCosts: fixedCosts,
    },
    cashFlow: {
      cashIn,
      cashOut,
      cashBalance,
    },
    thisMonth: {
      expenses: expensesThisMonth,
      incomes: incomesThisMonth,
      profitLoss: profitLossThisMonth,
    },
    ytd: {
      expenses: expensesYtd,
      incomes: incomesYtd,
      profitLoss: profitLossYtd,
    },
    summary: {
      totalRevenue,
      totalExpenses: totalExpensesAll,
      netProfit,
      profitMargin,
    },
    budgetVsActual,
    chartData: last6Months,
  });
  response.headers.set("Cache-Control", "private, max-age=60, stale-while-revalidate=300");
  return response;
}
