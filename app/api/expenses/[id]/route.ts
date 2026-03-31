import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const UpdateSchema = z.object({
  amount: z.number().positive().optional(),
  date: z.string().optional(),
  category: z.string().nullable().optional(),
  vendor: z.string().nullable().optional(),
  paymentMethod: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const expense = await prisma.expense.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!expense || expense.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  const body = await req.json();
  const data = UpdateSchema.parse(body);
  const updated = await prisma.expense.update({
    where: { id },
    data: {
      ...data,
      date: data.date ? new Date(data.date) : undefined,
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
  const expense = await prisma.expense.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!expense || expense.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  await prisma.expense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
