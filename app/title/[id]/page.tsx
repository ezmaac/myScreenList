import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/lib/auth";
import { getTitle, getEpisodes, type Details } from "@/lib/titles";
import { STATUS_LABEL, today, type Status } from "@/lib/status";
import { removeAction, toggleInListAction, saveWatchAction, markWatchedAction } from "../../actions";
import { watchesFor, watchKey } from "@/lib/watches";
import type { WatchRow } from "@/lib/db";
import { allLists, listIdsForTitle } from "@/lib/lists";
import { Poster } from "../../tile";
import { Submit } from "../../submit";

export const dynamic = "force-dynamic";

export default async function Title({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ep?: string; s?: string }> }) {
  const { owner, base } = await viewer();
  const t = getTitle(Number((await params).id));
  if (!t) notFound();
  const d = JSON.parse(t.data) as Omit<Details, "episodes">;
  const eps = getEpisodes(t.id);
  const seasons = [...new Set(eps.map((e) => e.season))];
  const now = today();
  const lists = allLists();
  const inLists = listIdsForTitle(t.id);
  const w = watchesFor(t.id);
  const sp = await searchParams;
  const [editSeason, editNumber] = (sp.ep ?? "").split("-").map(Number);
  // Seasons rendered open: upcoming episodes, the one you're up to, or the one you tapped. Closed ones send no episodes.
  const nextUp = eps.find((e) => e.number != null && e.air_date && e.air_date <= now && !w.has(watchKey(e.season, e.number)));
  const isOpen = (s: number) => s === editSeason || s === Number(sp.s) || (w.size > 0 && nextUp?.season === s)
    || eps.some((e) => e.season === s && (!e.air_date || e.air_date >= now));
  const whole = w.get(watchKey(0, 0));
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
      {owner && lists.length > 0 && (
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
      {owner ? (
        <details open={t.kind === "movie" || !!whole} className="rounded-lg bg-neutral-900">
          <summary className="cursor-pointer px-4 py-3 font-semibold">
            {t.kind === "movie" ? (whole ? `✓ Watched ${whole.watched_on}` : "Watched it?") : "Your rating of the show"} <Stars w={whole} />
          </summary>
          <div className="px-4 pb-4"><WatchForm titleId={t.id} season={0} number={0} w={whole} withDate={t.kind === "movie"} /></div>
        </details>
      ) : whole && (
        <div className="rounded-lg bg-neutral-900 px-4 py-3">
          <p className="font-semibold">{t.kind === "movie" ? `✓ Watched ${whole.watched_on}` : "Rating"} <Stars w={whole} /></p>
          {whole.review && <p className="mt-1 text-neutral-300">“{whole.review}”</p>}
        </div>
      )}
      {owner && t.kind === "tv" && nextUp && (
        <details className="text-sm">
          <summary className="cursor-pointer text-green-400">✓✓ Mark all seasons watched</summary>
          <form action={markWatchedAction} className="mt-2">
            <input type="hidden" name="titleId" value={t.id} />
            <Submit name="ep" value="every" className="rounded-lg bg-green-500 px-4 py-2 font-semibold text-black">Yes, mark every aired episode watched</Submit>
          </form>
        </details>
      )}
      {/* Big shows have thousands of episodes, so each season shares ONE form (buttons point at it via form=)
          and only the tapped episode (?ep=season-number) renders its rating editor. */}
      {seasons.map((s) => {
        const list = eps.filter((e) => e.season === s);
        const aired = list.filter((e) => e.number != null && e.air_date && e.air_date <= now);
        const seen = aired.filter((e) => w.has(watchKey(s, e.number!))).length;
        const fid = `season-${s}`;
        const head = <>Season {s} · {list.length} episodes {seen > 0 && <span className="text-sm font-normal text-neutral-400">· {seen}/{aired.length} watched</span>}</>;
        if (!isOpen(s))
          return <Link key={s} scroll={false} replace href={`${base}/title/${t.id}?s=${s}`} className="block rounded-lg bg-neutral-900 px-4 py-3 font-semibold">▸ {head}</Link>;
        return (
          <details key={s} open className="rounded-lg bg-neutral-900">
            <summary className="cursor-pointer px-4 py-3 font-semibold">{head}</summary>
            <form id={fid} action={markWatchedAction} className="px-4">
              <input type="hidden" name="titleId" value={t.id} />
              {owner && seen < aired.length && <button name="ep" value={`${s}:all`} className="text-sm text-green-400">✓ Mark season {s} watched</button>}
            </form>
            <ul className="divide-y divide-neutral-800 px-4 pb-2">
              {list.map((e) => {
                const canWatch = e.number != null && !!e.air_date && e.air_date <= now;
                const ew = canWatch ? w.get(watchKey(s, e.number!)) : undefined;
                const editing = canWatch && editSeason === s && editNumber === e.number;
                const label = <><span className="min-w-0 truncate">{e.number ?? "—"}. {e.name} <Stars w={ew} /></span>
                  <span className={`shrink-0 ${e.air_date && e.air_date <= now ? "text-neutral-500" : "text-green-400"}`}>{e.air_date ?? "TBA"}</span></>;
                const row = "flex min-w-0 flex-1 justify-between gap-3 py-1.5";
                return (
                  <li key={e.id} id={canWatch ? `ep-${s}-${e.number}` : undefined} className="flex flex-wrap items-start gap-x-3 py-1 text-sm">
                    {canWatch && !owner
                      ? <span aria-label={ew ? "Watched" : "Not watched"} className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${ew ? "bg-green-500 text-black" : ""}`}>{ew ? "✓" : ""}</span>
                      : canWatch
                      ? <button form={fid} name="ep" value={`${s}:${e.number}${ew ? ":unmark" : ""}`} aria-label={`${ew ? "Unmark" : "Mark"} episode ${e.number} watched`}
                          className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border ${ew ? "border-green-500 bg-green-500 text-black" : "border-neutral-600"}`}>{ew ? "✓" : ""}</button>
                      : <span className="w-7 shrink-0" />}
                    {canWatch && owner
                      ? <Link scroll={false} replace href={`/title/${t.id}?s=${s}${editing ? "" : `&ep=${s}-${e.number}`}`} className={row}>{label}</Link>
                      : <div className={row}>{label}</div>}
                    {!owner && ew?.review && <p className="w-full pb-1 pl-10 text-neutral-400">“{ew.review}”</p>}
                    {owner && editing && <div className="w-full pl-10"><WatchForm titleId={t.id} season={s} number={e.number!} w={ew} withDate /></div>}
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
      {owner && (
        <form action={removeAction}>
          <input type="hidden" name="id" value={t.id} />
          <button className="rounded-lg border border-red-900 px-4 py-2 text-sm text-red-400">Remove from My Shows</button>
        </form>
      )}
    </div>
  );
}

const Stars = ({ w }: { w?: WatchRow }) =>
  w?.rating ? <span className="text-yellow-400">{"★".repeat(w.rating)}</span> : w?.review ? <span>📝</span> : null;

// Save a watch with date, 1–5 rating and short review. "Clear" removes all three.
function WatchForm({ titleId, season, number, w, withDate }: { titleId: number; season: number; number: number; w?: WatchRow; withDate: boolean }) {
  return (
    <form action={saveWatchAction} className="space-y-2 py-2">
      <input type="hidden" name="titleId" value={titleId} />
      <input type="hidden" name="season" value={season} />
      <input type="hidden" name="number" value={number} />
      {withDate && (
        <label className="flex items-center gap-2 text-sm text-neutral-400">Watched on
          <input type="date" name="watchedOn" defaultValue={w?.watched_on ?? today()} className="rounded bg-neutral-800 px-2 py-1 text-white" />
        </label>
      )}
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Rating">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer rounded-full border border-neutral-700 px-3 py-1 text-sm has-checked:border-yellow-400 has-checked:bg-yellow-400 has-checked:text-black">
            <input type="radio" name="rating" value={n} defaultChecked={(w?.rating ?? 0) === n} className="sr-only" />
            {n ? `${n}★` : "–"}
          </label>
        ))}
      </div>
      <textarea name="review" defaultValue={w?.review ?? ""} maxLength={1000} rows={2} placeholder="Short review (optional)"
        className="w-full rounded bg-neutral-800 p-2 text-sm" />
      <div className="flex gap-3">
        <button className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black">{!w && withDate ? "✓ Mark watched" : "Save"}</button>
        {w && <button name="clear" value="1" className="text-sm text-neutral-400">Clear</button>}
      </div>
    </form>
  );
}
