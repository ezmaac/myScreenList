// TV comes from TVMaze (no key). Movies and "where to watch" come from TMDB (API Read Access Token).
const TVMAZE = "https://api.tvmaze.com";
const TMDB = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p/w342";
const REGION = process.env.WATCH_REGION || "US";

export type SearchResult = { source: "tvmaze" | "tmdb"; sourceId: number; kind: "tv" | "movie"; name: string; year: string; poster: string | null; sub: string };
export type Details = {
  kind: "tv" | "movie"; name: string; poster: string | null; showStatus: string; genres: string[];
  summary: string; network: string; premiered: string | null; runtime: number | null; providers: string[];
  episodes: { season: number; number: number | null; name: string; air_date: string | null }[];
};

async function get<T>(url: string, tmdb = false): Promise<T> {
  const res = await fetch(url, {
    headers: tmdb ? { Authorization: `Bearer ${process.env.TMDB_API_KEY}` } : {},
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${new URL(url).host} returned ${res.status}`);
  return res.json() as Promise<T>;
}

const strip = (html?: string | null) => (html ?? "").replace(/<[^>]+>/g, "").trim();

type TmdbProviders = { results?: Record<string, { flatrate?: { provider_name: string }[] }> };
const providerNames = (p?: TmdbProviders) => (p?.results?.[REGION]?.flatrate ?? []).map((x) => x.provider_name);

export async function search(q: string): Promise<SearchResult[]> {
  const [tv, movies] = await Promise.allSettled([
    get<{ show: any }[]>(`${TVMAZE}/search/shows?q=${encodeURIComponent(q)}`),
    get<{ results: any[] }>(`${TMDB}/search/movie?query=${encodeURIComponent(q)}`, true),
  ]);
  const out: SearchResult[] = [];
  if (tv.status === "fulfilled")
    for (const { show: s } of tv.value)
      out.push({ source: "tvmaze", sourceId: s.id, kind: "tv", name: s.name, year: s.premiered?.slice(0, 4) ?? "TBA", poster: s.image?.medium ?? null, sub: s.network?.name ?? s.webChannel?.name ?? "TV" });
  if (movies.status === "fulfilled")
    for (const m of movies.value.results.slice(0, 10))
      out.push({ source: "tmdb", sourceId: m.id, kind: "movie", name: m.title, year: m.release_date?.slice(0, 4) || "TBA", poster: m.poster_path ? IMG + m.poster_path : null, sub: "Movie" });
  if (tv.status === "rejected" && movies.status === "rejected") throw tv.reason;
  return out;
}

async function tvProviders(imdb?: string | null): Promise<string[]> {
  if (!imdb) return [];
  try {
    const found = await get<{ tv_results: { id: number }[] }>(`${TMDB}/find/${imdb}?external_source=imdb_id`, true);
    const id = found.tv_results[0]?.id;
    return id ? providerNames(await get<TmdbProviders>(`${TMDB}/tv/${id}/watch/providers`, true)) : [];
  } catch {
    return []; // "where to watch" is nice-to-have; never block adding a show
  }
}

export async function fetchDetails(source: string, id: number): Promise<Details> {
  if (source === "tvmaze") {
    const s = await get<any>(`${TVMAZE}/shows/${id}?embed=episodes`);
    return {
      kind: "tv", name: s.name, poster: s.image?.original ?? s.image?.medium ?? null, showStatus: s.status,
      genres: s.genres ?? [], summary: strip(s.summary), network: s.network?.name ?? s.webChannel?.name ?? "",
      premiered: s.premiered, runtime: s.averageRuntime ?? s.runtime ?? null, providers: await tvProviders(s.externals?.imdb),
      episodes: (s._embedded?.episodes ?? []).map((e: any) => ({ season: e.season, number: e.number, name: e.name, air_date: e.airdate || null })),
    };
  }
  const m = await get<any>(`${TMDB}/movie/${id}?append_to_response=watch/providers`, true);
  return {
    kind: "movie", name: m.title, poster: m.poster_path ? IMG + m.poster_path : null, showStatus: m.status,
    genres: (m.genres ?? []).map((g: any) => g.name), summary: m.overview ?? "", network: "",
    premiered: m.release_date || null, runtime: m.runtime || null, providers: providerNames(m["watch/providers"]), episodes: [],
  };
}
