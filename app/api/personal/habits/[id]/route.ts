import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const habit = await prisma.habit.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!habit) return NextResponse.json(null, { status: 404 });
  await prisma.habit.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const habit = await prisma.habit.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!habit) return NextResponse.json(null, { status: 404 });
  const { date } = await req.json();
  const dateStr = date ?? new Date().toISOString().slice(0, 10);
  const log = await prisma.habitLog.upsert({
    where: { habitId_date: { habitId: id, date: dateStr } },
    update: { done: true },
    create: { habitId: id, date: dateStr, done: true },
  });
  return NextResponse.json(log);
}
