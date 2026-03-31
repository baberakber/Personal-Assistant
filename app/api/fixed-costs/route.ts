import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const CreateFixedCostSchema = z.object({
  businessId: z.string(),
  description: z.string().min(1),
  amount: z.number().positive(),
  frequency: z.enum(["weekly", "monthly", "yearly"]),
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
  const fixedCosts = await prisma.fixedCost.findMany({
    where: { businessId },
  });
  return NextResponse.json(fixedCosts);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreateFixedCostSchema.parse(body);
    const business = await prisma.business.findFirst({
      where: { id: data.businessId, userId: session.user.id },
    });
    if (!business) return NextResponse.json(null, { status: 404 });
    const fixedCost = await prisma.fixedCost.create({
      data: {
        businessId: data.businessId,
        description: data.description,
        amount: data.amount,
        frequency: data.frequency,
      },
    });
    return NextResponse.json(fixedCost);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
