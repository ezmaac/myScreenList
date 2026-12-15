import { requireOwner } from "@/lib/auth";
import { db, getSetting } from "@/lib/db";
import { saveEmailAction, testEmailAction, refreshNowAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireOwner();
  const { msg } = await searchParams;
  const oldest = (db().prepare("SELECT MIN(refreshed_at) AS t FROM titles").get() as { t: string | null }).t;
  const btn = "rounded-lg border border-neutral-700 px-4 py-2 text-sm";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      {msg && <p className="rounded-lg bg-neutral-800 px-4 py-3 text-sm">{msg}</p>}

      <section className="space-y-3 rounded-lg bg-neutral-900 p-4">
        <h2 className="font-semibold">Weekly email</h2>
        <p className="text-sm text-neutral-400">Every Monday morning: what releases in the next 7 days. Last sent: {getSetting("last_email") || "never"}.</p>
        <form action={saveEmailAction} className="flex gap-2">
          <input type="email" name="email" defaultValue={getSetting("email")} placeholder="you@example.com" aria-label="Email address"
            className="min-w-0 flex-1 rounded-lg bg-neutral-800 px-3 py-2" />
          <button className="rounded-lg bg-white px-4 py-2 font-semibold text-black">Save</button>
        </form>
        <form action={testEmailAction}><button className={btn}>Send it now</button></form>
      </section>

      <section className="space-y-3 rounded-lg bg-neutral-900 p-4">
        <h2 className="font-semibold">Daily refresh</h2>
        <p className="text-sm text-neutral-400">Statuses and episodes update automatically every day. Oldest data: {oldest ? `${oldest} UTC` : "—"}.</p>
        <form action={refreshNowAction}><button className={btn}>Refresh everything now</button></form>
      </section>
    </div>
  );
}
