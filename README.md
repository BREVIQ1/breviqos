# BreviqOS

A production-grade consulting firm operations platform. Replaces spreadsheets and disconnected tools with a unified system for project management, time tracking, OKRs, and finance.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Docker Compose                        │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  PostgreSQL  │  │   Backend    │  │   Frontend   │  │
│  │  (port 5432) │◄─│  Node/Express│◄─│  React/Nginx │  │
│  │             │  │  (port 4000) │  │  (port 3000) │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
```

## Features

- **Role-Based Access**: PARTNER, PROJECT_MANAGER, CONSULTANT, FINANCE_ADMIN, CLIENT
- **Project Management**: Agile sprints, Kanban board (drag-and-drop), backlog, epics, burndown charts
- **Task Tracking**: Story points, priorities, Fibonacci scale, Definition of Done
- **Time Logging**: Weekly timesheet, live timer, billable/non-billable, approval workflow
- **OKRs**: Company, team, and individual goals with key result tracking
- **Finance**: Budgets, expenses, invoicing, profitability reports, utilization metrics
- **Security**: JWT with refresh token rotation, bcrypt, rate limiting, audit log
- **Client Portal**: Read-only external view for clients (sanitised, no internal data)

## Prerequisites

- Docker 20+ and Docker Compose v2+
- OR: Node.js 20+, PostgreSQL 15+

## Quick Start (Docker)

```bash
git clone <repo>
cd breviqos
cp .env.example .env
# Edit .env and set strong JWT_SECRET and JWT_REFRESH_SECRET
docker-compose up --build
```

App will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- API Health: http://localhost:4000/health

## Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Partner | admin@breviq.ai | Password123! |
| Project Manager | pm@breviq.ai | Password123! |
| Consultant | patterns@breviq.ai | Password123! |
| Consultant | prom@breviq.ai | Password123! |
| Finance Admin | finance@breviq.ai | Password123! |
| Client | client@breviq.ai | Password123! |

**Change all passwords immediately in production.**

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_USER` | PostgreSQL username | `breviqos` |
| `DB_PASSWORD` | PostgreSQL password | `breviqos_secret` |
| `DB_NAME` | Database name | `breviqos` |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | — |
| `JWT_REFRESH_SECRET` | Refresh token secret (min 32 chars) | — |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:3000` |
| `PORT` | Backend port | `4000` |
| `REACT_APP_API_URL` | Backend URL for frontend | `http://localhost:4000` |

## Development (without Docker)

```bash
# Start PostgreSQL locally, then:

# Backend
cd backend
npm install
cp ../.env.example .env
# Edit .env with your local DB settings
npm run dev

# Frontend (new terminal)
cd frontend
npm install
REACT_APP_API_URL=http://localhost:4000 npm start
```

## Creating a New User

Only a PARTNER role user can create new users. Either:

**Via UI**: Log in as a PARTNER → People → Invite User

**Via API**:
```bash
curl -X POST http://localhost:4000/api/v1/users \
  -H "Authorization: Bearer <partner_token>" \
  -H "Content-Type: application/json" \
  -d '{"email":"new@example.com","password":"SecurePass1!","firstName":"Jane","lastName":"Doe","role":"CONSULTANT"}'
```

## Folder Structure

```
breviqos/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── src/
│   │   ├── config/         # DB pool, JWT helpers
│   │   ├── middleware/     # Auth, authorize, validate, audit, errors
│   │   ├── routes/         # Express routers
│   │   ├── controllers/    # Business logic
│   │   ├── models/         # DB helpers (notifications)
│   │   └── db/
│   │       ├── schema.sql  # Full DB schema
│   │       └── seed.sql    # Demo data (dynamic dates)
│   └── tests/
└── frontend/
    └── src/
        ├── api/            # Axios API functions
        ├── store/          # Zustand state (auth, UI)
        ├── hooks/          # useAuth, useTimer, useNotifications
        ├── layouts/        # App, Public, Portal layouts
        ├── components/     # Reusable UI + feature components
        └── pages/          # Route-level page components
```

## Database Backup

```bash
docker exec breviqos_db pg_dump -U breviqos breviqos > backup_$(date +%Y%m%d).sql
```

## Restore from Backup

```bash
docker exec -i breviqos_db psql -U breviqos breviqos < backup_20250101.sql
```

## Schema Migrations

Add new migration SQL files and run them directly:
```bash
docker exec -i breviqos_db psql -U breviqos breviqos < migration.sql
```

## API Documentation

All endpoints follow the pattern `GET/POST/PATCH/DELETE /api/v1/<resource>`.

Standard response envelope:
```json
{ "success": true, "data": {} }
{ "success": false, "error": { "code": "ERR_CODE", "message": "..." } }
```

Key endpoint groups:
- `/api/v1/auth` — login, refresh, logout, me
- `/api/v1/projects` — full project CRUD + members, stats, timeline
- `/api/v1/projects/:id/sprints` — sprint lifecycle (planned → active → completed)
- `/api/v1/projects/:id/epics` — epic CRUD
- `/api/v1/tasks` — task CRUD, status, comments, time logs
- `/api/v1/goals` — OKRs with key results
- `/api/v1/finance` — expenses, invoices, reports
- `/api/v1/notifications` — in-app notifications
- `/api/v1/activity` — audit trail

## Security Notes

- Access tokens expire in 15 minutes; refresh tokens in 7 days (rotated on each use)
- All refresh tokens are bcrypt-hashed in the database
- Rate limiting: 10 login attempts/minute
- All DB queries use parameterised statements (no SQL injection)
- CLIENT role users can only see their own client's data (enforced at query level)
- Audit log records every data mutation with old/new values
