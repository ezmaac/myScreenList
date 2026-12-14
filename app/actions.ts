"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { logIn, requireOwner } from "@/lib/auth";
import { saveTitle, removeTitle } from "@/lib/titles";
import * as lists from "@/lib/lists";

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
