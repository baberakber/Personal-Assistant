import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const CURRENCY_CODES = ["USD", "SAR", "PKR", "EUR", "GBP"] as const;

export async function GET() {
  const session = await requireAuth();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { currency: true },
  });
  return NextResponse.json({ currency: user?.currency ?? "USD" });
}

const UpdateSchema = z.object({
  currency: z.enum(CURRENCY_CODES),
});

export async function PATCH(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const { currency } = UpdateSchema.parse(body);
    await prisma.user.update({
      where: { id: session.user.id },
      data: { currency },
    });
    return NextResponse.json({ currency });
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
