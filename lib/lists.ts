import { db, getSetting, setSetting, type TitleRow } from "./db";
import { DEFAULT_PREFS, suggestOrder, type Prefs } from "./status";
import { progressMap } from "./watches";

export type ListRow = { id: number; name: string; count: number; posters: string | null };

export const allLists = () =>
  db().prepare(`
    SELECT l.id, l.name, COUNT(i.title_id) AS count,
      (SELECT json_group_array(poster_url) FROM (SELECT t.poster_url FROM list_items x JOIN titles t ON t.id = x.title_id
        WHERE x.list_id = l.id ORDER BY x.position LIMIT 4)) AS posters
    FROM lists l LEFT JOIN list_items i ON i.list_id = l.id GROUP BY l.id ORDER BY l.id`).all() as ListRow[];

export const getList = (id: number) => db().prepare("SELECT id, name FROM lists WHERE id = ?").get(id) as { id: number; name: string } | undefined;

export const listTitles = (id: number) =>
  db().prepare("SELECT t.* FROM list_items i JOIN titles t ON t.id = i.title_id WHERE i.list_id = ? ORDER BY i.position").all(id) as TitleRow[];

export const titlesNotInList = (id: number) =>
  db().prepare("SELECT * FROM titles WHERE id NOT IN (SELECT title_id FROM list_items WHERE list_id = ?) ORDER BY name").all(id) as TitleRow[];

export const listIdsForTitle = (titleId: number) =>
  new Set((db().prepare("SELECT list_id FROM list_items WHERE title_id = ?").all(titleId) as { list_id: number }[]).map((r) => r.list_id));

export const createList = (name: string) => (db().prepare("INSERT INTO lists (name) VALUES (?) RETURNING id").get(name) as { id: number }).id;
export const renameList = (id: number, name: string) => db().prepare("UPDATE lists SET name = ? WHERE id = ?").run(name, id);
export function deleteList(id: number) {
  db().prepare("DELETE FROM lists WHERE id = ?").run(id);
  db().prepare("DELETE FROM settings WHERE key = ?").run(`prefs:list:${id}`);
}

// New items go to the bottom of the list.
export const addToList = (listId: number, titleId: number) =>
  db().prepare(`INSERT OR IGNORE INTO list_items (list_id, title_id, position)
    VALUES (?, ?, (SELECT COALESCE(MAX(position), 0) + 1 FROM list_items WHERE list_id = ?))`).run(listId, titleId, listId);
export const removeFromList = (listId: number, titleId: number) =>
  db().prepare("DELETE FROM list_items WHERE list_id = ? AND title_id = ?").run(listId, titleId);

// Save a full new order (titleIds top to bottom) in one transaction.
export function reorderList(listId: number, titleIds: number[]) {
  const d = db(), upd = d.prepare("UPDATE list_items SET position = ? WHERE list_id = ? AND title_id = ?");
  d.exec("BEGIN");
  try { titleIds.forEach((t, i) => upd.run(i + 1, listId, t)); d.exec("COMMIT"); }
  catch (e) { d.exec("ROLLBACK"); throw e; }
}

// Next date first, oldest release (premiere) first, or A–Z by name. Titles with no date go last.
const ORDER = {
  date: "t.next_air_date IS NULL, t.next_air_date",
  oldest: "json_extract(t.data, '$.premiered') IS NULL, json_extract(t.data, '$.premiered')",
  title: "0",
};
export function sortList(listId: number, by: keyof typeof ORDER) {
  const order = `${ORDER[by]}, t.name COLLATE NOCASE`;
  const ids = (db().prepare(`SELECT t.id FROM list_items i JOIN titles t ON t.id = i.title_id WHERE i.list_id = ? ORDER BY ${order}`)
    .all(listId) as { id: number }[]).map((r) => r.id);
  reorderList(listId, ids);
}

// Suggested-order preferences, one set per list (stored in settings as prefs:list:<id>).
export const getPrefs = (id: number): Prefs => ({ ...DEFAULT_PREFS, ...JSON.parse(getSetting(`prefs:list:${id}`) || "{}") });
export function suggestList(listId: number, prefs: Prefs) {
  setSetting(`prefs:list:${listId}`, JSON.stringify(prefs));
  const progress = progressMap();
  reorderList(listId, suggestOrder(listTitles(listId).map((t) => ({
    id: t.id, status: t.status, genres: JSON.parse(t.genres), started: !!progress.get(t.id)?.started, unwatched: !!progress.get(t.id)?.unwatched,
  })), prefs));
}
