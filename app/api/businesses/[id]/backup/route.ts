import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";

/**
 * GET /api/businesses/[id]/backup
 * Returns a JSON backup of the business and all related data for download before delete.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const business = await prisma.business.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!business) return NextResponse.json(null, { status: 404 });

  const [expenses, investments, incomes, budgets, fixedCosts] = await Promise.all([
    prisma.expense.findMany({ where: { businessId: id } }),
    prisma.investment.findMany({ where: { businessId: id } }),
    prisma.income.findMany({ where: { businessId: id } }),
    prisma.budget.findMany({ where: { businessId: id } }),
    prisma.fixedCost.findMany({ where: { businessId: id } }),
  ]);

  const backup = {
    exportedAt: new Date().toISOString(),
    business: {
      id: business.id,
      name: business.name,
      currency: business.currency,
      logoUrl: business.logoUrl,
      createdAt: business.createdAt,
      updatedAt: business.updatedAt,
    },
    expenses,
    investments,
    incomes,
    budgets,
    fixedCosts,
  };

  return NextResponse.json(backup);
}
