import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { z } from "zod";

const CreateBusinessSchema = z.object({
  name: z.string().min(1),
  currency: z.string().optional(),
  businessType: z.string().optional(),
  startDate: z.string().optional(),
  ownerPartners: z.string().optional(),
  initialCapital: z.number().optional(),
  businessCategory: z.string().optional(),
});

export async function GET() {
  const session = await requireAuth();
  const businesses = await prisma.business.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(businesses);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreateBusinessSchema.parse(body);
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json(
        {
          error: {
            message:
              "User not found in database. Please sign out and sign in again (or ensure your DATABASE_URL points to the correct DB).",
          },
        },
        { status: 401 }
      );
    }
    const startDate = data.startDate ? new Date(data.startDate) : undefined;
    const business = await prisma.business.create({
      data: {
        userId: session.user.id,
        name: data.name,
        currency: data.currency ?? "USD",
        businessType: data.businessType ?? null,
        startDate: startDate ?? null,
        ownerPartners: data.ownerPartners ?? null,
        initialCapital: data.initialCapital ?? null,
        businessCategory: data.businessCategory ?? null,
      },
    });
    return NextResponse.json(business);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    }
    console.error("[api/businesses POST] failed:", e);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
      return NextResponse.json(
        {
          error: {
            message:
              "User not found in database. Please sign out and sign in again (or ensure your DATABASE_URL points to the correct DB).",
          },
        },
        { status: 401 }
      );
    }
    const message = e instanceof Error ? e.message : "Internal server error";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}
