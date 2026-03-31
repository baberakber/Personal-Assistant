import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const UpdateBudgetSchema = z.object({
  category: z.string().optional().nullable(),
  amount: z.number().nonnegative().optional(),
  period: z.enum(["monthly", "yearly"]).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const budget = await prisma.budget.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!budget || budget.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  try {
    const body = await req.json();
    const data = UpdateBudgetSchema.parse(body);
    const updated = await prisma.budget.update({
      where: { id },
      data,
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
  const budget = await prisma.budget.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!budget || budget.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  await prisma.budget.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
