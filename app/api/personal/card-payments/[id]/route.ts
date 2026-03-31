import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

const UpdateSchema = z.object({
  label: z.string().min(1).optional(),
  last4: z.string().max(4).nullable().optional(),
  issuer: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
  pendingAmount: z.number().nonnegative().optional(),
  paymentDueDate: z.string().nullable().optional(),
  billingDayOfMonth: z.number().int().min(1).max(31).nullable().optional(),
  notes: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;

  const existing = await prisma.personalCard.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });

  const body = await req.json();
  const data = UpdateSchema.parse(body);

  const updated = await prisma.personalCard.update({
    where: { id },
    data: {
      label: data.label ?? existing.label,
      last4: data.last4 !== undefined ? data.last4 : existing.last4,
      issuer: data.issuer !== undefined ? data.issuer : existing.issuer,
      expiryDate:
        data.expiryDate !== undefined
          ? data.expiryDate
            ? new Date(data.expiryDate)
            : existing.expiryDate
          : existing.expiryDate,
      pendingAmount:
        data.pendingAmount !== undefined
          ? data.pendingAmount
          : existing.pendingAmount,
      paymentDueDate:
        data.paymentDueDate !== undefined
          ? data.paymentDueDate
            ? new Date(data.paymentDueDate)
            : null
          : existing.paymentDueDate,
      billingDayOfMonth:
        data.billingDayOfMonth !== undefined
          ? data.billingDayOfMonth
          : existing.billingDayOfMonth,
      notes: data.notes !== undefined ? data.notes : existing.notes,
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

  const existing = await prisma.personalCard.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });

  await prisma.personalCard.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

