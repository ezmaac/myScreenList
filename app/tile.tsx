import Link from "next/link";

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
