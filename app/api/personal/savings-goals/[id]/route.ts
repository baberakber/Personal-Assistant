import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const UpdateSchema = z.object({
  title: z.string().min(1).optional(),
  targetAmount: z.number().positive().optional(),
  currentAmount: z.number().min(0).optional(),
  deadline: z.string().nullable().optional(),
  description: z.string().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const goal = await prisma.savingsGoal.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!goal) return NextResponse.json(null, { status: 404 });
  const body = await req.json();
  const data = UpdateSchema.parse(body);
  const updated = await prisma.savingsGoal.update({
    where: { id },
    data: {
      ...data,
      deadline: data.deadline !== undefined
        ? data.deadline ? new Date(data.deadline) : null
        : undefined,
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
  const goal = await prisma.savingsGoal.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!goal) return NextResponse.json(null, { status: 404 });
  await prisma.savingsGoal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
