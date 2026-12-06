"use client";
import { Clapperboard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const LINKS = [
  { href: "/templates", label: "Templates" },
  { href: "/skins", label: "Skin Lab" },
  { href: "/studio", label: "Studio" },
  { href: "/pricing", label: "Pricing" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-black tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg btn-primary"><Clapperboard size={16} /></span>
      <span className="text-lg">Mend<span className="text-brand2">.gg</span></span>
    </Link>
  );
}

export function Navbar() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-line glass-strong">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden gap-1 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={clsx("rounded-lg px-3 py-1.5 text-sm font-medium transition hover:bg-white/5", path.startsWith(l.href) ? "text-white bg-white/8" : "text-zinc-400")}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Link href="/studio" className="btn-primary rounded-lg px-4 py-1.5 text-sm font-semibold">Open Studio</Link>
      </div>
    </header>
  );
}
