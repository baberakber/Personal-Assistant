import { NextResponse } from "next/server";
import { runIngest } from "@/lib/ingest";

/**
 * Telegram webhook: POST body is the Update object from Telegram.
 * Set TELEGRAM_BOT_TOKEN and TELEGRAM_USER_ID (your app user id) in .env.
 * Optional: TELEGRAM_ALLOWED_CHAT_IDS=123,456 to restrict which chat ids can add data.
 * Register webhook: https://api.telegram.org/bot<TOKEN>/setWebhook?url=<your-base>/api/messaging/telegram-webhook
 */
export async function POST(req: Request) {
  const allowedUserId = process.env.TELEGRAM_USER_ID;
  const allowedChatIds = process.env.TELEGRAM_ALLOWED_CHAT_IDS?.split(",").map((s) => s.trim());

  if (!allowedUserId) {
    return NextResponse.json(
      { error: "Telegram webhook not configured (TELEGRAM_USER_ID)" },
      { status: 503 }
    );
  }

  try {
    const update = (await req.json()) as {
      message?: {
        chat?: { id?: number };
        text?: string;
        from?: { id?: number };
      };
    };
    const chatId = update.message?.chat?.id;
    const text = update.message?.text?.trim();

    if (allowedChatIds?.length && chatId != null) {
      if (!allowedChatIds.includes(String(chatId))) {
        return NextResponse.json({ ok: true });
      }
    }

    if (!text) {
      return NextResponse.json({ ok: true });
    }

    const result = await runIngest({
      message: text,
      userId: allowedUserId,
    });

    if ("error" in result) {
      return NextResponse.json({ ok: true, error: result.error });
    }
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    console.error("Telegram webhook error:", e);
    return NextResponse.json({ ok: true });
  }
}
