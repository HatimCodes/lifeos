import Link from "next/link";

export type Tab = {
  href: string;
  label: string;
  active?: boolean;
};

export function Tabs({ tabs }: { tabs: Tab[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={[
            "rounded-xl px-4 py-2 text-sm transition",
            "bg-white/5 hover:bg-white/10 border border-white/10",
            t.active ? "bg-white/10" : "",
          ].join(" ")}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

export default Tabs;

