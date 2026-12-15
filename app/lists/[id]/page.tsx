import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { getList, listTitles, titlesNotInList } from "@/lib/lists";
import { progressMap } from "@/lib/watches";
import { STATUS_LABEL, type Status } from "@/lib/status";
import { renameListAction, deleteListAction, toggleInListAction, sortListAction } from "../../actions";
import { Grid, Poster, SortToggle } from "../../tile";
import { SortableList } from "./sortable";

export const dynamic = "force-dynamic";

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const list = getList(Number((await params).id));
  if (!list) notFound();
  const progress = progressMap();
  const items = listTitles(list.id).map((t) => ({
    id: t.id, name: t.name, poster: t.poster_url,
    sub: [progress.get(t.id), t.next_air_date ? `Next: ${t.next_air_date}` : STATUS_LABEL[t.status as Status]].filter(Boolean).join(" · "),
  }));
  const others = titlesNotInList(list.id);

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
            <p className="text-xs text-neutral-500">Drag ☰ to reorder. Top = watch first.</p>
            <SortToggle action={sortListAction} hidden={{ listId: list.id }} label="Sort once:" />
          </div>
          {/* key remounts the list whenever the server's order or membership changes */}
          <SortableList key={items.map((i) => i.id).join()} listId={list.id} initial={items} />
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
