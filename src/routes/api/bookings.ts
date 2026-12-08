import { createFileRoute } from "@tanstack/react-router";
import { HALLS, clean, overlaps, validDate, validHours } from "@/lib/booking-rules";
import { clientIp, notifyTelegram, tooMany } from "@/lib/telegram.server";

// Bronlar: Supabase sozlangan bo'lsa saqlanadi. Telegramga xabar baza bo'lmasa ham ketadi.
async function db() {
  if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const isAdmin = (req: Request) => {
  const key = process.env["ADMIN_KEY"];
  return !!key && req.headers.get("x-admin-key") === key;
};

const fail = (status: number) => Response.json({ ok: false }, { status });

export const Route = createFileRoute("/api/bookings")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const all = new URL(request.url).searchParams.has("all");
        if (all && !isAdmin(request)) return fail(401);
        const sb = await db();
        if (!sb) return all ? fail(503) : Response.json({ ok: true, store: false, booked: [] });
        let q = sb.from("bookings").select("*").order("date").order("start_hour");
        if (!all) q = q.gte("date", new Date(Date.now() - 36 * 3600 * 1000).toISOString().slice(0, 10));
        const { data, error } = await q;
        if (error) {
          console.error("Bronlarni o'qish xatosi:", error.message);
          return fail(500);
        }
        const slots = data.map((r) => ({ hall: r.hall, date: r.date, start: r.start_hour, hours: r.hours }));
        if (!all) return Response.json({ ok: true, store: true, booked: slots });
        return Response.json({
          ok: true,
          bookings: data.map((r, i) => ({ ...slots[i], name: r.name, phone: r.phone, guests: r.guests, total: r.total, text: r.text, createdAt: r.created_at })),
        });
      },

      POST: async ({ request }) => {
        const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const hall = clean(b["hall"], 4);
        const date = clean(b["date"], 10);
        const name = clean(b["name"], 80);
        const phone = clean(b["phone"], 30);
        const text = clean(b["text"], 1500);
        const start = Number(b["start"]);
        const hours = Number(b["hours"]);
        if (!(HALLS as readonly string[]).includes(hall) || !validDate(date) || !validHours(start, hours) || name.length < 2 || phone.replace(/\D/g, "").length < 9 || text.length < 10)
          return fail(400);
        if (tooMany("booking:" + clientIp(request), 8, 3600 * 1000)) return fail(429);

        let stored = false;
        const sb = await db();
        if (sb) {
          const { data, error } = await sb.from("bookings").select("start_hour, hours").eq("hall", hall).eq("date", date);
          if (!error && overlaps(data, start, hours)) return fail(409);
          const res = await sb.from("bookings").insert({
            key: `${hall}_${date}_${start}`,
            hall, date, start_hour: start, hours, name, phone, text,
            guests: Math.max(0, Math.round(Number(b["guests"]) || 0)),
            total: Math.max(0, Math.round(Number(b["total"]) || 0)),
          });
          if (res.error?.code === "23505") return fail(409);
          if (res.error) console.error("Bronni saqlash xatosi:", res.error.message);
          else stored = true;
        }

        const sent = await notifyTelegram(text);
        const ok = stored || sent;
        return Response.json({ ok, stored, sent }, { status: ok ? 200 : 502 });
      },

      DELETE: async ({ request }) => {
        if (!isAdmin(request)) return fail(401);
        const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const sb = await db();
        if (!sb) return fail(503);
        const q = sb.from("bookings").delete().eq("hall", clean(b["hall"], 4)).eq("date", clean(b["date"], 10));
        const { error } = await (b["start"] == null ? q.is("start_hour", null) : q.eq("start_hour", Number(b["start"])));
        return error ? fail(500) : Response.json({ ok: true });
      },
    },
  },
});