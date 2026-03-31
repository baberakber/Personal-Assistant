import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

const ReminderSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  date: z.string(), // ISO
  remindDaysBefore: z.number().int().min(0).max(365).optional(),
});

export async function GET() {
  const session = await requireAuth();
  const reminders = await prisma.personalReminder.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "asc" },
  });
  return NextResponse.json(reminders);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = ReminderSchema.parse(body);
    const reminder = await prisma.personalReminder.create({
      data: {
        userId: session.user.id,
        title: data.title,
        description: data.description ?? null,
        date: new Date(data.date),
        remindDaysBefore: data.remindDaysBefore ?? 3,
      },
    });
    return NextResponse.json(reminder);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    }
    throw e;
  }
}

