export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "green" | "yellow" | "red" | "blue" }) {
  const map = {
    neutral: "bg-white/10 text-zinc-200 ring-white/10",
    green: "bg-emerald-500/15 text-emerald-200 ring-emerald-400/20",
    yellow: "bg-yellow-500/15 text-yellow-200 ring-yellow-400/20",
    red: "bg-rose-500/15 text-rose-200 ring-rose-400/20",
    blue: "bg-sky-500/15 text-sky-200 ring-sky-400/20",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs ring-1 ${map[tone]}`}>
      {children}
    </span>
  );
}
