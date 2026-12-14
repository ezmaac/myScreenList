"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { logIn, requireOwner } from "@/lib/auth";
import { saveTitle, removeTitle } from "@/lib/titles";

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
