import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const CreateBudgetSchema = z.object({
  businessId: z.string(),
  category: z.string().optional(),
  amount: z.number().positive(),
  period: z.enum(["monthly", "yearly"]),
});

export async function GET(req: Request) {
  const session = await requireAuth();
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId");
  if (!businessId) return NextResponse.json({ error: "businessId required" }, { status: 400 });
  const business = await prisma.business.findFirst({
    where: { id: businessId, userId: session.user.id },
  });
  if (!business) return NextResponse.json(null, { status: 404 });
  const budgets = await prisma.budget.findMany({
    where: { businessId },
  });
  return NextResponse.json(budgets);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreateBudgetSchema.parse(body);
    const business = await prisma.business.findFirst({
      where: { id: data.businessId, userId: session.user.id },
    });
    if (!business) return NextResponse.json(null, { status: 404 });
    const budget = await prisma.budget.create({
      data: {
        businessId: data.businessId,
        category: data.category ?? null,
        amount: data.amount,
        period: data.period,
      },
    });
    return NextResponse.json(budget);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
