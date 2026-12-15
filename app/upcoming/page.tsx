import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { upcoming } from "@/lib/jobs";

export const dynamic = "force-dynamic";

export default async function UpcomingPage() {
  await requireOwner();
  const items = upcoming(30);
  const dates = [...new Set(items.map((i) => i.date))];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Upcoming · 30 days</h1>
      {!items.length && <p className="text-neutral-400">Nothing from My Shows releases in the next 30 days.</p>}
      {dates.map((d) => (
        <section key={d}>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-400">
            {new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
          </h2>
          <ul className="divide-y divide-neutral-800 rounded-lg bg-neutral-900">
            {items.filter((i) => i.date === d).map((i) => (
              <li key={i.titleId + i.what}>
                <Link href={`/title/${i.titleId}`} className="block px-4 py-3">
                  <p className="font-medium">{i.name}</p>
                  <p className="truncate text-sm text-neutral-400">{i.what}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
