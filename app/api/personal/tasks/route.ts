import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/session";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Schema = z.object({
  title: z.string().min(1),
  dueDate: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  category: z.enum(["Work", "Personal", "Study"]).optional(),
  notes: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await requireAuth();
  const { searchParams } = new URL(req.url);
  const done = searchParams.get("done");
  const tasks = await prisma.task.findMany({
    where: {
      userId: session.user.id,
      ...(done !== null ? { done: done === "true" } : {}),
    },
    orderBy: [{ done: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(tasks);
}

export async function POST(req: Request) {
  const session = await requireAuth();
  try {
    const body = await req.json();
    const data = Schema.parse(body);
    const task = await prisma.task.create({
      data: {
        userId: session.user.id,
        title: data.title,
        priority: data.priority,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        category: data.category ?? null,
        notes: data.notes ?? null,
      },
    });
    return NextResponse.json(task);
  } catch (e) {
    if (e instanceof z.ZodError)
      return NextResponse.json({ error: e.flatten() }, { status: 400 });
    throw e;
  }
}
