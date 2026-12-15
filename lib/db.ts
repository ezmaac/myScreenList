import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

// One SQLite file. On Railway, DB_PATH points at the mounted volume (e.g. /data/app.db).
const file = process.env.DB_PATH || "data/app.db";

function open() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const d = new DatabaseSync(file, { timeout: 5000 });
  d.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS titles (
      id INTEGER PRIMARY KEY,
      source TEXT NOT NULL, source_id INTEGER NOT NULL, kind TEXT NOT NULL,
      name TEXT NOT NULL, poster_url TEXT, status TEXT NOT NULL, genres TEXT NOT NULL DEFAULT '[]',
      next_air_date TEXT, data TEXT NOT NULL DEFAULT '{}',
      refreshed_at TEXT NOT NULL, added_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (source, source_id)
    );
    CREATE TABLE IF NOT EXISTS episodes (
      id INTEGER PRIMARY KEY,
      title_id INTEGER NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      season INTEGER NOT NULL, number INTEGER, name TEXT, air_date TEXT
    );
    CREATE INDEX IF NOT EXISTS episodes_title ON episodes(title_id);
    CREATE TABLE IF NOT EXISTS lists (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS list_items (
      list_id INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
      title_id INTEGER NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      position INTEGER NOT NULL,
      PRIMARY KEY (list_id, title_id)
    );
    -- Keyed by season/number (not episode id) so it survives the episode re-fetch in saveTitle.
    -- season = number = 0 is the whole title (a movie watch, or a rating/review of a whole show).
    CREATE TABLE IF NOT EXISTS watches (
      title_id INTEGER NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      season INTEGER NOT NULL, number INTEGER NOT NULL,
      watched_on TEXT NOT NULL, rating INTEGER, review TEXT,
      PRIMARY KEY (title_id, season, number)
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  return d;
}

// Opened on first use (not at import, so builds never touch the file); reused across dev hot reloads.
const g = globalThis as unknown as { __db?: DatabaseSync };
export const db = () => (g.__db ??= open());

export type TitleRow = {
  id: number; source: string; source_id: number; kind: "tv" | "movie"; name: string;
  poster_url: string | null; status: string; genres: string; next_air_date: string | null;
  data: string; refreshed_at: string;
};
export type EpisodeRow = { id: number; title_id: number; season: number; number: number | null; name: string | null; air_date: string | null };
export type WatchRow = { title_id: number; season: number; number: number; watched_on: string; rating: number | null; review: string | null };

export const getSetting = (key: string) => (db().prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined)?.value ?? "";
export const setSetting = (key: string, value: string) =>
  db().prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT DO UPDATE SET value = excluded.value").run(key, value);
