from incident_engine import process_event, close_stale_incidents
process_event(cur, event_row)
close_stale_incidents(cur)
