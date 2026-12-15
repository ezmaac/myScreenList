import { requireOwner } from "@/lib/auth";
import { db, getSetting } from "@/lib/db";
import { emailSchedule } from "@/lib/jobs";
import { headers } from "next/headers";
import { Submit } from "../submit";
import { saveEmailAction, testEmailAction, refreshNowAction, shareAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireOwner();
  const { msg } = await searchParams;
  const oldest = (db().prepare("SELECT MIN(refreshed_at) AS t FROM titles").get() as { t: string | null }).t;
  const btn = "rounded-lg border border-neutral-700 px-4 py-2 text-sm";
  const [day, hour] = emailSchedule();
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const hourLabel = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
  const sel = "rounded-lg bg-neutral-800 px-3 py-2";
  const h = await headers(), token = getSetting("share_token");
  const shareUrl = token && `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/s/${token}`;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      {msg && <p className="rounded-lg bg-neutral-800 px-4 py-3 text-sm">{msg}</p>}

      <section className="space-y-3 rounded-lg bg-neutral-900 p-4">
        <h2 className="font-semibold">Weekly email</h2>
        <p className="text-sm text-neutral-400">Every {DAYS[day]} from {hourLabel(hour)}: what releases in the next 7 days. Last sent: {getSetting("last_email") || "never"}.</p>
        <form action={saveEmailAction} className="space-y-2">
          <input type="email" name="email" defaultValue={getSetting("email")} placeholder="you@example.com" aria-label="Email address"
            className="w-full rounded-lg bg-neutral-800 px-3 py-2" />
          <div className="flex flex-wrap gap-2">
            <select name="day" defaultValue={day} aria-label="Day" className={sel}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
            <select name="hour" defaultValue={hour} aria-label="Time" className={sel}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
            </select>
            <Submit className="rounded-lg bg-white px-4 py-2 font-semibold text-black">Save</Submit>
          </div>
        </form>
        <form action={testEmailAction}><Submit className={btn}>Send it now</Submit></form>
      </section>

      <section className="space-y-3 rounded-lg bg-neutral-900 p-4">
        <h2 className="font-semibold">Share with friends</h2>
        <p className="text-sm text-neutral-400">Anyone with the link can see My Shows, Upcoming, your lists, and your ratings and reviews. They can't change anything.</p>
        {shareUrl && <input readOnly value={shareUrl} aria-label="Share link" className="w-full rounded-lg bg-neutral-800 px-3 py-2 text-sm" />}
        <form action={shareAction} className="flex flex-wrap gap-2">
          <Submit name="do" value="new" className={btn}>{shareUrl ? "Make a new link (old one stops working)" : "Create share link"}</Submit>
          {shareUrl && <Submit name="do" value="off" className={`${btn} text-red-400`}>Turn off sharing</Submit>}
        </form>
      </section>

      <section className="space-y-3 rounded-lg bg-neutral-900 p-4">
        <h2 className="font-semibold">Daily refresh</h2>
        <p className="text-sm text-neutral-400">Statuses and episodes update automatically every day. Oldest data: {oldest ? `${oldest} UTC` : "—"}.</p>
        <form action={refreshNowAction}><Submit className={btn}>Refresh everything now</Submit></form>
      </section>
    </div>
  );
}
