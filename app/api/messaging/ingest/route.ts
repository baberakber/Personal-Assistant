import { NextResponse } from "next/server";
import { runIngest } from "@/lib/ingest";

/**
 * Messaging ingest API.
 * POST body: { message: string, userId: string, businessId?: string }
 * Used by Telegram/WhatsApp webhook handlers that verify the sender and resolve userId.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, userId, businessId } = body as {
      message?: string;
      userId?: string;
      businessId?: string;
    };
    if (!message || typeof message !== "string" || !userId) {
      return NextResponse.json(
        { error: "message and userId are required" },
        { status: 400 }
      );
    }

    const result = await runIngest({ message, userId, businessId });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error, hint: "Use: expense 50 coffee | investment 100 equipment | income 200 sales | fixed 500 rent monthly" },
        { status: result.status }
      );
    }
    return NextResponse.json(result);
  } catch (e) {
    console.error("Ingest error:", e);
    return NextResponse.json(
      { error: "Ingest failed" },
      { status: 500 }
    );
  }
}
