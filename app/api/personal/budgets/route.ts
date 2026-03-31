import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const CreatePersonalBudgetSchema = z.object({
  category: z.string().optional(),
  amount: z.number().positive(),
  period: z.enum(["monthly", "yearly"]),
});

export async function GET() {
  const session = await requireAuth();
  const items = await prisma.personalBudget.findMany({
    where: { userId: session.user.id },
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreatePersonalBudgetSchema.parse(body);
    const item = await prisma.personalBudget.create({
      data: {
        userId: session.user.id,
        category: data.category ?? null,
        amount: data.amount,
        period: data.period,
      },
    });
    return NextResponse.json(item);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
