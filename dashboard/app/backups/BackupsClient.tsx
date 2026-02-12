"use client";

// /mnt/storage/lifeos/dashboard/app/backups/BackupsClient.tsx
import React, { useEffect, useMemo, useState } from "react";

type JobStatus = "running" | "success" | "error";
type JobType = "os" | "full";

type Job = {
  id: string;
  type: JobType;
  status: JobStatus;
  startedAt: number;
  endedAt: number | null;
  progress: number;
  step: number | null;
  totalSteps: number | null;
  message: string | null;
  name: string | null;
  file: string | null;
  targets: string[];
  exitCode: number | null;
};

function cx(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

async function apiGet<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-store" });
  const j = await r.json();
  return j;
}

async function apiPost<T>(url: string, body?: any): Promise<T> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : "{}",
  });
  const j = await r.json();
  if (!r.ok) {
    // surface backend error
    throw new Error(j?.error || `Request failed (${r.status})`);
  }
  return j;
}

export default function BackupsClient() {
  const [targets, setTargets] = useState<string[]>([]);
  const [selectedTargets, setSelectedTargets] = useState<Record<string, boolean>>({});
  const [job, setJob] = useState<Job | null>(null);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [uiStatus, setUiStatus] = useState<"idle" | "running" | "success" | "error">("idle");
  const [uiMessage, setUiMessage] = useState<string>("—");

  const selectedList = useMemo(
    () => Object.entries(selectedTargets).filter(([, v]) => v).map(([k]) => k),
    [selectedTargets]
  );

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const t = await apiGet<{ ok: boolean; targets: string[] }>("/api/backup/targets");
        if (!mounted) return;
        setTargets(t.targets || []);
        // default-select /host/mnt/storage if exists
        const defaults: Record<string, boolean> = {};
        for (const x of t.targets || []) defaults[x] = false;
        if (t.targets?.includes("/host/mnt/storage")) defaults["/host/mnt/storage"] = true;
        setSelectedTargets(defaults);
      } catch {
        // ignore
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    async function tick() {
      try {
        const s = await apiGet<{ ok: boolean; job: Job | null }>("/api/backup/status");
        if (!alive) return;

        setJob(s.job || null);

        // Pull logs for current job
        if (s.job?.id) {
          const l = await apiGet<{ ok: boolean; lines: string[] }>("/api/backup/log?tail=200");
          if (!alive) return;
          setLogLines(l.lines || []);
        } else {
          setLogLines([]);
        }

        if (s.job?.status === "running") {
          setUiStatus("running");
          setUiMessage(s.job.message || "Running…");
        } else if (s.job?.status === "success") {
          setUiStatus("success");
          setUiMessage("Backup finished ✅");
        } else if (s.job?.status === "error") {
          setUiStatus("error");
          setUiMessage("Backup failed ❌");
        } else {
          setUiStatus("idle");
          setUiMessage("—");
        }
      } catch (e: any) {
        if (!alive) return;
        setUiStatus("error");
        setUiMessage(e?.message || "Failed to load status");
      }
    }

    const id = setInterval(tick, 1200);
    tick();

    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const disabled = uiStatus === "running";

  async function runOsBackup() {
    try {
      setUiStatus("running");
      setUiMessage("Starting OS backup…");
      await apiPost("/api/backup/os");
      // status poller will pick it up
    } catch (e: any) {
      setUiStatus("error");
      setUiMessage(e?.message || "OS backup failed");
    }
  }

  async function runFullBackup() {
    try {
      setUiStatus("running");
      setUiMessage("Starting full backup…");
      await apiPost("/api/backup/full", { targets: selectedList });
    } catch (e: any) {
      setUiStatus("error");
      setUiMessage(e?.message || "Full backup failed");
    }
  }

  function toggleTarget(t: string) {
    setSelectedTargets((prev) => ({ ...prev, [t]: !prev[t] }));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm text-white/70">
          Status:{" "}
          <span
            className={cx(
              "font-medium",
              uiStatus === "running" && "text-amber-300",
              uiStatus === "success" && "text-emerald-300",
              uiStatus === "error" && "text-rose-300",
              uiStatus === "idle" && "text-white/70"
            )}
          >
            {uiStatus}
          </span>
          <span className="ml-2 text-white/60">{uiMessage}</span>
        </div>

        {job?.file ? (
          <div className="text-xs text-white/60">
            Output: <span className="text-white/80">{job.file}</span>
          </div>
        ) : null}
      </div>

      {/* Progress bar */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-white/80">
            Progress{" "}
            {job?.status === "running" ? (
              <span className="text-white/60">
                {job.progress}% {job.message ? `— ${job.message}` : ""}
              </span>
            ) : (
              <span className="text-white/60">{job ? `${job.progress}%` : "—"}</span>
            )}
          </div>
          <div className="text-xs text-white/50">{job?.id || ""}</div>
        </div>

        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-black/30">
          <div
            className="h-3 rounded-full bg-white/30"
            style={{ width: `${job?.progress ?? 0}%` }}
          />
        </div>
      </div>

      {/* Create backup */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-base font-semibold text-white">Create backup</div>
          <div className="text-sm text-white/60">Status: {uiStatus}</div>
        </div>

        {/* Full backup targets */}
        <div className="mb-4 rounded-xl border border-white/10 bg-black/20 p-3">
          <div className="text-sm font-medium text-white/80">Full backup targets</div>
          <div className="mt-2 text-xs text-white/60">
            Select what to include. If you select <code className="text-white/80">/host/mnt</code> you’ll grab everything under mounts.
          </div>

          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {targets.length === 0 ? (
              <div className="text-sm text-white/50">No targets detected (still OK — you can run full backup anyway).</div>
            ) : (
              targets.map((t) => (
                <label key={t} className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={!!selectedTargets[t]}
                    onChange={() => toggleTarget(t)}
                    disabled={disabled}
                  />
                  <span className="text-sm text-white/80">{t}</span>
                </label>
              ))
            )}
          </div>

          <div className="mt-2 text-xs text-white/50">
            Selected: {selectedList.length ? selectedList.join(", ") : "(none → defaults to /host/mnt/storage)"}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <button
            className={cx(
              "rounded-xl border px-4 py-3 text-sm font-semibold transition",
              disabled ? "border-white/10 bg-white/5 text-white/40" : "border-white/15 bg-white/10 text-white hover:bg-white/15"
            )}
            disabled={disabled}
            onClick={runOsBackup}
            title="Backs up LIFEOS root only (configs/app data)"
          >
            OS-only backup
          </button>

          <button
            className={cx(
              "rounded-xl border px-4 py-3 text-sm font-semibold transition",
              disabled ? "border-rose-500/10 bg-rose-500/10 text-white/40" : "border-rose-400/30 bg-rose-500/15 text-white hover:bg-rose-500/20"
            )}
            disabled={disabled}
            onClick={runFullBackup}
            title="Backs up selected targets (disks/paths)"
          >
            Full backup
          </button>
        </div>
      </div>

      {/* Live log */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-base font-semibold text-white">Live log</div>
          <div className="text-xs text-white/50">Auto-refreshing</div>
        </div>

        <pre className="max-h-[320px] overflow-auto rounded-xl bg-black/40 p-3 text-xs text-white/75">
          {logLines.length ? logLines.join("\n") : "—"}
        </pre>

        <div className="mt-2 text-xs text-white/50">
          Tip: you can also run <code className="text-white/80">docker logs -f lifeos-backup</code>
        </div>
      </div>
    </div>
  );
}

