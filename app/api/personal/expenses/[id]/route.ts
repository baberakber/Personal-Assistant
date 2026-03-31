import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAuth();
  const { id } = await params;
  const item = await prisma.personalExpense.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!item) return NextResponse.json(null, { status: 404 });
  await prisma.personalExpense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
