import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";

const CardSchema = z.object({
  label: z.string().min(1),
  last4: z.string().min(0).max(4).optional(),
  issuer: z.string().optional(),
  expiryDate: z.string(), // ISO date
  notes: z.string().optional(),
});

export async function GET() {
  const session = await requireAuth();
  const cards = await prisma.personalCard.findMany({
    where: { userId: session.user.id },
    orderBy: { expiryDate: "asc" },
  });
  return NextResponse.json(cards);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CardSchema.parse(body);
    const card = await prisma.personalCard.create({
      data: {
        userId: session.user.id,
        label: data.label,
        last4: data.last4 ?? null,
        issuer: data.issuer ?? null,
        expiryDate: new Date(data.expiryDate),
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

