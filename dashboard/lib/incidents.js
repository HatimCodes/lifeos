import { pool } from "./db";

export async function getIncidents() {
  const res = await pool.query(`
    SELECT
      id,
      started_at,
      ended_at,
      severity,
      summary,
      metadata
    FROM incidents
    ORDER BY started_at DESC
    LIMIT 50
  `);

  return res.rows;
}
