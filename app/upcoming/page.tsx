import Link from "next/link";
import { viewer } from "@/lib/auth";
import { upcoming } from "@/lib/jobs";
import { NetworkLogo } from "../tile";

export const dynamic = "force-dynamic";

export default async function UpcomingPage() {
  const { base } = await viewer();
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
                <Link href={`${base}/title/${i.titleId}`} className="flex items-center gap-3 px-3 py-2">
                  {i.poster
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={i.poster} alt="" loading="lazy" className="h-16 w-11 shrink-0 rounded bg-neutral-800 object-cover" />
                    : <div className="h-16 w-11 shrink-0 rounded bg-neutral-800" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{i.name}</p>
                    <p className="truncate text-sm text-neutral-400">{i.what}</p>
                  </div>
                  <NetworkLogo logo={i.logo} name={i.network} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
