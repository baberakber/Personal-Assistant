import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

const LoanSchema = z.object({
  lender: z.string().min(1),
  description: z.string().optional(),
  totalAmount: z.number().positive(),
  outstandingAmount: z.number().nonnegative(),
  interestRate: z.number().nonnegative().optional(),
  startDate: z.string().optional(), // ISO
  endDate: z.string().optional(), // ISO
  monthlyPayment: z.number().nonnegative().optional(),
  nextDueDate: z.string().optional(), // ISO
});

export async function GET() {
  const session = await requireAuth();
  const loans = await prisma.personalLoan.findMany({
    where: { userId: session.user.id },
    orderBy: [{ nextDueDate: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(loans);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = LoanSchema.parse(body);
    const loan = await prisma.personalLoan.create({
      data: {
        userId: session.user.id,
        lender: data.lender,
        description: data.description ?? null,
        totalAmount: data.totalAmount,
        outstandingAmount: data.outstandingAmount,
        interestRate: data.interestRate ?? null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        monthlyPayment: data.monthlyPayment ?? null,
        nextDueDate: data.nextDueDate ? new Date(data.nextDueDate) : null,
      },
    });
    return NextResponse.json(loan);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    }
    throw e;
  }
}

