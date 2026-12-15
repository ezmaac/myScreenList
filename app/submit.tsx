"use client";
import { useFormStatus } from "react-dom";

// A form button that shows it was pressed: dims the form's buttons while saving and rings + "…" the one tapped.
export function Submit({ className = "", name, value, children }: { className?: string; name?: string; value?: string; children: React.ReactNode }) {
  const { pending, data } = useFormStatus();
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <button name={name} value={value} disabled={pending} aria-busy={mine}
      className={`${className} disabled:opacity-60 ${mine ? "ring-2 ring-white/70" : ""}`}>{children}{mine && " …"}</button>
  );
}
