export const dynamic = "force-dynamic";
export const revalidate = 0;

import { Pool } from "pg";

function getPool() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return new Pool({ connectionString: url });
}

export default async function IncidentsPage() {
  // During docker build, DATABASE_URL is not set → avoid crashing build
  const pool = getPool();
  if (!pool) {
    return (
      <div style={{ fontFamily: "system-ui", padding: 20, maxWidth: 900, margin: "0 auto" }}>
        <h1 style={{ marginBottom: 8 }}>Incidents</h1>
        <div style={{ opacity: 0.75 }}>
          Build-time render detected (DATABASE_URL not set). This page becomes live at runtime.
        </div>
        <a href="/" style={{ display: "inline-block", marginTop: 16, textDecoration: "underline" }}>
          ← Back to Timeline
        </a>
      </div>
    );
  }

  const client = await pool.connect();
  try {
    const incidentsRes = await client.query(
      `SELECT id, created_at, status, severity, title, key, start_ts, end_ts
       FROM incidents
       ORDER BY created_at DESC
       LIMIT 50`
    );

    const incidents = incidentsRes.rows;

    // For each incident, pull related events
    const out = [];
    for (const inc of incidents) {
      const evRes = await client.query(
        `SELECT e.id, e.ts, e.source, e.type, e.title
         FROM incident_events ie
         JOIN events e ON e.id = ie.event_id
         WHERE ie.incident_id = $1
         ORDER BY e.ts ASC
         LIMIT 120`,
        [inc.id]
      );
      out.push({ incident: inc, events: evRes.rows });
    }

    return (
      <div style={{ fontFamily: "system-ui", padding: 20, maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
          <div>
            <h1 style={{ marginBottom: 6 }}>Incidents</h1>
            <div style={{ opacity: 0.7, marginBottom: 18 }}>
              Auto-detected issues (Docker die/oom/kill/unhealthy)
            </div>
          </div>

          <a href="/" style={{ color: "#fff", opacity: 0.9, textDecoration: "underline" }}>
            ← Back to Timeline
          </a>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          {out.map(({ incident, events }) => (
            <div key={incident.id} style={{ border: "1px solid #222", borderRadius: 16, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <div>
                  <b>{incident.title}</b>
                  <div style={{ fontSize: 12, opacity: 0.75 }}>
                    {String(incident.severity || "warning").toUpperCase()} •{" "}
                    {String(incident.status || "open").toUpperCase()} • {incident.key}
                  </div>
                </div>
                <div style={{ fontSize: 12, opacity: 0.75, whiteSpace: "nowrap" }}>
                  {new Date(incident.created_at).toLocaleString()}
                </div>
              </div>

              <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
                {events.map((e) => (
                  <div key={e.id} style={{ padding: 10, borderRadius: 12, border: "1px solid #1b1b1b" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{e.title}</div>
                        <div style={{ fontSize: 12, opacity: 0.7 }}>
                          {e.source} • {e.type}
                        </div>
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.7, whiteSpace: "nowrap" }}>
                        {new Date(e.ts).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  } finally {
    client.release();
    await pool.end();
  }
}
