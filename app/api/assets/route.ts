import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const CreateAssetSchema = z.object({
  businessId: z.string(),
  assetName: z.string().min(1),
  date: z.string(),
  category: z.string().optional(),
  cost: z.number().nonnegative(),
  depreciation: z.number().nonnegative().optional(),
  vendor: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await requireAuth();
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get("businessId");
  if (!businessId) return NextResponse.json({ error: "businessId required" }, { status: 400 });
  const business = await prisma.business.findFirst({
    where: { id: businessId, userId: session.user.id },
  });
  if (!business) return NextResponse.json(null, { status: 404 });
  const assets = await prisma.asset.findMany({
    where: { businessId },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(assets);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = CreateAssetSchema.parse(body);
    const business = await prisma.business.findFirst({
      where: { id: data.businessId, userId: session.user.id },
    });
    if (!business) return NextResponse.json(null, { status: 404 });
    const date = new Date(data.date);
    const asset = await prisma.asset.create({
      data: {
        businessId: data.businessId,
        assetName: data.assetName,
        date,
        category: data.category ?? null,
        cost: data.cost,
        depreciation: data.depreciation ?? null,
        vendor: data.vendor ?? null,
        notes: data.notes ?? null,
      },
    });
    return NextResponse.json(asset);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
