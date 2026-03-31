import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Schema = z.object({
  description: z.string().min(1),
  amount: z.number().positive(),
  frequency: z.enum(["weekly", "monthly", "yearly"]).default("monthly"),
  nextDueDate: z.string().optional(),
  category: z.string().optional(),
});

export async function GET() {
  const session = await requireAuth();
  const subs = await prisma.personalSubscription.findMany({
    where: { userId: session.user.id },
    orderBy: { nextDueDate: "asc" },
  });
  return NextResponse.json(subs);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = Schema.parse(body);
    const sub = await prisma.personalSubscription.create({
      data: {
        userId: session.user.id,
        description: data.description,
        amount: data.amount,
        frequency: data.frequency,
        nextDueDate: data.nextDueDate ? new Date(data.nextDueDate) : null,
        category: data.category ?? null,
      },
    });
    return NextResponse.json(sub);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
