import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

const CardPaymentSchema = z.object({
  label: z.string().min(1),
  last4: z.string().max(4).optional(),
  issuer: z.string().optional(),
  expiryDate: z.string(), // ISO
  pendingAmount: z.number().nonnegative(),
  paymentDueDate: z.string().optional(), // ISO
  billingDayOfMonth: z.number().int().min(1).max(31).optional(),
  notes: z.string().optional(),
});

export async function GET() {
  const session = await requireAuth();
  const cards = await prisma.personalCard.findMany({
    where: { userId: session.user.id },
    orderBy: [{ paymentDueDate: "asc" }, { expiryDate: "asc" }],
  });
  return NextResponse.json(cards);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CardPaymentSchema.parse(body);
    const card = await prisma.personalCard.create({
      data: {
        userId: session.user.id,
        label: data.label,
        last4: data.last4 ?? null,
        issuer: data.issuer ?? null,
        expiryDate: new Date(data.expiryDate),
        pendingAmount: data.pendingAmount,
        paymentDueDate: data.paymentDueDate ? new Date(data.paymentDueDate) : null,
        billingDayOfMonth: data.billingDayOfMonth ?? null,
        notes: data.notes ?? null,
      },
    });
    return NextResponse.json(card);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    }
    throw e;
  }
}

