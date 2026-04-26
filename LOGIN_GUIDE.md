# BreviqOS — Login Guide

## App URL

| Service | URL |
|---------|-----|
| **Frontend (App)** | http://localhost:3000 |
| **API** | http://localhost:4000 |
| **API Health** | http://localhost:4000/health |

---

## All Login Accounts

**Password for every account: `Password123!`**

### Partner (Full Access)
- **Email:** `admin@breviq.ai`
- **Access:** Everything — all projects, all finances, all team data, user management, firm-wide dashboards

### Project Manager
- **Email:** `pm@breviq.ai`
- **Access:** Projects they own, sprint/kanban management, team time approvals, project budgets

### Consultant — Patterns
- **Email:** `patterns@breviq.ai`
- **Access:** Assigned projects only, own tasks, own time logs, own OKRs

### Consultant — Prom
- **Email:** `prom@breviq.ai`
- **Access:** Assigned projects only, own tasks, own time logs, own OKRs

### Finance Admin
- **Email:** `finance@breviq.ai`
- **Access:** All project finances, invoices, expenses, profitability reports — no task/sprint data

### Client Portal (External)
- **Email:** `client@breviq.ai`
- **Login Page:** http://localhost:3000/client-login
- **Access:** Read-only view of their project — no internal notes, no costs, no employee data

---

## What Each Role Sees

```
admin@breviq.ai    → Dashboard with revenue, utilization, team stats
                     People directory, Finance module, All projects

pm@breviq.ai       → My projects, Kanban boards, Sprint management
                     Time approval queue, Team workload

patterns@breviq.ai → My tasks, Sprint board, Time logging, My OKRs
prom@breviq.ai     → My tasks, Sprint board, Time logging, My OKRs

finance@breviq.ai  → Invoices, Expenses, Profitability reports
                     No task boards or sprint data

client@breviq.ai   → /client-login → Portal view of project progress
                     Milestones, sanitised Kanban, shared files
```

---

## Quick Test via API

```bash
# Login and get token
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@breviq.ai","password":"Password123!"}'

# Use the token
curl http://localhost:4000/api/v1/projects \
  -H "Authorization: Bearer <token>"
```
