import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

const UpdateSchema = z.object({
  lender: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  totalAmount: z.number().positive().optional(),
  outstandingAmount: z.number().nonnegative().optional(),
  interestRate: z.number().nonnegative().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  monthlyPayment: z.number().nonnegative().nullable().optional(),
  nextDueDate: z.string().nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;

  const existing = await prisma.personalLoan.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });

  const body = await req.json();
  const data = UpdateSchema.parse(body);

  const updated = await prisma.personalLoan.update({
    where: { id },
    data: {
      lender: data.lender ?? existing.lender,
      description:
        data.description !== undefined ? data.description : existing.description,
      totalAmount: data.totalAmount ?? existing.totalAmount,
      outstandingAmount: data.outstandingAmount ?? existing.outstandingAmount,
      interestRate:
        data.interestRate !== undefined ? data.interestRate : existing.interestRate,
      startDate:
        data.startDate !== undefined
          ? data.startDate
            ? new Date(data.startDate)
            : null
          : existing.startDate,
      endDate:
        data.endDate !== undefined
          ? data.endDate
            ? new Date(data.endDate)
            : null
          : existing.endDate,
      monthlyPayment:
        data.monthlyPayment !== undefined
          ? data.monthlyPayment
          : existing.monthlyPayment,
      nextDueDate:
        data.nextDueDate !== undefined
          ? data.nextDueDate
            ? new Date(data.nextDueDate)
            : null
          : existing.nextDueDate,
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

  const existing = await prisma.personalLoan.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json(null, { status: 404 });

  await prisma.personalLoan.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

