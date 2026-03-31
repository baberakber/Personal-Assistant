import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { startOfDay } from "date-fns";

const CreateSchema = z.object({
  date: z.string().datetime().or(z.string()),
  weight: z.number().positive().optional(),
  steps: z.number().int().min(0).optional(),
  exerciseMinutes: z.number().int().min(0).optional(),
  sleepHours: z.number().min(0).optional(),
  notes: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await requireAuth();
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const where: { userId: string; date?: { gte?: Date; lte?: Date } } = {
    userId: session.user.id,
  };
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = startOfDay(new Date(from));
    if (to) where.date.lte = startOfDay(new Date(to + "T23:59:59"));
  }
  const entries = await prisma.healthEntry.findMany({
    where,
    orderBy: { date: "desc" },
  });
  return NextResponse.json(entries);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreateSchema.parse(body);
    const date =
      typeof data.date === "string" && !data.date.includes("T")
        ? startOfDay(new Date(data.date + "T12:00:00Z"))
        : startOfDay(new Date(data.date));
    const entry = await prisma.healthEntry.upsert({
      where: {
        userId_date: { userId: session.user.id, date },
      },
      create: {
        userId: session.user.id,
        date,
        weight: data.weight ?? null,
        steps: data.steps ?? null,
        exerciseMinutes: data.exerciseMinutes ?? null,
        sleepHours: data.sleepHours ?? null,
        notes: data.notes ?? null,
      },
      update: {
        weight: data.weight ?? undefined,
        steps: data.steps ?? undefined,
        exerciseMinutes: data.exerciseMinutes ?? undefined,
        sleepHours: data.sleepHours ?? undefined,
        notes: data.notes ?? undefined,
      },
    });
    return NextResponse.json(entry);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
