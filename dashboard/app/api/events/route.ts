import { NextResponse } from "next/server";
import { Client } from "pg";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return NextResponse.json({ events: [], error: "DATABASE_URL not set" }, { status: 200 });

  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  try {
    const where = q
      ? `WHERE title ILIKE $1 OR source ILIKE $1 OR type ILIKE $1 OR body::text ILIKE $1`
      : "";
    const params = q ? [`%${q}%`] : [];

    const r = await client.query(
      `
      SELECT id::text, ts, source, type, title, body
      FROM events
      ${where}
      ORDER BY ts DESC
      LIMIT 100
      `,
      params
    );

    return NextResponse.json({ events: r.rows });
  } finally {
    await client.end();
  }
}
