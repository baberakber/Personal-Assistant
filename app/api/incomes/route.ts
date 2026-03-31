import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const CreateIncomeSchema = z.object({
  businessId: z.string(),
  amount: z.number().positive(),
  date: z.string().datetime().or(z.string()),
  customer: z.string().optional(),
  product: z.string().optional(),
  quantity: z.number().optional(),
  price: z.number().optional(),
  paymentMethod: z.string().optional(),
  source: z.string().optional(),
  description: z.string().optional(),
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
  const incomes = await prisma.income.findMany({
    where: { businessId },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(incomes);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreateIncomeSchema.parse(body);
    const business = await prisma.business.findFirst({
      where: { id: data.businessId, userId: session.user.id },
    });
    if (!business) return NextResponse.json(null, { status: 404 });
    const date = typeof data.date === "string" && !data.date.includes("T")
      ? new Date(data.date + "T12:00:00Z")
      : new Date(data.date);
    const income = await prisma.income.create({
      data: {
        businessId: data.businessId,
        amount: data.amount,
        date,
        customer: data.customer ?? null,
        product: data.product ?? null,
        quantity: data.quantity ?? null,
        price: data.price ?? null,
        paymentMethod: data.paymentMethod ?? null,
        source: data.source ?? null,
        description: data.description ?? null,
      },
    });
    return NextResponse.json(income);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
