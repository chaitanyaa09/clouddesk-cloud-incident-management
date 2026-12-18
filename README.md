# CloudDesk — Cloud Operations & Incident Management SaaS

CloudDesk is a full-stack MERN (MongoDB, Express.js, React, Node.js) cloud operations and incident management platform built for software engineering, DevOps, and technical support teams to log incidents, track service health, assign ownership, and maintain a chronological operational activity log.

---

## 1. Project Overview
- **Problem Solved:** Engineering teams often track production incidents across scattered chat threads and spreadsheets, losing visibility into ownership, priority, resolution notes, and historical status transitions.
- **Intended Users:** Software developers, DevOps engineers, cloud operations teams, technical support engineers, and engineering leads.
- **Main Use Cases:** Logging and triaging incidents, monitoring manually maintained service health, viewing team workload distribution, and auditing incident activity timelines.

---

## 2. Key Features
- **Dashboard & Analytics:** Real MongoDB-aggregated KPIs, 7-day UTC Created vs. Resolved trend chart, Priority & Status breakdowns, Service Health overview, Recent Activity feed, and a dismissible onboarding checklist.
- **Incident Management:** Full CRUD, atomic `INC-1001+` identifiers, priority (`critical`, `high`, `medium`, `low`), status (`open`, `investigating`, `resolved`), resolution notes, inline triage controls, server-side search/filters/sorting, removable filter chips, and pagination.
- **Activity Timelines:** Chronological audit log recording creation, status transitions, priority changes, assignments, updates, and resolutions.
- **Service Health:** Manually maintained operational status (`operational`, `degraded`, `partial_outage`, `major_outage`) with criticality tiers and active incident counts.
- **Team & Workload Overview:** Team directory showing active, resolved, and total assigned incidents with resolution progress bars and click-through incident modals.
- **Authentication & CSRF Protection:** Cookie-only JWT authentication (`httpOnly` cookie, no `localStorage` token exposure), `bcryptjs` password hashing, `Origin`/`Referer` + `X-Requested-With` CSRF protection, Zod validation, Helmet, CORS, and rate limiting.
- **Role-Based Access Control (RBAC):** Enforces `admin`, `engineer`, and `viewer` permissions on backend routes and ownership rules, with controlled one-time admin bootstrap.
- **Light, Dark & System Themes:** Intentionally designed light and dark surfaces with `localStorage` and profile persistence.

---

## 3. Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, Helmet, `cors`, `cookie-parser`, `morgan`, `express-rate-limit`
- **Database:** MongoDB / MongoDB Memory Server (local demo & isolated test suites)
- **Testing & Linting:** Jest, Supertest, `mongodb-memory-server`, Vitest, React Testing Library, ESLint

---

## 4. Screenshots

### Dashboard (Light Mode)
![CloudDesk Dashboard](docs/screenshots/01-dashboard.png)

### Incidents List & Filters
![CloudDesk Incidents](docs/screenshots/02-incidents.png)

### Incident Details & Activity Timeline
![CloudDesk Incident Detail](docs/screenshots/03-incident-detail.png)

### Service Health Overview
![CloudDesk Services](docs/screenshots/04-services.png)

### Team & Workload Overview
![CloudDesk Team](docs/screenshots/05-team.png)

### Dashboard (Dark Mode)
![CloudDesk Dark Mode](docs/screenshots/06-dark-mode.png)

---

## 5. Architecture & Workspace Model
- **Frontend -> Backend:** Axios (`client/src/services/api.js`) communicates with Express (`/api`) via the Vite dev proxy (`http://localhost:5173` -> `http://localhost:5000`) using `withCredentials: true` and `X-Requested-With: XMLHttpRequest`.
- **Backend Layers:** `routes/` -> `middleware/` (`protect`, `authorize`, `validate`, `csrfProtection`) -> `controllers/` -> `services/` -> `models/` (Mongoose schemas & indexes).
- **Database:** Five collections (`users`, `services`, `incidents`, `activities`, `counters`).
- See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/API.md](docs/API.md) for full details.

---

## 6. Local Installation & Startup

### Prerequisites
- Node.js 20+ and npm

### Install Dependencies
```powershell
# Backend
cd server
npm install
copy .env.example .env

# Frontend
cd ..\client
npm install
copy .env.example .env
```

### Start Backend & Frontend (Separate Terminals)
**Terminal 1 — Backend (`http://localhost:5000`):**
```powershell
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```powershell
cd client
npm run dev
```

---

## 7. Local Demo Database (`USE_IN_MEMORY_DB=true`)
To run CloudDesk locally without installing MongoDB Community Server or creating a MongoDB Atlas account, configure `server/.env`:
```env
NODE_ENV=development
PORT=5000
USE_IN_MEMORY_DB=true
CLIENT_URL=http://localhost:5173
```
- **How it works:** Starts `mongodb-memory-server` automatically in development mode.
- **Important Warning:** In-memory demo data is **not persistent** — all users, services, incidents, and activities disappear when the backend server stops.
- **Production Guard:** `USE_IN_MEMORY_DB=true` is strictly blocked when `NODE_ENV=production`.
- **Switching to Persistent Local MongoDB Later:** Install MongoDB Community Server on port `27017`, set `USE_IN_MEMORY_DB=false`, and set `MONGODB_URI=mongodb://127.0.0.1:27017/clouddesk` in `server/.env`. (CloudDesk never silently falls back to in-memory if a configured persistent connection fails.)

---

## 8. Environment Variables (Placeholders Only)
See [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example):
- `NODE_ENV` — `development` | `production` | `test`
- `PORT` — Backend port (`5000`)
- `USE_IN_MEMORY_DB` — `true` for ephemeral local demo mode, `false` for persistent MongoDB
- `MONGODB_URI` — MongoDB connection string (`mongodb://127.0.0.1:27017/clouddesk` or Atlas URI)
- `JWT_SECRET` — Strong random secret (>= 32 chars in production)
- `JWT_EXPIRES_IN` — Token lifetime (e.g. `7d`)
- `COOKIE_NAME` — Cookie name (`clouddesk_token`)
- `ADMIN_BOOTSTRAP_SECRET` — Optional one-time secret (>= 16 chars) for `POST /api/auth/bootstrap-admin`
- `CLIENT_URL` — Allowed frontend origin (`http://localhost:5173`)
- `VITE_API_URL` — Frontend API base path (`/api` in dev)

---

## 9. Testing & Verification
```powershell
# Backend integration & security tests (Jest + Supertest + isolated MongoDB Memory Server)
cd server
npm test
npm run lint

# Frontend unit/component tests (Vitest + React Testing Library)
cd client
npm test
npm run lint
npm run build
```
- **Observed Results:** Backend `23/23` tests passed (4 suites), Frontend `6/6` tests passed (2 files), `0` ESLint errors on both backend and frontend, and Vite production build succeeded. See [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

---

## 10. Code0 & Interview Documentation
- **Code0 Log:** See [docs/CODE0_LOG.md](docs/CODE0_LOG.md) *(pending genuine execution in VS Code with `frigga.code0`)*.
- **Interview Guide:** See [docs/INTERVIEW_GUIDE.md](docs/INTERVIEW_GUIDE.md).

---

## 11. Known Limitations
- **Shared Workspace:** Operates as a single shared workspace; there is no organization-level multi-tenant isolation.
- **Service Health:** Manually maintained operational status rather than automated external infrastructure probing.
- **Local Demo Mode:** In-memory database (`USE_IN_MEMORY_DB=true`) is not persistent across backend restarts.
- **Deployment:** Not yet deployed to production hosting (Render/Vercel configs are included as templates only).
- **Activity Log Lifecycle:** Activity entries cannot be edited directly, though deleting an incident (by reporter or admin) also removes its associated activity records.
