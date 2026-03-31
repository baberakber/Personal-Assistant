import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

const UpdateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  remindDaysBefore: z.number().int().min(0).max(365).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;

  const existing = await prisma.personalReminder.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });

  const body = await req.json();
  const data = UpdateSchema.parse(body);

  const updated = await prisma.personalReminder.update({
    where: { id },
    data: {
      title: data.title ?? existing.title,
      description:
        data.description !== undefined ? data.description : existing.description,
      date:
        data.date !== undefined
          ? data.date
            ? new Date(data.date)
            : existing.date
          : existing.date,
      remindDaysBefore:
        data.remindDaysBefore !== undefined
          ? data.remindDaysBefore
          : existing.remindDaysBefore,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;

  const existing = await prisma.personalReminder.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });

  await prisma.personalReminder.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

