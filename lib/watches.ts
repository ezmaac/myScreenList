import { db, type WatchRow } from "./db";
import { progressLabel, today } from "./status";

const key = (season: number, number: number) => `${season}:${number}`;

export const watchesFor = (titleId: number) =>
  new Map((db().prepare("SELECT * FROM watches WHERE title_id = ?").all(titleId) as WatchRow[]).map((w) => [key(w.season, w.number), w]));
export const watchKey = key;

export const saveWatch = (titleId: number, season: number, number: number, on: string, rating: number | null, review: string | null) =>
  db().prepare(`INSERT INTO watches (title_id, season, number, watched_on, rating, review) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT DO UPDATE SET watched_on = excluded.watched_on, rating = excluded.rating, review = excluded.review`)
    .run(titleId, season, number, on, rating, review);

export const deleteWatch = (titleId: number, season: number, number: number) =>
  db().prepare("DELETE FROM watches WHERE title_id = ? AND season = ? AND number = ?").run(titleId, season, number);

// Marks every aired, numbered episode of one season (or, with no season, of every season) watched today
// (keeps existing dates, ratings and reviews). Specials (season 0) only when asked for by season.
export const markSeason = (titleId: number, season?: number) =>
  db().prepare(`INSERT OR IGNORE INTO watches (title_id, season, number, watched_on)
    SELECT title_id, season, number, ?1 FROM episodes WHERE title_id = ?2 AND (?3 IS NULL AND season > 0 OR season = ?3)
      AND number IS NOT NULL AND air_date <= ?1`)
    .run(today(), titleId, season ?? null);

// "▶ S2E4" / "✓ Caught up" / "✓ Watched" for every title that has been started.
export function progressMap() {
  const rows = db().prepare(`
    SELECT t.id, t.kind, t.status,
      (SELECT COUNT(*) FROM watches w WHERE w.title_id = t.id AND (t.kind = 'movie' OR w.season > 0)) AS watched,
      (SELECT e.season || ':' || e.number FROM episodes e WHERE e.title_id = t.id AND e.number IS NOT NULL AND e.air_date <= ?1
        AND NOT EXISTS (SELECT 1 FROM watches w WHERE w.title_id = t.id AND w.season = e.season AND w.number = e.number)
        ORDER BY e.season, e.number LIMIT 1) AS next
    FROM titles t`).all(today()) as { id: number; kind: "tv" | "movie"; status: string; watched: number; next: string | null }[];
  // unwatched = something already out that you haven't watched (an aired episode, or a released movie).
  return new Map(rows.map((r) => [r.id, {
    label: progressLabel(r.kind, r.watched, r.next), started: r.watched > 0,
    unwatched: r.kind === "movie" ? r.status === "Released" && !r.watched : r.next != null,
  }]));
}
