export async function notifyTelegram(text: string) {
  const token = (process.env["BOT_TOKEN"] ?? "").trim();
  const chat = (process.env["CHAT_ID"] ?? "").trim();
  if (!token || !chat) {
    console.error("Telegram: BOT_TOKEN yoki CHAT_ID .env da topilmadi", { token: !!token, chat: !!chat });
    return false;
  }
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: "🔔 " + text }),
    });
    if (!r.ok) {
      const j = (await r.json().catch(() => null)) as { description?: string } | null;
      console.error("Telegram xato:", r.status, j?.description ?? "");
    }
    return r.ok;
  } catch (e) {
    console.error("Telegram ulanish xatosi:", e instanceof Error ? e.message : e);
    return false;
  }
}

// Best-effort per-IP limiter (per worker instance).
const buckets = new Map<string, number[]>();
export function tooMany(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) buckets.clear();
  return arr.length > limit;
}

export const clientIp = (req: Request) =>
  (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "").split(",")[0]?.trim() || "x";