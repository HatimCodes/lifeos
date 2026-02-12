import json
from datetime import datetime, timedelta, timezone

INCIDENT_EVENT_TYPES = {
    "docker.container.die",
    "docker.container.kill",
    "docker.container.oom",
    "docker.container.unhealthy",
}

OPEN_WINDOW = timedelta(minutes=5)
AUTO_CLOSE_AFTER = timedelta(minutes=10)


def is_incident_event(event):
    return (
        event["source"] == "docker"
        and event["type"] in INCIDENT_EVENT_TYPES
        and event.get("attrs", {}).get("name")
    )


def severity_for(event_type):
    if "oom" in event_type:
        return "critical"
    if "kill" in event_type:
        return "high"
    return "warning"


def find_open_incident(cur, key):
    cur.execute(
        """
        SELECT id, created_at
        FROM incidents
        WHERE key = %s AND status = 'open'
        ORDER BY created_at DESC
        LIMIT 1
        """,
        (key,),
    )
    return cur.fetchone()


def create_incident(cur, key, event):
    severity = severity_for(event["type"])
    title = f"{event['attrs']['name']} crashed"

    cur.execute(
        """
        INSERT INTO incidents (key, title, severity, status, created_at)
        VALUES (%s, %s, %s, 'open', NOW())
        RETURNING id
        """,
        (key, title, severity),
    )
    return cur.fetchone()[0]


def attach_event(cur, incident_id, event_id):
    cur.execute(
        """
        INSERT INTO incident_events (incident_id, event_id)
        VALUES (%s, %s)
        """,
        (incident_id, event_id),
    )


def close_stale_incidents(cur):
    cur.execute(
        """
        UPDATE incidents
        SET status = 'closed', closed_at = NOW()
        WHERE status = 'open'
        AND created_at < NOW() - INTERVAL '10 minutes'
        """
    )


def process_event(cur, event_row):
    event_id, ts, source, type_, title, body = event_row
    event = json.loads(body)

    if not is_incident_event(event):
        return

    container = event["attrs"]["name"]
    key = f"docker:{container}"

    open_inc = find_open_incident(cur, key)
    now = datetime.now(timezone.utc)

    if open_inc:
        inc_id, created_at = open_inc
        if now - created_at <= OPEN_WINDOW:
            attach_event(cur, inc_id, event_id)
            return

    inc_id = create_incident(cur, key, event)
    attach_event(cur, inc_id, event_id)
