import { createFileRoute } from "@tanstack/react-router";
import { clientIp, notifyTelegram, tooMany } from "@/lib/telegram.server";

// Fallback request: sends the booking text to the owner's Telegram.
export const Route = createFileRoute("/api/bron")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!process.env["BOT_TOKEN"] || !process.env["CHAT_ID"]) return Response.json({ ok: false, error: "not configured" }, { status: 500 });
        const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const text = String(b["text"] ?? "").slice(0, 1500);
        if (text.length < 10) return Response.json({ ok: false }, { status: 400 });
        if (tooMany("bron:" + clientIp(request), 8, 3600 * 1000)) return Response.json({ ok: false }, { status: 429 });
        const ok = await notifyTelegram(text);
        return Response.json({ ok }, { status: ok ? 200 : 502 });
      },
    },
  },
});
