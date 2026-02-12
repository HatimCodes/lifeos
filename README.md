# LIFE.OS (Homelab Control Plane)

A self-hosted LAN-first “control plane” for a personal homelab: a Next.js dashboard + services for monitoring, incidents, and backups.

> Status: WIP (actively evolving)

## What it does

- **Dashboard (Next.js)**: single UI for homelab operations
- **Collector**: gathers system/service signals (extensible)
- **Backup service**: triggers OS-only and full backups to a chosen storage path
- **Postgres**: persistence for events/incidents (optional depending on your build)
- **Meilisearch**: fast search for events/logs (optional)
- **n8n**: automation workflows (optional)

## Key features

- LAN-first (designed to run on a local server)
- Docker-based, modular services
- Backup workflows (OS-only vs full)
- Extensible event pipeline (collector → DB → UI)

## Architecture (high-level)

- **dashboard** calls **Next.js API routes**
- API routes proxy to internal services like **lifeos-backup**
- **collector** writes events to Postgres
- **dashboard** reads events and renders timeline/incidents

See: `docs/architecture.md`

## Requirements

- Linux host
- Docker + Docker Compose
- Storage mount for backups (example: `/mnt/storage/backup`)

## Quick start

1) Clone:
```bash
git clone
cd lifeos

