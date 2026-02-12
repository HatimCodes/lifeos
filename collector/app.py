import os, time, json, threading, socket
import requests
import psycopg

# Docker events via docker.sock (no extra deps)
import http.client
import urllib.parse

DB = os.environ["DATABASE_URL"]
HOSTNAME = os.environ.get("HOSTNAME_LABEL", socket.gethostname())
SCRUTINY_URL = os.environ.get("SCRUTINY_URL", "")

DOCKER_SOCK = os.environ.get("DOCKER_SOCK", "/var/run/docker.sock")

# Incident tuning
INCIDENT_LOOKBACK_SECONDS = int(os.environ.get("INCIDENT_LOOKBACK_SECONDS", "300"))  # 5 min before
INCIDENT_LOOKAHEAD_SECONDS = int(os.environ.get("INCIDENT_LOOKAHEAD_SECONDS", "60")) # 1 min after
INCIDENT_MERGE_SECONDS = int(os.environ.get("INCIDENT_MERGE_SECONDS", "600"))        # merge same container 10 min


def db_init(conn):
    conn.execute("""
    CREATE TABLE IF NOT EXISTS events (
      id BIGSERIAL PRIMARY KEY,
      ts TIMESTAMPTZ NOT NULL DEFAULT now(),
      source TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body JSONB NOT NULL DEFAULT '{}'::jsonb
    );
    """)

    conn.execute("""
    CREATE TABLE IF NOT EXISTS incidents (
      id BIGSERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      status TEXT NOT NULL DEFAULT 'open',     -- open|closed
      severity TEXT NOT NULL DEFAULT 'warning',-- info|warning|critical
      title TEXT NOT NULL,
      key TEXT NOT NULL,                      -- grouping key (e.g., docker:jellyfin)
      start_ts TIMESTAMPTZ NOT NULL DEFAULT now(),
      end_ts TIMESTAMPTZ
    );
    """)

    conn.execute("""
    CREATE TABLE IF NOT EXISTS incident_events (
      incident_id BIGINT NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
      event_id BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      PRIMARY KEY (incident_id, event_id)
    );
    """)
    conn.commit()


def add_event(conn, source, typ, title, body):
    row = conn.execute(
        "INSERT INTO events (source, type, title, body) VALUES (%s,%s,%s,%s) RETURNING id, ts",
        (source, typ, title, json.dumps(body)),
    ).fetchone()
    conn.commit()
    return int(row[0]), row[1]


def link_event_to_incident(conn, incident_id: int, event_id: int):
    conn.execute(
        "INSERT INTO incident_events (incident_id, event_id) VALUES (%s,%s) ON CONFLICT DO NOTHING",
        (incident_id, event_id),
    )
    conn.commit()


def attach_context_events(conn, incident_id: int, center_ts, window_before: int, window_after: int):
    # Attach surrounding events in a time window
    rows = conn.execute(
        """
        SELECT id FROM events
        WHERE ts BETWEEN (%s::timestamptz - (%s || ' seconds')::interval)
                    AND (%s::timestamptz + (%s || ' seconds')::interval)
        ORDER BY ts ASC
        """,
        (center_ts, window_before, center_ts, window_after),
    ).fetchall()

    for (eid,) in rows:
        link_event_to_incident(conn, incident_id, int(eid))


def find_or_create_incident(conn, key: str, title: str, severity: str, start_ts) -> int:
    # If a recent incident with same key exists, reuse it (merge)
    row = conn.execute(
        """
        SELECT id, start_ts FROM incidents
        WHERE key=%s
          AND status='open'
          AND start_ts >= (now() - (%s || ' seconds')::interval)
        ORDER BY start_ts DESC
        LIMIT 1
        """,
        (key, INCIDENT_MERGE_SECONDS),
    ).fetchone()

    if row:
        return int(row[0])

    row2 = conn.execute(
        """
        INSERT INTO incidents (title, key, severity, start_ts)
        VALUES (%s, %s, %s, %s)
        RETURNING id
        """,
        (title, key, severity, start_ts),
    ).fetchone()
    conn.commit()
    return int(row2[0])


def open_incident_from_event(conn, key: str, title: str, severity: str, event_id: int, event_ts):
    incident_id = find_or_create_incident(conn, key, title, severity, event_ts)
    link_event_to_incident(conn, incident_id, event_id)
    attach_context_events(conn, incident_id, event_ts, INCIDENT_LOOKBACK_SECONDS, INCIDENT_LOOKAHEAD_SECONDS)


def poll_scrutiny(conn):
    if not SCRUTINY_URL:
        return
    try:
        r = requests.get(f"{SCRUTINY_URL}/api/health", timeout=5)
        add_event(conn, "scrutiny", "healthcheck", "Scrutiny health ping", {"status_code": r.status_code})
    except Exception as e:
        add_event(conn, "scrutiny", "error", "Scrutiny unreachable", {"error": str(e)})


def heartbeat(conn):
    add_event(conn, "lifeos", "heartbeat", "Collector heartbeat", {"hostname": HOSTNAME})


# ---------- Docker events ----------
def docker_events_stream(on_event):
    class UnixHTTPConnection(http.client.HTTPConnection):
        def __init__(self, unix_socket_path):
            super().__init__("localhost")
            self.unix_socket_path = unix_socket_path

        def connect(self):
            self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
            self.sock.connect(self.unix_socket_path)

    conn = UnixHTTPConnection(DOCKER_SOCK)

    # container events + health changes
    filters = {
        "type": ["container"],
        "event": ["start", "stop", "die", "restart", "kill", "oom", "health_status"]
    }
    query = urllib.parse.urlencode({"filters": json.dumps(filters)})

    conn.request("GET", f"/events?{query}")
    resp = conn.getresponse()
    if resp.status != 200:
        raise RuntimeError(f"Docker events stream failed HTTP {resp.status} {resp.reason}")

    buf = b""
    while True:
        chunk = resp.read(1024)
        if not chunk:
            raise RuntimeError("Docker events stream ended")
        buf += chunk
        while b"\n" in buf:
            line, buf = buf.split(b"\n", 1)
            line = line.strip()
            if not line:
                continue
            try:
                ev = json.loads(line.decode("utf-8", errors="replace"))
                on_event(ev)
            except Exception:
                pass


def _to_int(x):
    try:
        if x is None:
            return None
        return int(str(x).strip())
    except Exception:
        return None


def handle_docker_event(conn, ev):
    action = ev.get("Action", "")
    actor = ev.get("Actor", {}) or {}
    attrs = actor.get("Attributes", {}) or {}

    cname = attrs.get("name") or (ev.get("id", "")[:12] if ev.get("id") else "unknown")
    image = attrs.get("image")
    exit_code = _to_int(attrs.get("exitCode") or attrs.get("exit_code"))
    health = attrs.get("health_status") or attrs.get("healthStatus")

    typ = f"docker.container.{action}"
    title = f"Docker: {cname} → {action}"
    body = {
        "container": cname,
        "action": action,
        "image": image,
        "id": ev.get("id"),
        "time": ev.get("time"),
        "timeNano": ev.get("timeNano"),
        "exit_code": exit_code,
        "health": health,
        "attrs": attrs,
    }

    event_id, event_ts = add_event(conn, "docker", typ, title, body)

    # ---- Incident Mode triggers ----
    # Critical: OOM / kill / die with non-zero exit
    if action in ("oom", "kill"):
        open_incident_from_event(
            conn,
            key=f"docker:{cname}",
            title=f"Incident: {cname} {action.upper()}",
            severity="critical",
            event_id=event_id,
            event_ts=event_ts,
        )

    if action == "die":
        # die with non-zero exit code => incident
        if exit_code is not None and exit_code != 0:
            open_incident_from_event(
                conn,
                key=f"docker:{cname}",
                title=f"Incident: {cname} exited with {exit_code}",
                severity="warning" if exit_code in (1, 2) else "critical",
                event_id=event_id,
                event_ts=event_ts,
            )

    # Healthcheck: unhealthy => incident
    if action == "health_status":
        # Docker uses events like "health_status: unhealthy" in Action sometimes.
        # attrs may include health_status too.
        if (health and str(health).lower() == "unhealthy") or ("unhealthy" in str(action).lower()):
            open_incident_from_event(
                conn,
                key=f"docker:{cname}",
                title=f"Incident: {cname} became UNHEALTHY",
                severity="warning",
                event_id=event_id,
                event_ts=event_ts,
            )


def docker_events_worker():
    with psycopg.connect(DB) as conn:
        db_init(conn)
        add_event(conn, "docker", "docker.stream", "Docker events stream started", {"hostname": HOSTNAME})

        while True:
            try:
                docker_events_stream(lambda ev: handle_docker_event(conn, ev))
            except Exception as e:
                add_event(conn, "docker", "docker.stream_error", "Docker events stream error", {"error": str(e)})
                time.sleep(3)


def main():
    t = threading.Thread(target=docker_events_worker, daemon=True)
    t.start()

    with psycopg.connect(DB) as conn:
        db_init(conn)
        add_event(conn, "lifeos", "boot", "LIFE.OS collector started", {"hostname": HOSTNAME})

        hb = 0
        sc = 0
        while True:
            now = time.time()
            if now - hb > 300:
                heartbeat(conn)
                hb = now
            if now - sc > 1800:
                poll_scrutiny(conn)
                sc = now
            time.sleep(2)


if __name__ == "__main__":
    main()
