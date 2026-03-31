import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const CreateInvestmentSchema = z.object({
  businessId: z.string(),
  amount: z.number().positive(),
  date: z.string().datetime().or(z.string()),
  investorName: z.string().optional(),
  type: z.string().optional(), // Owner Capital, Partner Capital, Loan, Angel Investment
  description: z.string().optional(),
  notes: z.string().optional(),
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
  const investments = await prisma.investment.findMany({
    where: { businessId },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(investments);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreateInvestmentSchema.parse(body);
    const business = await prisma.business.findFirst({
      where: { id: data.businessId, userId: session.user.id },
    });
    if (!business) return NextResponse.json(null, { status: 404 });
    const date = typeof data.date === "string" && !data.date.includes("T")
      ? new Date(data.date + "T12:00:00Z")
      : new Date(data.date);
    const investment = await prisma.investment.create({
      data: {
        businessId: data.businessId,
        amount: data.amount,
        date,
        investorName: data.investorName ?? null,
        type: data.type ?? null,
        description: data.description ?? null,
        notes: data.notes ?? null,
      },
    });
    return NextResponse.json(investment);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
