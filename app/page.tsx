import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { allTitles } from "@/lib/titles";
import { progressMap } from "@/lib/watches";
import { STATUS_ORDER, STATUS_LABEL } from "@/lib/status";
import { Grid, Tile } from "./tile";

export const dynamic = "force-dynamic";

export default async function Home() {
  await requireOwner();
  const titles = allTitles();
  const progress = progressMap();
  if (!titles.length)
    return (
      <div className="mt-24 text-center">
        <p className="text-neutral-400">Nothing here yet.</p>
        <Link href="/search" className="mt-4 inline-block rounded-lg bg-white px-4 py-3 font-semibold text-black">Search shows & movies</Link>
      </div>
    );
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">My Shows</h1>
      {STATUS_ORDER.map((s) => {
        const group = titles.filter((t) => t.status === s);
        return group.length ? (
          <section key={s}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-400">{STATUS_LABEL[s]} · {group.length}</h2>
            <Grid>{group.map((t) => <Tile key={t.id} href={`/title/${t.id}`} poster={t.poster_url} name={t.name} sub={[progress.get(t.id), t.next_air_date && `Next: ${t.next_air_date}`].filter(Boolean).join(" · ") || undefined} />)}</Grid>
          </section>
        ) : null;
      })}
    </div>
  );
}
