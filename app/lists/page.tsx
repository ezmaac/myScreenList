import Link from "next/link";
import { viewer } from "@/lib/auth";
import { allLists } from "@/lib/lists";
import { createListAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function Lists() {
  const { owner, base } = await viewer();
  const lists = allLists();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Watchlists</h1>
      {owner && <form action={createListAction} className="flex gap-2">
        <input name="name" placeholder='New list, e.g. "With my wife"' required maxLength={60}
          className="min-w-0 flex-1 rounded-lg bg-neutral-800 px-3 py-3" />
        <button className="rounded-lg bg-white px-4 font-semibold text-black">Create</button>
      </form>}
      {!lists.length && <p className="text-neutral-400">No lists yet.{owner && " Create one above."}</p>}
      <ul className="space-y-3">
        {lists.map((l) => {
          const posters = (JSON.parse(l.posters ?? "[]") as (string | null)[]).filter(Boolean) as string[];
          return (
            <li key={l.id}>
              <Link href={`${base}/lists/${l.id}`} className="flex items-center gap-3 rounded-lg bg-neutral-900 p-3">
                <div className="flex -space-x-4">
                  {posters.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt="" className="h-16 w-11 rounded border-2 border-neutral-900 bg-neutral-800 object-cover" />
                  ))}
                  {!posters.length && <div className="h-16 w-11 rounded bg-neutral-800" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{l.name}</p>
                  <p className="text-sm text-neutral-400">{l.count} {l.count === 1 ? "title" : "titles"}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
