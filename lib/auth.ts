import { cookies, headers } from "next/headers";
import { getSetting } from "./db";
import { redirect } from "next/navigation";
import crypto from "node:crypto";

// Owner login = one password stored in the APP_PASSWORD env var. The cookie holds a signature, never the password.
const sign = (v: string) => crypto.createHmac("sha256", process.env.APP_PASSWORD ?? "").update(v).digest("hex");
const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function isOwner() {
  const v = (await cookies()).get("session")?.value;
  return !!process.env.APP_PASSWORD && !!v && same(v, sign("owner"));
}

export async function requireOwner() {
  if (!(await isOwner())) redirect("/login");
}

export async function logIn(password: string) {
  if (!process.env.APP_PASSWORD || !same(sign(password), sign(process.env.APP_PASSWORD))) return false;
  (await cookies()).set("session", sign("owner"), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/",
  });
  return true;
}

// Who is looking: the owner (full access) or a friend on a share link (read-only; links are prefixed with `base`).
// A share link wins over the owner cookie, so the owner can preview what friends see.
export async function viewer(): Promise<{ owner: boolean; base: string }> {
  const token = (await headers()).get("x-share-token");
  if (token) {
    const real = getSetting("share_token");
    if (real && same(token, real)) return { owner: false, base: `/s/${token}` };
    redirect("/login");
  }
  await requireOwner();
  return { owner: true, base: "" };
}
