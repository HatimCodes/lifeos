import React from "react";
import Tabs, { Tab } from "./Tabs";

type Tone = "ok" | "warn" | "bad";

export default function Shell({
  title,
  subtitle,
  status = "OK",
  statusTone = "ok",
  right,
  tabs,
  children,
}: {
  title: string;
  subtitle?: string;
  status?: string;
  statusTone?: Tone;
  right?: React.ReactNode;
  tabs?: Tab[];
  children: React.ReactNode;
}) {
  const toneClass =
    statusTone === "ok"
      ? "text-emerald-300/90"
      : statusTone === "warn"
      ? "text-amber-300/90"
      : "text-rose-300/90";

  return (
    <div className="min-h-screen text-white">
      <div className="px-6 pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
              <span className="font-semibold">{title.slice(0, 1).toUpperCase()}</span>
            </div>

            <div>
              <h1 className="text-2xl font-semibold">{title}</h1>
              {subtitle ? <p className="text-white/60">{subtitle}</p> : null}
            </div>
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-3">
              {right ? right : null}
              <div className="text-sm">
                <span className="text-white/60">Status: </span>
                <span className={toneClass}>{status}</span>
              </div>
            </div>
          </div>
        </div>

        {tabs && tabs.length ? (
          <div className="mt-5">
            <Tabs tabs={tabs} />
          </div>
        ) : null}
      </div>

      <div className="px-6 py-6">{children}</div>

      <div className="px-6 pb-8 text-xs text-white/40">LIFE.OS • LAN only • sprint 1</div>
    </div>
  );
}

