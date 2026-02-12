import Shell from "../components/Shell";

const tabs = [
  { href: "/", label: "Timeline" },
  { href: "/incidents", label: "Incidents" },
  { href: "/backups", label: "Backups" }
];

export default async function Page() {
  return (
    <Shell
      title="Incidents"
      subtitle="Auto-detected issues (Docker die/oom/kill/unhealthy)"
      status="OK"
      statusTone="ok"
      tabs={tabs}
    >
      <div className="rounded-2xl border border-white/10 bg-black/20 p-6">
        <div className="text-sm text-white/70">
          Incidents list UI goes here (from your DB tables).
        </div>
      </div>
    </Shell>
  );
}
