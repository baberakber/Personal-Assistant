import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const UpdateAssetSchema = z.object({
  assetName: z.string().min(1).optional(),
  date: z.string().optional(),
  category: z.string().optional().nullable(),
  cost: z.number().nonnegative().optional(),
  depreciation: z.number().nonnegative().optional().nullable(),
  vendor: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const asset = await prisma.asset.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!asset || asset.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  try {
    const body = await req.json();
    const data = UpdateAssetSchema.parse(body);
    const updateData: Record<string, unknown> = { ...data };
    if (data.date) updateData.date = new Date(data.date);
    const updated = await prisma.asset.update({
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
  const asset = await prisma.asset.findFirst({
    where: { id },
    include: { business: true },
  });
  if (!asset || asset.business.userId !== session.user.id)
    return NextResponse.json(null, { status: 404 });
  await prisma.asset.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
