import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const UpdateFixedCostSchema = z.object({
  description: z.string().min(1).optional(),
  amount: z.number().positive().optional(),
  frequency: z.enum(["weekly", "monthly", "yearly"]).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const fixedCost = await prisma.fixedCost.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!fixedCost || fixedCost.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  try {
    const body = await req.json();
    const data = UpdateFixedCostSchema.parse(body);
    const updated = await prisma.fixedCost.update({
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
  const fixedCost = await prisma.fixedCost.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!fixedCost || fixedCost.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  await prisma.fixedCost.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
