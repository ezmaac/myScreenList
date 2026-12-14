import { requireOwner } from "@/lib/auth";
import { search } from "@/lib/sources";
import { addedKeys } from "@/lib/titles";
import { addAction } from "../actions";
import { Grid, Poster, Tile } from "../tile";

export const dynamic = "force-dynamic";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireOwner();
  const q = ((await searchParams).q ?? "").trim();
  let results: Awaited<ReturnType<typeof search>> = [];
  let error = "";
  if (q) try { results = await search(q); } catch (e) { error = `Search failed: ${(e as Error).message}`; }
  const added = addedKeys();
  return (
    <div className="space-y-4">
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search TV shows & movies" autoFocus={!q}
          className="min-w-0 flex-1 rounded-lg bg-neutral-800 px-3 py-3" />
        <button className="rounded-lg bg-white px-4 font-semibold text-black">Go</button>
      </form>
      {error && <p className="text-red-400">{error}</p>}
      {q && !error && !results.length && <p className="text-neutral-400">No results.</p>}
      <Grid>
        {results.map((r) => {
          const id = added.get(`${r.source}:${r.sourceId}`);
          const sub = `${r.sub} · ${r.year}`;
          return id ? (
            <div key={r.source + r.sourceId}><Tile href={`/title/${id}`} poster={r.poster} name={r.name} sub={sub} /><p className="text-xs text-green-400">✓ In My Shows</p></div>
          ) : (
            <form key={r.source + r.sourceId} action={addAction}>
              <input type="hidden" name="source" value={r.source} />
              <input type="hidden" name="sourceId" value={r.sourceId} />
              <Poster src={r.poster} name={r.name} />
              <p className="mt-1 truncate text-sm font-medium">{r.name}</p>
              <p className="truncate text-xs text-neutral-400">{sub}</p>
              <button className="mt-1 w-full rounded-md bg-neutral-800 py-2 text-sm font-medium hover:bg-neutral-700">+ Add</button>
            </form>
          );
        })}
      </Grid>
    </div>
  );
}
