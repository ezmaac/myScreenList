import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { getTitle, getEpisodes, type Details } from "@/lib/titles";
import { STATUS_LABEL, today, type Status } from "@/lib/status";
import { removeAction, toggleInListAction } from "../../actions";
import { allLists, listIdsForTitle } from "@/lib/lists";
import { Poster } from "../../tile";

export const dynamic = "force-dynamic";

export default async function Title({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const t = getTitle(Number((await params).id));
  if (!t) notFound();
  const d = JSON.parse(t.data) as Omit<Details, "episodes">;
  const eps = getEpisodes(t.id);
  const seasons = [...new Set(eps.map((e) => e.season))];
  const now = today();
  const lists = allLists();
  const inLists = listIdsForTitle(t.id);
  const facts = [d.network, d.premiered && (t.kind === "movie" ? `Release ${d.premiered}` : `Premiered ${d.premiered}`), d.runtime && `${d.runtime} min`, d.genres.join(", ")].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <div className="w-32 shrink-0 sm:w-48"><Poster src={t.poster_url} name={t.name} /></div>
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-bold">{t.name}</h1>
          <span className="inline-block rounded-full bg-neutral-800 px-3 py-1 text-xs font-semibold">{STATUS_LABEL[t.status as Status]}</span>
          {t.next_air_date && <p className="text-sm">Next: <b>{t.next_air_date}</b></p>}
          <p className="text-sm text-neutral-400">{facts.join(" · ")}</p>
          {d.providers.length > 0 && <p className="text-sm">Watch on: {d.providers.join(", ")}</p>}
        </div>
      </div>
      {lists.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {lists.map((l) => {
            const on = inLists.has(l.id);
            return (
              <form key={l.id} action={toggleInListAction}>
                <input type="hidden" name="listId" value={l.id} />
                <input type="hidden" name="titleId" value={t.id} />
                {on && <input type="hidden" name="remove" value="1" />}
                <button className={`rounded-full px-3 py-2 text-sm ${on ? "bg-white text-black" : "border border-neutral-700 text-neutral-300"}`}>
                  {on ? "✓" : "+"} {l.name}
                </button>
              </form>
            );
          })}
        </div>
      )}
      {d.summary && <p className="text-neutral-300">{d.summary}</p>}
      {seasons.map((s) => {
        const list = eps.filter((e) => e.season === s);
        return (
          <details key={s} open={list.some((e) => !e.air_date || e.air_date >= now)} className="rounded-lg bg-neutral-900">
            <summary className="cursor-pointer px-4 py-3 font-semibold">Season {s} · {list.length} episodes</summary>
            <ul className="divide-y divide-neutral-800 px-4 pb-2">
              {list.map((e) => (
                <li key={e.id} className="flex justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{e.number ?? "—"}. {e.name}</span>
                  <span className={`shrink-0 ${e.air_date && e.air_date <= now ? "text-neutral-500" : "text-green-400"}`}>{e.air_date ?? "TBA"}</span>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
      <form action={removeAction}>
        <input type="hidden" name="id" value={t.id} />
        <button className="rounded-lg border border-red-900 px-4 py-2 text-sm text-red-400">Remove from My Shows</button>
      </form>
    </div>
  );
}
