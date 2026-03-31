import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const UpdateInitialExpenseSchema = z.object({
  amount: z.number().positive().optional(),
  date: z.string().optional(),
  category: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  vendor: z.string().optional().nullable(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const item = await prisma.initialExpense.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!item || item.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  try {
    const body = await req.json();
    const data = UpdateInitialExpenseSchema.parse(body);
    const updateData: Record<string, unknown> = { ...data };
    if (data.date)
      updateData.date = typeof data.date === "string" && !data.date.includes("T")
        ? new Date(data.date + "T12:00:00Z")
        : new Date(data.date);
    const updated = await prisma.initialExpense.update({
      where: { id },
      data: updateData,
    });
    return NextResponse.json(updated);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const item = await prisma.initialExpense.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!item || item.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  await prisma.initialExpense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
