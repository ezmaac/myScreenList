"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { logIn, requireOwner } from "@/lib/auth";
import { saveTitle, removeTitle } from "@/lib/titles";
import * as lists from "@/lib/lists";
import * as watches from "@/lib/watches";
import { today } from "@/lib/status";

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

// One tap: tick/untick an episode, or (no number) mark a whole season watched.
export async function markWatchedAction(form: FormData) {
  await requireOwner();
  const [t, s] = [num(form, "titleId"), num(form, "season")];
  if (!form.get("number")) watches.markSeason(t, s);
  else if (form.get("unmark")) watches.deleteWatch(t, s, num(form, "number"));
  else watches.saveWatch(t, s, num(form, "number"), today(), null, null);
  revalidatePath("/", "layout");
}
