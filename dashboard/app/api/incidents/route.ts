import { NextResponse } from "next/server";
import { Client } from "pg";

export const runtime = "nodejs";

export async function GET() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return NextResponse.json({ incidents: [], error: "DATABASE_URL not set" }, { status: 200 });

  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  try {
    const r = await client.query(`
      SELECT
        id::text,
        opened_at,
        closed_at,
        severity,
        title,
        summary
      FROM incidents
      ORDER BY opened_at DESC
      LIMIT 100
    `);

    return NextResponse.json({ incidents: r.rows });
  } finally {
    await client.end();
  }
}
