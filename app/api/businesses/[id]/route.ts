import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const UpdateBusinessSchema = z.object({
  name: z.string().min(1).optional(),
  currency: z.string().optional(),
  businessType: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  ownerPartners: z.string().optional().nullable(),
  initialCapital: z.number().optional().nullable(),
  businessCategory: z.string().optional().nullable(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const business = await prisma.business.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!business) return NextResponse.json(null, { status: 404 });
  return NextResponse.json(business);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const business = await prisma.business.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!business) return NextResponse.json(null, { status: 404 });
  try {
    const body = await req.json();
    const data = UpdateBusinessSchema.parse(body);
    const updateData: Record<string, unknown> = { ...data };
    if (data.startDate !== undefined) updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    const updated = await prisma.business.update({
      where: { id },
      data: updateData,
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
  const business = await prisma.business.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!business) return NextResponse.json(null, { status: 404 });
  await prisma.business.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
