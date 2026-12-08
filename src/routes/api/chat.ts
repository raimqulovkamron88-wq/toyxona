import { createFileRoute } from "@tanstack/react-router";
import { KNOWLEDGE } from "@/lib/chat-knowledge.server";
import { clientIp, tooMany } from "@/lib/telegram.server";

type Msg = { role: "user" | "assistant"; content: string };

// Bepul AI: Google Gemini (OpenAI-mos endpoint). Kalit faqat serverda, AI_API_KEY nomi bilan saqlanadi.
// Boshqa provayderga o'tish uchun AI_BASE_URL va AI_MODEL ni o'zgartirish kifoya (Groq, OpenRouter ham ishlaydi).
const BASE_URL = process.env["AI_BASE_URL"] || "https://generativelanguage.googleapis.com/v1beta/openai";
const MODEL = process.env["AI_MODEL"] || "gemini-2.5-flash-lite";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (tooMany("chat:" + clientIp(request), 12, 60000)) return Response.json({ ok: false, error: "slow down" }, { status: 429 });
        const apiKey = process.env["AI_API_KEY"];
        if (!apiKey) return Response.json({ ok: false, error: "AI_API_KEY not configured" }, { status: 500 });

        const body = (await request.json().catch(() => ({}))) as { messages?: unknown };
        const raw = Array.isArray(body.messages) ? body.messages : [];
        let msgs: Msg[] = raw
          .filter((m): m is Msg => !!m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim() !== "")
          .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }))
          .slice(-10);
        while (msgs.length && msgs[0]?.role !== "user") msgs.shift();
        msgs = msgs.filter((m, i) => i === 0 || m.role !== msgs[i - 1]?.role);
        if (!msgs.length || msgs[msgs.length - 1]?.role !== "user") return Response.json({ ok: false }, { status: 400 });

        try {
          const res = await fetch(BASE_URL.replace(/\/$/, "") + "/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
            body: JSON.stringify({
              model: MODEL,
              max_tokens: 600,
              temperature: 0.4,
              messages: [{ role: "system", content: KNOWLEDGE }, ...msgs],
            }),
            signal: AbortSignal.timeout(25000),
          });
          if (!res.ok) {
            console.error("chat", res.status, (await res.text().catch(() => "")).slice(0, 300));
            return Response.json({ ok: false }, { status: 502 });
          }
          const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
          const reply = (j.choices?.[0]?.message?.content ?? "").trim();
          if (!reply) return Response.json({ ok: false }, { status: 502 });
          return Response.json({ ok: true, reply });
        } catch (e) {
          console.error("chat", e);
          return Response.json({ ok: false }, { status: 502 });
        }
      },
    },
  },
});
