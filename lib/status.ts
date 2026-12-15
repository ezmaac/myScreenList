export type Status = "Airing" | "Upcoming" | "Renewed" | "TBD" | "Released" | "Ended";
export const STATUS_ORDER: Status[] = ["Airing", "Upcoming", "Renewed", "TBD", "Released", "Ended"];
export const STATUS_LABEL: Record<Status, string> = {
  Airing: "Airing now", Upcoming: "Upcoming", Renewed: "Renewed", TBD: "Waiting for news",
  Released: "Released movies", Ended: "Ended / Cancelled",
};

type Ep = { season: number; air_date: string | null };

// TVMaze has no "Renewed" status, so we infer it from the episode list.
export function tvStatus(showStatus: string, eps: Ep[], today: string): Status {
  const aired = eps.filter((e) => e.air_date && e.air_date <= today);
  if (!aired.length) return "Upcoming";
  const lastSeason = Math.max(...aired.map((e) => e.season));
  const future = eps.filter((e) => !e.air_date || e.air_date > today);
  if (future.some((e) => e.season === lastSeason && e.air_date)) return "Airing";
  if (future.some((e) => e.season > lastSeason)) return "Renewed";
  return showStatus === "Ended" ? "Ended" : "TBD";
}

export function movieStatus(releaseDate: string | null, today: string): Status {
  return !releaseDate || releaseDate > today ? "Upcoming" : "Released";
}

export function nextAirDate(eps: Ep[], today: string): string | null {
  return eps.map((e) => e.air_date).filter((d): d is string => !!d && d > today).sort()[0] ?? null;
}

// Tile/list label for watch progress. next = first aired unwatched episode as "season:number".
export function progressLabel(kind: "tv" | "movie", watched: number, next: string | null): string | null {
  if (!watched) return null;
  if (kind === "movie") return "✓ Watched";
  if (!next) return "✓ Caught up";
  const [s, e] = next.split(":");
  return `▶ S${s}E${e}`;
}

// Dates use the server's local time zone (set TZ on Railway, e.g. America/New_York).
export const ymd = (d: Date) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD
export const today = () => ymd(new Date());
export const addDays = (day: string, n: number) => { const d = new Date(day + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d); };

// Weekly email: on the chosen weekday (0 = Sunday) from the chosen hour, local time, once per day.
export const weeklyEmailDue = (now: Date, lastSent: string, day = 1, hour = 8) => now.getDay() === day && now.getHours() >= hour && lastSent !== ymd(now);

// ---- Suggested order for a list (rule-based) ----
export type Prefs = { finishFirst: boolean; fullSeasons: boolean; alternate: boolean };
export const DEFAULT_PREFS: Prefs = { finishFirst: true, fullSeasons: true, alternate: true };
export type SuggestItem = { id: number; status: string; genres: string[]; started: boolean; unwatched: boolean };

// Tiers: 0 started but unfinished (finishFirst) · 1 ready to watch · 2 season still airing (fullSeasons) · 3 nothing to watch yet.
// Ties keep the current order. alternate: within a tier, avoid two of the same main genre in a row.
export function suggestOrder(items: SuggestItem[], p: Prefs): number[] {
  const tier = (i: SuggestItem) => (!i.unwatched ? 3 : p.finishFirst && i.started ? 0 : p.fullSeasons && i.status === "Airing" ? 2 : 1);
  const rest = items.map((x, idx) => ({ x, idx })).sort((a, b) => tier(a.x) - tier(b.x) || a.idx - b.idx).map((r) => r.x);
  if (!p.alternate) return rest.map((i) => i.id);
  const out: SuggestItem[] = [];
  while (rest.length) {
    const prev = out.at(-1)?.genres[0];
    const k = rest.findIndex((i) => tier(i) === tier(rest[0]) && i.genres[0] !== prev);
    out.push(rest.splice(Math.max(k, 0), 1)[0]);
  }
  return out.map((i) => i.id);
}
