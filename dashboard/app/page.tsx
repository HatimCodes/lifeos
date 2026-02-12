import Shell from "./components/Shell";

const tabs = [
  { href: "/", label: "Timeline" },
  { href: "/incidents", label: "Incidents" },
  { href: "/backups", label: "Backups" }
];

export default async function Page() {
  return (
    <Shell
      title="Timeline"
      subtitle="Your private event stream"
      status="OK"
      statusTone="ok"
      tabs={tabs}
      right={<div className="text-xs text-emerald-300/90">LAN-only mode</div>}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <input
            className="w-full rounded-2xl bg-black/20 border border-white/10 px-4 py-3 text-sm outline-none placeholder:text-white/40 focus:border-white/20"
            placeholder="Search events (title/source/type/body)..."
          />
          <button className="rounded-2xl border border-white/10 bg-white/10 px-5 py-3 text-sm hover:bg-white/15">
            Search
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/20 p-10 text-center">
          <div className="text-lg font-semibold">No events yet</div>
          <div className="mt-1 text-sm text-white/60">Or your search is too strict.</div>

          <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="font-medium">Tip</div>
              <div className="mt-1 text-sm text-white/60">Try “docker” or “start” to test filtering.</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="font-medium">Collector</div>
              <div className="mt-1 text-sm text-white/60">Ensure the collector container is running.</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="font-medium">Next</div>
              <div className="mt-1 text-sm text-white/60">Visit Incidents to see auto-grouped issues.</div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
