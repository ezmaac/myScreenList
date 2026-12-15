import { db, type TitleRow, type EpisodeRow } from "./db";
import { fetchDetails, type Details } from "./sources";
import { tvStatus, movieStatus, nextAirDate, today } from "./status";

// Fetch from TVMaze/TMDB and save (insert or update). Also used by the daily refresh in phase 4.
export async function saveTitle(source: string, sourceId: number): Promise<number> {
  const d = await fetchDetails(source, sourceId);
  const t = today();
  const status = d.kind === "tv" ? tvStatus(d.showStatus, d.episodes, t) : movieStatus(d.premiered, t);
  const next = d.kind === "tv" ? nextAirDate(d.episodes, t) : d.premiered && d.premiered > t ? d.premiered : null;
  const { episodes, ...rest } = d;
  const row = db().prepare(`
    INSERT INTO titles (source, source_id, kind, name, poster_url, status, genres, next_air_date, data, refreshed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT (source, source_id) DO UPDATE SET name=excluded.name, poster_url=excluded.poster_url, status=excluded.status,
      genres=excluded.genres, next_air_date=excluded.next_air_date, data=excluded.data, refreshed_at=excluded.refreshed_at
    RETURNING id`).get(source, sourceId, d.kind, d.name, d.poster, status, JSON.stringify(d.genres), next, JSON.stringify(rest)) as { id: number };
  // One transaction: much faster for long-running shows (thousands of episodes) and never leaves a half-written list.
  const x = db(), ins = x.prepare("INSERT INTO episodes (title_id, season, number, name, air_date) VALUES (?, ?, ?, ?, ?)");
  x.exec("BEGIN");
  try {
    x.prepare("DELETE FROM episodes WHERE title_id = ?").run(row.id);
    for (const e of episodes) ins.run(row.id, e.season, e.number, e.name, e.air_date);
    x.exec("COMMIT");
  } catch (e) { x.exec("ROLLBACK"); throw e; }
  return row.id;
}

export const allTitles = (by: "date" | "title" = "date") =>
  db().prepare(`SELECT * FROM titles ORDER BY ${by === "title" ? "" : "next_air_date IS NULL, next_air_date, "}name COLLATE NOCASE`).all() as TitleRow[];
export const getTitle = (id: number) => db().prepare("SELECT * FROM titles WHERE id = ?").get(id) as TitleRow | undefined;
export const getEpisodes = (id: number) => db().prepare("SELECT * FROM episodes WHERE title_id = ? ORDER BY season, number").all(id) as EpisodeRow[];
export const removeTitle = (id: number) => db().prepare("DELETE FROM titles WHERE id = ?").run(id);
export const addedKeys = () =>
  new Map((db().prepare("SELECT id, source, source_id FROM titles").all() as { id: number; source: string; source_id: number }[]).map((r) => [`${r.source}:${r.source_id}`, r.id]));
export type { Details };
