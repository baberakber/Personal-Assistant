import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { startOfDay } from "date-fns";

const UpdateSchema = z.object({
  date: z.string().datetime().or(z.string()).optional(),
  weight: z.number().positive().nullable().optional(),
  steps: z.number().int().min(0).nullable().optional(),
  exerciseMinutes: z.number().int().min(0).nullable().optional(),
  sleepHours: z.number().min(0).nullable().optional(),
  notes: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const existing = await prisma.healthEntry.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });
  const body = await req.json();
  const data = UpdateSchema.parse(body);
  const update: Record<string, unknown> = {};
  if (data.weight !== undefined) update.weight = data.weight;
  if (data.steps !== undefined) update.steps = data.steps;
  if (data.exerciseMinutes !== undefined) update.exerciseMinutes = data.exerciseMinutes;
  if (data.sleepHours !== undefined) update.sleepHours = data.sleepHours;
  if (data.notes !== undefined) update.notes = data.notes;
  if (data.date !== undefined) {
    const d =
      typeof data.date === "string" && !data.date.includes("T")
        ? startOfDay(new Date(data.date + "T12:00:00Z"))
        : startOfDay(new Date(data.date));
    update.date = d;
  }
  const updated = await prisma.healthEntry.update({
    where: { id },
    data: update,
  });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const existing = await prisma.healthEntry.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });
  await prisma.healthEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
