# BreviqOS — Deployment Guide

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start (Docker — recommended)](#quick-start-docker)
3. [Production Checklist](#production-checklist)
4. [Environment Variables](#environment-variables)
5. [Cloud Deployment](#cloud-deployment)
   - [DigitalOcean App Platform](#digitalocean-app-platform)
   - [AWS EC2 / VPS](#aws-ec2--vps)
   - [Railway](#railway)
6. [Database Management](#database-management)
7. [Updating / Rolling Deploys](#updating--rolling-deploys)
8. [Monitoring & Health](#monitoring--health)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Docker | 20+ | `docker --version` |
| Docker Compose | v2+ | `docker compose version` |
| Git | any | |

For non-Docker deploys: **Node.js 20+** and **PostgreSQL 15+**.

---

## Quick Start (Docker)

```bash
# 1. Clone the repo
git clone https://github.com/BREVIQ1/breviqos.git
cd breviqos

# 2. Create your env file
cp .env.example .env

# 3. Set STRONG secrets (minimum 32 chars each)
#    Edit .env and replace the placeholder values:
#    JWT_SECRET=<generate with: openssl rand -hex 32>
#    JWT_REFRESH_SECRET=<generate with: openssl rand -hex 32>
#    DB_PASSWORD=<strong random password>

# 4. Build and start
docker compose up --build -d

# 5. Verify
curl http://localhost:4000/health   # → {"status":"ok"}
# Open http://localhost:3000
```

To stop:
```bash
docker compose down
```

To view logs:
```bash
docker compose logs -f backend
docker compose logs -f frontend
```

---

## Production Checklist

Before going live, complete **every** item below:

- [ ] Set `JWT_SECRET` to a random 64-char hex string (`openssl rand -hex 32`)
- [ ] Set `JWT_REFRESH_SECRET` to a different random 64-char hex string
- [ ] Set `DB_PASSWORD` to a strong unique password
- [ ] Set `FRONTEND_URL` to your real domain (e.g. `https://app.breviq.ai`)
- [ ] Set `REACT_APP_API_URL` to your API domain (e.g. `https://api.breviq.ai`)
- [ ] Change **all** default seed passwords via the UI (Settings → Change Password)
- [ ] Enable HTTPS (terminate TLS at a load balancer or nginx reverse proxy)
- [ ] Set `NODE_ENV=production` in the backend environment
- [ ] Set `secure: true` cookie flag — happens automatically when `NODE_ENV=production`
- [ ] Set up automated database backups (see [Database Management](#database-management))
- [ ] Configure log aggregation (Datadog, Logtail, or similar)
- [ ] Restrict PostgreSQL port 5432 from public access

---

## Environment Variables

Create `.env` from `.env.example`. All variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `DB_USER` | yes | PostgreSQL username |
| `DB_PASSWORD` | yes | PostgreSQL password — use a strong random value |
| `DB_NAME` | yes | Database name |
| `DB_HOST` | yes | Database hostname (`postgres` inside Docker) |
| `DB_PORT` | yes | PostgreSQL port (default `5432`) |
| `JWT_SECRET` | yes | Access token signing secret — **min 32 chars** |
| `JWT_REFRESH_SECRET` | yes | Refresh token signing secret — **min 32 chars, different from above** |
| `FRONTEND_URL` | yes | CORS allowed origin (e.g. `https://app.breviq.ai`) |
| `PORT` | no | Backend port (default `4000`) |
| `REACT_APP_API_URL` | yes | Backend URL visible to the browser |
| `NODE_ENV` | yes | `production` in production, `development` locally |

Generate strong secrets:
```bash
openssl rand -hex 32   # run twice, use each output for JWT_SECRET and JWT_REFRESH_SECRET
```

---

## Cloud Deployment

### DigitalOcean App Platform

1. Push the repo to GitHub (`BREVIQ1/breviqos`).
2. In DigitalOcean, create a new **App** → select the repo.
3. Add three components: **PostgreSQL** (managed DB), **Backend** (Dockerfile in `backend/`), **Frontend** (Dockerfile in `frontend/`).
4. Set all env vars from the table above. For `DB_HOST`, use the managed DB hostname.
5. Deploy. DigitalOcean handles HTTPS automatically.

### AWS EC2 / VPS

```bash
# On the server (Ubuntu 22.04+)
sudo apt update && sudo apt install -y docker.io docker-compose-plugin git
sudo systemctl enable --now docker

git clone https://github.com/BREVIQ1/breviqos.git
cd breviqos
cp .env.example .env
# Edit .env with production values

docker compose up --build -d
```

Put Nginx in front for HTTPS:
```nginx
server {
    listen 443 ssl;
    server_name app.breviq.ai;

    ssl_certificate     /etc/letsencrypt/live/app.breviq.ai/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.breviq.ai/privkey.pem;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

Obtain a certificate with Certbot:
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d app.breviq.ai
```

### Railway

1. Fork / push the repo to GitHub.
2. Create a new Railway project → **Deploy from GitHub repo**.
3. Add a **PostgreSQL** plugin. Railway injects `DATABASE_URL` automatically.
4. Update `backend/src/config/database.js` to also accept `DATABASE_URL` if you want native Railway support.
5. Set all other env vars in the Railway dashboard.
6. Railway auto-generates HTTPS domains.

---

## Database Management

### Backup

```bash
# One-off backup
docker exec breviqos_db pg_dump -U breviqos breviqos > backup_$(date +%Y%m%d_%H%M).sql

# Automated daily backup via cron (add to crontab with crontab -e)
0 3 * * * docker exec breviqos_db pg_dump -U breviqos breviqos > /backups/breviqos_$(date +\%Y\%m\%d).sql
```

### Restore

```bash
docker exec -i breviqos_db psql -U breviqos breviqos < backup_20250101.sql
```

### Run a Migration

```bash
docker exec -i breviqos_db psql -U breviqos breviqos < migration.sql
```

---

## Updating / Rolling Deploys

```bash
git pull origin main

# Rebuild and restart with zero downtime (Docker Compose)
docker compose up --build -d --no-deps backend
docker compose up --build -d --no-deps frontend
```

If the schema changed, run the migration SQL before restarting the backend.

---

## Monitoring & Health

| Endpoint | Expected response |
|----------|-------------------|
| `GET /health` | `{"status":"ok"}` |

Set up an uptime monitor (UptimeRobot, Better Uptime) pointing at `https://api.yourdomain.com/health`.

View real-time logs:
```bash
docker compose logs -f          # all services
docker compose logs -f backend  # backend only
```

---

## Troubleshooting

**Backend exits immediately on startup**
- Check `docker compose logs backend` for the error.
- Most likely: DB not yet ready. The `depends_on: condition: service_healthy` should handle this, but if you're running without Docker Compose, start PostgreSQL first.

**Login returns 401 for correct credentials**
- The seed data sets passwords to `Password123!`. If you changed the DB, re-seed: `docker compose down -v && docker compose up --build -d`.

**Frontend shows "Network Error" when calling the API**
- Verify `REACT_APP_API_URL` matches the actual backend URL.
- Check CORS: `FRONTEND_URL` in the backend env must match the frontend's origin exactly (including protocol and port).

**Port already in use**
```bash
# Find what's using a port
lsof -i :3000
lsof -i :4000
```

**Database data persists between rebuilds**
- The `postgres_data` Docker volume persists data. To start fresh:
```bash
docker compose down -v   # -v removes volumes
docker compose up --build -d
```
