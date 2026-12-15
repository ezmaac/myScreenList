"use server";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { logIn, requireOwner } from "@/lib/auth";
import { saveTitle, removeTitle } from "@/lib/titles";
import * as lists from "@/lib/lists";
import * as watches from "@/lib/watches";
import { today } from "@/lib/status";
import { setSetting } from "@/lib/db";
import { sendWeeklyEmail, refreshStale } from "@/lib/jobs";

export async function loginAction(_: string | null, form: FormData) {
  if (!(await logIn(String(form.get("password") ?? "")))) return "Wrong password";
  redirect("/");
}

export async function addAction(form: FormData) {
  await requireOwner();
  const id = await saveTitle(String(form.get("source")), Number(form.get("sourceId")));
  revalidatePath("/");
  redirect(`/title/${id}`);
}

export async function removeAction(form: FormData) {
  await requireOwner();
  removeTitle(Number(form.get("id")));
  revalidatePath("/");
  redirect("/");
}

// ---- Watchlists ----
const num = (f: FormData, k: string) => Number(f.get(k));

export async function createListAction(form: FormData) {
  await requireOwner();
  const name = String(form.get("name") ?? "").trim();
  if (!name) return;
  const id = lists.createList(name);
  redirect(`/lists/${id}`);
}

export async function renameListAction(form: FormData) {
  await requireOwner();
  const name = String(form.get("name") ?? "").trim();
  if (name) lists.renameList(num(form, "listId"), name);
  revalidatePath("/lists", "layout");
}

export async function deleteListAction(form: FormData) {
  await requireOwner();
  lists.deleteList(num(form, "listId"));
  redirect("/lists");
}

// Used from a list page and from a title's "Lists" chips; the page re-renders in place.
export async function toggleInListAction(form: FormData) {
  await requireOwner();
  const [l, t] = [num(form, "listId"), num(form, "titleId")];
  if (form.get("remove")) lists.removeFromList(l, t); else lists.addToList(l, t);
  revalidatePath("/", "layout");
}

export async function reorderListAction(listId: number, titleIds: number[]) {
  await requireOwner();
  lists.reorderList(listId, titleIds);
  revalidatePath("/lists", "layout");
}

// ---- Watched tracking (season = number = 0 means the whole title) ----

// One form for save and "clear" (clear removes the watch, its rating and review).
export async function saveWatchAction(form: FormData) {
  await requireOwner();
  const [t, s, n] = [num(form, "titleId"), num(form, "season"), num(form, "number")];
  if (form.get("clear")) watches.deleteWatch(t, s, n);
  else {
    const rating = num(form, "rating");
    const review = String(form.get("review") ?? "").trim().slice(0, 1000);
    watches.saveWatch(t, s, n, String(form.get("watchedOn") || today()), rating >= 1 && rating <= 5 ? rating : null, review || null);
  }
  revalidatePath("/", "layout");
}

// One tap from a season's shared form: ep = "season:number" (tick), "season:number:unmark", "season:all", or "every" (all seasons).
export async function markWatchedAction(form: FormData) {
  await requireOwner();
  const t = num(form, "titleId");
  const [s, n, unmark] = String(form.get("ep")).split(":");
  if (s === "every") watches.markSeason(t);
  else if (n === "all") watches.markSeason(t, Number(s));
  else if (unmark) watches.deleteWatch(t, Number(s), Number(n));
  else watches.saveWatch(t, Number(s), Number(n), today(), null, null);
  revalidatePath("/", "layout");
}

// ---- Settings: weekly email + refresh (results shown as ?msg= on the page) ----
const back = (msg: string) => redirect(`/settings?msg=${encodeURIComponent(msg)}`);

export async function saveEmailAction(form: FormData) {
  await requireOwner();
  setSetting("email", String(form.get("email") ?? "").trim());
  const [day, hour] = [num(form, "day"), num(form, "hour")];
  if (day >= 0 && day <= 6) setSetting("email_day", String(day));
  if (hour >= 0 && hour <= 23) setSetting("email_hour", String(hour));
  back("Email settings saved.");
}

export async function testEmailAction() {
  await requireOwner();
  const err = await sendWeeklyEmail().catch((e) => String(e));
  back(err ?? "Sent! Check your inbox (and spam).");
}

export async function refreshNowAction() {
  await requireOwner();
  const { ok, failed } = await refreshStale(true);
  revalidatePath("/", "layout");
  back(`Refreshed ${ok} title(s)${failed ? `, ${failed} failed (will retry next hour)` : ""}.`);
}

// ---- Sorting ----
export async function sortShowsAction(form: FormData) {
  await requireOwner();
  setSetting("shows_sort", form.get("by") === "title" ? "title" : "date");
  revalidatePath("/");
}

// One-tap re-sort of a list (rewrites its order; dragging still works afterwards).
export async function sortListAction(form: FormData) {
  await requireOwner();
  const by = form.get("by");
  lists.sortList(num(form, "listId"), by === "title" || by === "oldest" ? by : "date");
  revalidatePath("/lists", "layout");
}

export async function suggestOrderAction(form: FormData) {
  await requireOwner();
  lists.suggestList(num(form, "listId"), { finishFirst: !!form.get("finishFirst"), fullSeasons: !!form.get("fullSeasons"), alternate: !!form.get("alternate") });
  revalidatePath("/lists", "layout");
}

// ---- Share link: "new" makes a fresh token (old links stop working), "off" removes it ----
export async function shareAction(form: FormData) {
  await requireOwner();
  const on = form.get("do") === "new";
  setSetting("share_token", on ? crypto.randomBytes(16).toString("base64url") : "");
  back(on ? "New share link created. Old links no longer work." : "Sharing turned off.");
}
