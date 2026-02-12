"use client";

import { usePathname } from "next/navigation";

const titleFor = (path: string) => {
  if (path === "/") return "Timeline";
  if (path.startsWith("/incidents")) return "Incidents";
  if (path.startsWith("/backups")) return "Backups";
  return "LIFE.OS";
};

export default function Topbar() {
  const path = usePathname();

  return (
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b0f19]/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div>
          <div className="text-lg font-semibold">{titleFor(path)}</div>
          <div className="text-xs text-zinc-400">localhost / LAN only</div>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-300">
            Status: <span className="text-emerald-300">OK</span>
          </div>
        </div>
      </div>
    </header>
  );
}
