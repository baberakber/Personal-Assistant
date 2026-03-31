import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Schema = z.object({
  title: z.string().min(1),
  content: z.string().default(""),
  category: z.enum(["Work", "Ideas", "Study"]).optional(),
  tags: z.string().optional(),
  pinned: z.boolean().optional(),
});

export async function GET(req: Request) {
  const session = await requireAuth();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const notes = await prisma.note.findMany({
    where: {
      userId: session.user.id,
      ...(category ? { category } : {}),
    },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });
  return NextResponse.json(notes);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = Schema.parse(body);
    const note = await prisma.note.create({
      data: {
        userId: session.user.id,
        title: data.title,
        content: data.content ?? "",
        category: data.category ?? null,
        tags: data.tags ?? null,
        pinned: data.pinned ?? false,
      },
    });
    return NextResponse.json(note);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
