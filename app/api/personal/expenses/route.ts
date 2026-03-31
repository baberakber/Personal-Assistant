import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { startOfMonth, endOfMonth } from "date-fns";

const CreatePersonalExpenseSchema = z.object({
  amount: z.number().positive(),
  date: z.string().datetime().or(z.string()),
  category: z.string().optional(),
  paymentMethod: z.string().optional(),
  description: z.string().optional(),
});

export async function GET() {
  const session = await requireAuth();
  const items = await prisma.personalExpense.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreatePersonalExpenseSchema.parse(body);
    const date =
      typeof data.date === "string" && !data.date.includes("T")
        ? new Date(data.date + "T12:00:00Z")
        : new Date(data.date);
    const item = await prisma.personalExpense.create({
      data: {
        userId: session.user.id,
        amount: data.amount,
        date,
        category: data.category ?? null,
        paymentMethod: data.paymentMethod ?? null,
        description: data.description ?? null,
      },
    });
    return NextResponse.json(item);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
