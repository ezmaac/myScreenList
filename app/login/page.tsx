"use client";
import { useActionState, useState } from "react";
import { loginAction } from "../actions";

export default function Login() {
  const [error, action, pending] = useActionState(loginAction, null);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="mx-auto mt-24 max-w-xs space-y-3">
      <h1 className="text-2xl font-bold">My Screen List</h1>
      <div className="flex gap-2">
        <input name="password" type={show ? "text" : "password"} placeholder="Password" autoFocus required
          className="min-w-0 flex-1 rounded-lg bg-neutral-800 px-3 py-3" />
        <button type="button" onClick={() => setShow(!show)} className="rounded-lg bg-neutral-800 px-3 text-sm">{show ? "Hide" : "Show"}</button>
      </div>
      <button disabled={pending} className="w-full rounded-lg bg-white py-3 font-semibold text-black disabled:opacity-50">Log in</button>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </form>
  );
}
