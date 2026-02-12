export const dynamic = "force-dynamic";
export const revalidate = 0;

import { Pool } from "pg";

function getPool() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return new Pool({ connectionString: url });
}

export default async function Page({ searchParams }) {
  const q = (searchParams?.q || "").toString().trim();

  const pool = getPool();
  if (!pool) {
    return (
      <div style={{ fontFamily: "system-ui", padding: 20, maxWidth: 900, margin: "0 auto" }}>
        <h1 style={{ marginBottom: 8 }}>LIFE.OS</h1>
        <div style={{ opacity: 0.75 }}>
          Build-time render detected (DATABASE_URL not set). This page becomes live at runtime.
        </div>
      </div>
    );
  }

  const client = await pool.connect();
  try {
    let rows = [];
    if (q) {
      const res = await client.query(
        `SELECT id, ts, source, type, title, body
         FROM events
         WHERE title ILIKE $1 OR source ILIKE $1 OR type ILIKE $1 OR body::text ILIKE $1
         ORDER BY ts DESC
         LIMIT 120`,
        [`%${q}%`]
      );
      rows = res.rows;
    } else {
      const res = await client.query(
        `SELECT id, ts, source, type, title, body
         FROM events
         ORDER BY ts DESC
         LIMIT 200`
      );
      rows = res.rows;
    }

    return (
      <div style={{ fontFamily: "system-ui", padding: 20, maxWidth: 1000, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
          <div>
            <h1 style={{ marginBottom: 6 }}>LIFE.OS</h1>
            <div style={{ opacity: 0.7, marginBottom: 18 }}>
              Private timeline + search (Sprint 1)
            </div>
          </div>

          <a href="/incidents" style={{ color: "#fff", opacity: 0.9, textDecoration: "underline" }}>
            Incidents →
          </a>
        </div>

        <form style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          <input
            name="q"
            defaultValue={q}
            placeholder="Search events (title/source/type/body)…"
            style={{ flex: 1, padding: 10, borderRadius: 10, border: "1px solid #333" }}
          />
          <button style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #333" }}>
            Search
          </button>
        </form>

        <div style={{ display: "grid", gap: 10 }}>
          {rows.map((e) => (
            <div key={e.id} style={{ border: "1px solid #222", borderRadius: 14, padding: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <div>
                  <b>{e.title}</b>
                  <div style={{ fontSize: 12, opacity: 0.75 }}>
                    {e.source} • {e.type}
                  </div>
                </div>
                <div style={{ fontSize: 12, opacity: 0.75, whiteSpace: "nowrap" }}>
                  {new Date(e.ts).toLocaleString()}
                </div>
              </div>

              <pre style={{
                marginTop: 10, padding: 10, borderRadius: 12,
                background: "#0b0b0b", color: "#ddd", overflowX: "auto"
              }}>
{JSON.stringify(e.body, null, 2)}
              </pre>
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
