"use client";
import { useEffect, useRef } from "react";

// A <details> section whose open/closed state is remembered on this device.
export function Collapse({ id, summary, children }: { id: string; summary: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const key = `closed:${id}`;
  useEffect(() => { if (localStorage.getItem(key) && ref.current) ref.current.open = false; }, [key]);
  return (
    <details ref={ref} open onToggle={(e) => (e.currentTarget.open ? localStorage.removeItem(key) : localStorage.setItem(key, "1"))} className="group">
      <summary className="mb-3 flex cursor-pointer list-none items-center gap-2 text-sm font-semibold uppercase tracking-wide text-neutral-400">
        <span className="transition-transform group-open:rotate-90">▸</span>{summary}
      </summary>
      {children}
    </details>
  );
}
