// TV comes from TVMaze (no key). Movies and "where to watch" come from TMDB (API Read Access Token).
const TVMAZE = "https://api.tvmaze.com";
const TMDB = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p/w342";
const LOGO = "https://image.tmdb.org/t/p/w92";
const REGION = process.env.WATCH_REGION || "US";

export type SearchResult = { source: "tvmaze" | "tmdb"; sourceId: number; kind: "tv" | "movie"; name: string; year: string; poster: string | null; sub: string };
export type Details = {
  kind: "tv" | "movie"; name: string; poster: string | null; showStatus: string; genres: string[];
  summary: string; network: string; premiered: string | null; runtime: number | null; providers: string[];
  logo: string | null; // network logo (TV) or first streaming service logo (movies)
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

type TmdbProviders = { results?: Record<string, { flatrate?: { provider_name: string; logo_path: string | null }[] }> };
const flatrate = (p?: TmdbProviders) => p?.results?.[REGION]?.flatrate ?? [];
const providerNames = (p?: TmdbProviders) => flatrate(p).map((x) => x.provider_name);
const logoUrl = (path?: string | null) => (path ? LOGO + path : null);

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

// "Where to watch" + network logo from TMDB (same number of requests as before).
// TMDB id: by IMDb id, else TheTVDB id, else name + first-air year (some TVMaze shows have no external ids).
async function tmdbTvId(s: any): Promise<number | undefined> {
  const find = async (id: string | number | null | undefined, src: string) => id
    ? (await get<{ tv_results: { id: number }[] }>(`${TMDB}/find/${id}?external_source=${src}`, true)).tv_results[0]?.id : undefined;
  const byName = async (year?: string) =>
    (await get<{ results: { id: number }[] }>(`${TMDB}/search/tv?query=${encodeURIComponent(s.name)}${year ? `&first_air_date_year=${year}` : ""}`, true)).results[0]?.id;
  return (await find(s.externals?.imdb, "imdb_id")) ?? (await find(s.externals?.thetvdb, "tvdb_id"))
    ?? (s.premiered && (await byName(s.premiered.slice(0, 4)))) ?? (await byName());
}

async function tvExtras(show: any): Promise<{ providers: string[]; logo: string | null }> {
  try {
    const id = await tmdbTvId(show);
    if (!id) return { providers: [], logo: null };
    const tv = await get<any>(`${TMDB}/tv/${id}?append_to_response=watch/providers`, true);
    // Network logo, else the first streaming service's logo (e.g. syndicated shows have no network logo).
    return { providers: providerNames(tv["watch/providers"]), logo: logoUrl(tv.networks?.find((n: any) => n.logo_path)?.logo_path ?? flatrate(tv["watch/providers"])[0]?.logo_path) };
  } catch {
    return { providers: [], logo: null }; // nice-to-have; never block adding a show
  }
}

export async function fetchDetails(source: string, id: number): Promise<Details> {
  if (source === "tvmaze") {
    const s = await get<any>(`${TVMAZE}/shows/${id}?embed=episodes`);
    const extras = await tvExtras(s);
    return {
      kind: "tv", name: s.name, poster: s.image?.original ?? s.image?.medium ?? null, showStatus: s.status,
      genres: s.genres ?? [], summary: strip(s.summary), network: s.network?.name ?? s.webChannel?.name ?? "",
      premiered: s.premiered, runtime: s.averageRuntime ?? s.runtime ?? null, providers: extras.providers, logo: extras.logo,
      episodes: (s._embedded?.episodes ?? []).map((e: any) => ({ season: e.season, number: e.number, name: e.name, air_date: e.airdate || null })),
    };
  }
  const m = await get<any>(`${TMDB}/movie/${id}?append_to_response=watch/providers`, true);
  return {
    kind: "movie", name: m.title, poster: m.poster_path ? IMG + m.poster_path : null, showStatus: m.status,
    genres: (m.genres ?? []).map((g: any) => g.name), summary: m.overview ?? "", network: "",
    premiered: m.release_date || null, runtime: m.runtime || null, providers: providerNames(m["watch/providers"]), logo: logoUrl(flatrate(m["watch/providers"])[0]?.logo_path), episodes: [],
  };
}
