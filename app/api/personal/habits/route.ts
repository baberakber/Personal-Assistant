import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Schema = z.object({
  name: z.string().min(1),
  frequency: z.enum(["daily", "weekly"]).default("daily"),
  target: z.string().optional(),
  color: z.string().optional(),
});

export async function GET() {
  const session = await requireAuth();
  const habits = await prisma.habit.findMany({
    where: { userId: session.user.id },
    include: { logs: { orderBy: { date: "desc" }, take: 30 } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(habits);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = Schema.parse(body);
    const habit = await prisma.habit.create({
      data: { userId: session.user.id, name: data.name, frequency: data.frequency, target: data.target ?? null, color: data.color ?? null },
      include: { logs: true },
    });
    return NextResponse.json(habit);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
