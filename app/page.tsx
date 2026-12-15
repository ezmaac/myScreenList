import Link from "next/link";
import { viewer } from "@/lib/auth";
import { allTitles } from "@/lib/titles";
import { progressMap } from "@/lib/watches";
import { STATUS_ORDER, STATUS_LABEL } from "@/lib/status";
import { Grid, Tile, SortToggle } from "./tile";
import { Collapse } from "./collapse";
import { getSetting } from "@/lib/db";
import { sortShowsAction } from "./actions";

export const dynamic = "force-dynamic";

const FILTERS = [["", "All"], ["unwatched", "Unwatched"], ["caught", "Caught up"]];

export default async function Home({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { owner, base } = await viewer();
  const show = (await searchParams).show ?? "";
  const by = getSetting("shows_sort") === "title" ? "title" : "date";
  const all = allTitles(by);
  const progress = progressMap();
  // Unwatched = has an aired episode / released movie you haven't watched. Caught up = everything else.
  const titles = show ? all.filter((t) => !!progress.get(t.id)?.unwatched === (show === "unwatched")) : all;
  if (!all.length)
    return (
      <div className="mt-24 text-center">
        <p className="text-neutral-400">Nothing here yet.</p>
        <Link href="/search" className="mt-4 inline-block rounded-lg bg-white px-4 py-3 font-semibold text-black">Search shows & movies</Link>
      </div>
    );
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">My Shows</h1>
        {owner && <SortToggle action={sortShowsAction} by={by} />}
      </div>
      <div className="flex gap-1 text-xs">
        {FILTERS.map(([v, l]) => (
          <Link key={v} href={`${base}/${v ? `?show=${v}` : ""}`} replace
            className={`rounded-full px-3 py-1 ${show === v ? "bg-white text-black" : "border border-neutral-700 text-neutral-300"}`}>{l}</Link>
        ))}
      </div>
      {!titles.length && <p className="text-neutral-400">No shows match this filter.</p>}
      {STATUS_ORDER.map((s) => {
        const group = titles.filter((t) => t.status === s);
        return group.length ? (
          <Collapse key={s} id={`shows-${s}`} summary={`${STATUS_LABEL[s]} · ${group.length}`}>
            <Grid>{group.map((t) => <Tile key={t.id} href={`${base}/title/${t.id}`} poster={t.poster_url} name={t.name} sub={[progress.get(t.id)?.label, t.next_air_date && `Next: ${t.next_air_date}`].filter(Boolean).join(" · ") || undefined} />)}</Grid>
          </Collapse>
        ) : null;
      })}
    </div>
  );
}
