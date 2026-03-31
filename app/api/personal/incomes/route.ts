import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { startOfMonth, endOfMonth } from "date-fns";

const CreatePersonalIncomeSchema = z.object({
  amount: z.number().positive(),
  date: z.string().datetime().or(z.string()),
  source: z.string().optional(),
});

export async function GET() {
  const session = await requireAuth();
  const items = await prisma.personalIncome.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreatePersonalIncomeSchema.parse(body);
    const date =
      typeof data.date === "string" && !data.date.includes("T")
        ? new Date(data.date + "T12:00:00Z")
        : new Date(data.date);
    const item = await prisma.personalIncome.create({
      data: {
        userId: session.user.id,
        amount: data.amount,
        date,
        source: data.source ?? null,
      },
    });
    return NextResponse.json(item);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
