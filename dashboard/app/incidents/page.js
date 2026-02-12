export const dynamic = "force-dynamic";

import { getIncidents } from "@/lib/incidents";

export default async function IncidentsPage() {
  const incidents = await getIncidents();

  return (
    <div>
      <h1>Incidents</h1>
      <pre>{JSON.stringify(incidents, null, 2)}</pre>
    </div>
  );
}
