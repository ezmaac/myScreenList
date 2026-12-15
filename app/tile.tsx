import Link from "next/link";
import { Submit } from "./submit";

export function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">{children}</div>;
}

export function Poster({ src, name }: { src: string | null; name: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-lg bg-neutral-800 object-cover" />
  ) : (
    <div className="flex aspect-[2/3] w-full items-center justify-center rounded-lg bg-neutral-800 p-2 text-center text-sm text-neutral-400">{name}</div>
  );
}

export function Tile({ href, poster, name, sub }: { href: string; poster: string | null; name: string; sub?: string }) {
  return (
    <Link href={href} className="block">
      <Poster src={poster} name={name} />
      <p className="mt-1 truncate text-sm font-medium">{name}</p>
      {sub && <p className="truncate text-xs text-neutral-400">{sub}</p>}
    </Link>
  );
}

// Network / streaming logo on a white chip (most logos are dark on transparent); falls back to the name.
export function NetworkLogo({ logo, name }: { logo: string | null; name: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (logo) return <img src={logo} alt={name ?? ""} title={name ?? ""} className="h-7 w-14 shrink-0 rounded bg-white object-contain p-1" />;
  return name ? <span className="max-w-20 shrink-0 truncate text-xs text-neutral-500">{name}</span> : null;
}

// "Date | A–Z" (+ extra) buttons. With `by`, the current choice is highlighted (My Shows); without, they're one-tap actions (lists).
export function SortToggle({ action, by, hidden = {}, label = "Sort:", extra = [] }:
  { action: (f: FormData) => Promise<void>; by?: string; hidden?: Record<string, string | number>; label?: string; extra?: string[][] }) {
  return (
    <form action={action} className="flex items-center gap-1 text-xs text-neutral-400">
      {label}
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {[["date", "Next date"], ...extra, ["title", "A–Z"]].map(([v, l]) => (
        <Submit key={v} name="by" value={v} className={`rounded-full px-3 py-1 ${by === v ? "bg-white text-black" : "border border-neutral-700 text-neutral-300"}`}>{l}</Submit>
      ))}
    </form>
  );
}
