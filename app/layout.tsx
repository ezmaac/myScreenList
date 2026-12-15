import "./globals.css";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";

export const metadata: Metadata = { title: "My Screen List" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a0a0a" };

const ownerTabs = [["/", "My Shows"], ["/upcoming", "Upcoming"], ["/lists", "Lists"], ["/search", "Search"], ["/settings", "Settings"]];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Friends on a share link get read-only tabs under /s/<token> (the token itself is checked by each page).
  const token = (await headers()).get("x-share-token");
  const tabs = token ? ownerTabs.slice(0, 3).map(([h, l]) => [`/s/${token}${h === "/" ? "" : h}`, l]) : ownerTabs;
  return (
    <html lang="en">
      <body className="bg-neutral-950 text-neutral-100 antialiased">
        <main className="mx-auto max-w-5xl px-4 pt-4 pb-24">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 border-t border-neutral-800 bg-neutral-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto flex max-w-5xl">
            {tabs.map(([href, label]) => (
              <Link key={href} href={href} className="flex-1 py-4 text-center text-xs font-medium sm:text-sm text-neutral-300 hover:text-white">{label}</Link>
            ))}
          </div>
        </nav>
      </body>
    </html>
  );
}
