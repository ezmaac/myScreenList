import Link from "next/link";
import { notFound } from "next/navigation";
import { viewer } from "@/lib/auth";
import { getList, listTitles, titlesNotInList, getPrefs } from "@/lib/lists";
import { progressMap } from "@/lib/watches";
import { STATUS_LABEL, type Status } from "@/lib/status";
import { renameListAction, deleteListAction, toggleInListAction, sortListAction, suggestOrderAction } from "../../actions";
import { Grid, Poster, SortToggle } from "../../tile";
import { SortableList } from "./sortable";
import { Submit } from "../../submit";

export const dynamic = "force-dynamic";

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const { owner, base } = await viewer();
  const list = getList(Number((await params).id));
  if (!list) notFound();
  const progress = progressMap();
  const items = listTitles(list.id).map((t) => ({
    id: t.id, name: t.name, poster: t.poster_url,
    // Hidden by "Hide caught up": nothing left to watch AND nothing scheduled (a next date keeps it visible).
    caughtUp: !!progress.get(t.id)?.started && !progress.get(t.id)?.unwatched && !t.next_air_date, canMarkAll: t.kind === "tv" && !!progress.get(t.id)?.unwatched,
    sub: [progress.get(t.id)?.label, t.next_air_date ? `Next: ${t.next_air_date}` : STATUS_LABEL[t.status as Status]].filter(Boolean).join(" · "),
  }));

  // Friends on a share link: the same list, numbered, without editing.
  if (!owner)
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold">{list.name}</h1>
        {!items.length && <p className="text-neutral-400">This list is empty.</p>}
        <ol className="space-y-2">
          {items.map((item, i) => (
            <li key={item.id}>
              <Link href={`${base}/title/${item.id}`} className="flex items-center gap-3 rounded-lg bg-neutral-900 p-2">
                <span className="w-5 text-center text-sm text-neutral-500">{i + 1}</span>
                <div className="w-11 shrink-0"><Poster src={item.poster} name="" /></div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.name}</p>
                  <p className="truncate text-xs text-neutral-400">{item.sub}</p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    );

  const others = titlesNotInList(list.id);
  const prefs = getPrefs(list.id);
  const PREFS: [keyof typeof prefs, string][] = [
    ["finishFirst", "Finish shows I've started before new ones"],
    ["fullSeasons", "Prefer fully-released seasons (still-airing ones go later)"],
    ["alternate", "Alternate genres (no two of the same in a row)"],
  ];

  return (
    <div className="space-y-5">
      <form action={renameListAction} className="flex gap-2">
        <input type="hidden" name="listId" value={list.id} />
        <input name="name" defaultValue={list.name} required maxLength={60} aria-label="List name"
          className="min-w-0 flex-1 bg-transparent text-2xl font-bold outline-none focus:border-b focus:border-neutral-600" />
        <button className="text-sm text-neutral-400">Rename</button>
      </form>

      {items.length ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SortToggle action={sortListAction} hidden={{ listId: list.id }} label="Sort once:" extra={[["oldest", "Oldest"]]} />
          </div>
          <p className="text-xs text-neutral-500">Drag ☰ to reorder. Top = watch first. ✓✓ marks every aired episode watched.</p>
          {/* key remounts the list whenever the server's order, membership or progress changes */}
          <SortableList key={items.map((i) => i.id + i.sub).join()} listId={list.id} initial={items} />
          <details className="rounded-lg bg-neutral-900">
            <summary className="cursor-pointer px-4 py-3 font-semibold">✨ Suggest order</summary>
            <form action={suggestOrderAction} className="space-y-2 px-4 pb-4 text-sm">
              <input type="hidden" name="listId" value={list.id} />
              {PREFS.map(([k, l]) => (
                <label key={k} className="flex items-center gap-2"><input type="checkbox" name={k} defaultChecked={prefs[k]} className="h-4 w-4" />{l}</label>
              ))}
              <p className="text-xs text-neutral-500">Shows with nothing out yet go last. You can still drag afterwards.</p>
              <Submit className="rounded-lg bg-white px-4 py-2 font-semibold text-black">Suggest order</Submit>
            </form>
          </details>
        </>
      ) : (
        <p className="text-neutral-400">This list is empty. Tap “+ Add from My Shows” below.</p>
      )}

      {/* No `open` prop: React then leaves it open/closed as the user set it while adding several shows */}
      <details className="rounded-lg bg-neutral-900">
        <summary className="cursor-pointer px-4 py-3 font-semibold">+ Add from My Shows ({others.length})</summary>
        <div className="p-3">
          {others.length ? (
            <Grid>
              {others.map((t) => (
                <form key={t.id} action={toggleInListAction}>
                  <input type="hidden" name="listId" value={list.id} />
                  <input type="hidden" name="titleId" value={t.id} />
                  <button className="w-full text-left">
                    <Poster src={t.poster_url} name={t.name} />
                    <p className="mt-1 truncate text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-green-400">+ Add</p>
                  </button>
                </form>
              ))}
            </Grid>
          ) : (
            <p className="text-sm text-neutral-400">Everything in My Shows is already here. Use Search to find more.</p>
          )}
        </div>
      </details>

      <details className="text-sm">
        <summary className="cursor-pointer text-red-400">Delete this list</summary>
        <form action={deleteListAction} className="mt-2">
          <input type="hidden" name="listId" value={list.id} />
          <button className="rounded-lg border border-red-900 px-4 py-2 text-red-400">Yes, delete “{list.name}” (shows stay in My Shows)</button>
        </form>
      </details>
    </div>
  );
}
