import { db, getSetting, setSetting } from "./db";
import { saveTitle } from "./titles";
import { today, addDays, weeklyEmailDue } from "./status";

// ---- Daily refresh: re-fetch every title not refreshed in the last 20 hours (so a restart just carries on) ----
let running = false;
export async function refreshStale(all = false) {
  if (running) return { ok: 0, failed: 0 };
  running = true;
  let ok = 0, failed = 0;
  try {
    const rows = db().prepare(`SELECT source, source_id, name FROM titles ${all ? "" : "WHERE refreshed_at < datetime('now', '-20 hours')"}`)
      .all() as { source: string; source_id: number; name: string }[];
    for (const r of rows) {
      try { await saveTitle(r.source, r.source_id); ok++; }
      catch (e) { failed++; console.error(`refresh failed: ${r.name}`, e); } // keeps old data; retried next hour
      await new Promise((res) => setTimeout(res, 600)); // stay under TVMaze's rate limit
    }
  } finally { running = false; }
  return { ok, failed };
}

// ---- Upcoming: episodes and movies releasing from today for N days ----
export type Upcoming = { date: string; titleId: number; name: string; what: string; poster: string | null; logo: string | null; network: string | null };
export const upcoming = (days: number) => {
  const [from, to] = [today(), addDays(today(), days - 1)];
  return db().prepare(`
    SELECT e.air_date AS date, t.id AS titleId, t.name, 'S' || e.season || 'E' || COALESCE(e.number, '?') || COALESCE(' · ' || e.name, '') AS what,
        t.poster_url AS poster, t.data ->> '$.logo' AS logo, NULLIF(t.data ->> '$.network', '') AS network
      FROM episodes e JOIN titles t ON t.id = e.title_id WHERE e.air_date BETWEEN ?1 AND ?2
    UNION ALL
    SELECT next_air_date, id, name, 'Movie release', poster_url, data ->> '$.logo', COALESCE(data ->> '$.providers[0]', 'In theaters')
      FROM titles WHERE kind = 'movie' AND next_air_date BETWEEN ?1 AND ?2
    ORDER BY date, name`).all(from, to) as Upcoming[];
};

// ---- Weekly email via Resend ----
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&${{ "&": "amp", "<": "lt", ">": "gt", '"': "quot" }[c]};`);
export function emailHtml(items: Upcoming[]) {
  if (!items.length) return "<p>Nothing from My Shows releases in the next 7 days.</p>";
  const byDate = new Map<string, Upcoming[]>();
  for (const i of items) byDate.set(i.date, [...(byDate.get(i.date) ?? []), i]);
  return [...byDate].map(([d, list]) =>
    `<h3 style="margin:16px 0 4px">${new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</h3>` +
    list.map((i) => `<div><b>${esc(i.name)}</b> — ${esc(i.what)}</div>`).join("")).join("");
}

export async function sendWeeklyEmail(): Promise<string | null> {
  const to = getSetting("email"), key = process.env.RESEND_API_KEY;
  if (!to) return "No email address saved yet.";
  if (!key) return "RESEND_API_KEY is not set on the server.";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "My Screen List <onboarding@resend.dev>", to,
      subject: "This week on My Screen List", html: emailHtml(upcoming(7)),
    }),
  });
  if (!res.ok) return `Resend said: ${res.status} ${(await res.text()).slice(0, 200)}`;
  setSetting("last_email", today());
  return null;
}

// Day (0 = Sunday … 6) and hour (0–23, server TZ) for the weekly email; default Monday 8am.
export const emailSchedule = (): [number, number] => [Number(getSetting("email_day") || 1), Number(getSetting("email_hour") || 8)];

// ---- Scheduler: started once per server from instrumentation.ts; checks every hour ----
async function tick() {
  await refreshStale().catch((e) => console.error("refresh", e));
  if (weeklyEmailDue(new Date(), getSetting("last_email"), ...emailSchedule())) {
    const err = await sendWeeklyEmail().catch((e) => String(e));
    if (err) console.error("weekly email:", err);
  }
}
export function startScheduler() {
  const g = globalThis as unknown as { __sched?: boolean };
  if (g.__sched) return;
  g.__sched = true;
  setTimeout(tick, 60_000);
  setInterval(tick, 60 * 60_000);
}
