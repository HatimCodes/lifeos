"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Timeline" },
  { href: "/incidents", label: "Incidents" },
  { href: "/backups", label: "Backups" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 border-r border-white/10 bg-gradient-to-b from-[#0b0f19] to-[#070a12] p-5 md:block">
      <div className="mb-8">
        <div className="text-2xl font-black tracking-tight">LIFE.OS</div>
        <div className="text-xs text-zinc-400">Private timeline • incidents • backups</div>
      </div>

      <nav className="space-y-1">
        {nav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm",
                active
                  ? "bg-white/10 text-white ring-1 ring-white/10"
                  : "text-zinc-300 hover:bg-white/5 hover:text-white",
              ].join(" ")}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm font-semibold">Incident Mode</div>
        <div className="mt-1 text-xs text-zinc-400">
          Auto-detect docker die/oom/kill/unhealthy and group into incidents.
        </div>
      </div>
    </aside>
  );
}
