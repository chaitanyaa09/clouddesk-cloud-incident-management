# CloudDesk — Cloud Operations & Incident Management Platform

CloudDesk is a full-stack MERN (MongoDB, Express.js, React, Node.js) SaaS platform built for software engineering, DevOps, and cloud operations teams to log incidents, track service health, assign responsibilities, and maintain a chronological operational activity log.

---

## 1. Problem Statement
Small and medium engineering teams often track production incidents across scattered chat threads and spreadsheets, losing visibility into ownership, priority, resolution notes, and historical changes.

## 2. Solution
CloudDesk provides a unified incident command center with database-backed KPIs, 7-day UTC incident trends, role-based access control, manually maintained service health tracking, and a chronological activity timeline for every incident.

## 3. Key Features
- **Cookie-Only Authentication & CSRF Protection:** Registration, login, logout, persistent sessions via `httpOnly` JWT cookies (no `localStorage` token exposure), `bcryptjs` password hashing, `Origin`/`Referer` + `X-Requested-With` CSRF protection, Zod request validation, Helmet, CORS, and rate limiting.
- **Controlled Admin Bootstrap & RBAC:** Public registration always assigns `engineer`; initial `admin` setup uses `POST /api/auth/bootstrap-admin` with `ADMIN_BOOTSTRAP_SECRET` or `npm run seed`. Enforces `admin`, `engineer`, and `viewer` permissions on the backend.
- **Operations Dashboard:** Real MongoDB-aggregated KPIs, 7-day Created vs. Resolved trend chart, Priority & Status breakdowns, Service Health overview, Recent Activity feed, and a dismissible onboarding checklist.
- **Incident Management:** Full CRUD, atomic `INC-1001+` identifiers, priority (`critical`, `high`, `medium`, `low`), status (`open`, `investigating`, `resolved`), resolution notes, and inline triage controls.
- **Activity Timeline:** Chronological audit log recording creation, status transitions, priority changes, assignments, updates, and resolutions.
- **Search, Filters & Pagination:** Server-side search by title or `INC-` key, removable filter chips, sorting, and pagination.
- **Service Health & Team Directory:** Manually maintained service status (`operational`, `degraded`, `partial_outage`, `major_outage`) and team workload metrics.
- **Profile, Settings & Themes:** Update profile, change password, and switch between Light, Dark, and System themes.

## 4. Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, Helmet, `express-rate-limit`
- **Database:** MongoDB / MongoDB Atlas
- **Testing & Linting:** Jest, Supertest, `mongodb-memory-server`, Vitest, React Testing Library, ESLint

## 5. Architecture & Workspace Model
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full layered architecture, Mongoose schemas, RBAC matrix, and authentication/CSRF design.

> **Workspace Scope:** CloudDesk currently operates as a **single shared-workspace team platform** (not a multi-tenant organization-isolated SaaS).

## 6. Folder Structure
```text
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # Reusable UI primitives, grouped shell, incident modal
│   │   ├── contexts/       # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/          # Dashboard, Incidents, Detail, Services, Team, Settings, Auth
│   │   ├── services/       # Axios API client (withCredentials + CSRF header)
│   │   ├── tests/          # Vitest + RTL tests
│   │   └── utils/          # Formatting and class helpers
│   └── vercel.json
├── server/                 # Express + Mongoose backend
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── controllers/    # HTTP request handlers
│   │   ├── middleware/     # Cookie auth, CSRF, validation, rate limiting, error handling
│   │   ├── models/         # User, Incident, Service, Activity, Counter
│   │   ├── routes/         # REST API routes with RBAC
│   │   ├── services/       # Business logic & aggregations
│   │   ├── utils/          # ApiError, asyncHandler, seed script
│   │   └── validators/     # Zod schemas
│   └── tests/              # Jest + Supertest integration & security tests
├── docs/                   # Architecture, API, Test Report, Code0 Log, Interview Guide
└── render.yaml             # Render backend deployment config
```

## 7. API Documentation
See [docs/API.md](docs/API.md) for all endpoints, query parameters, and response envelopes.

## 8. Installation, Environment & Admin Bootstrap

### Prerequisites
- Node.js 20+ and npm
- MongoDB Atlas URI (or set `USE_IN_MEMORY_DB=true` in `server/.env` for local testing without a MongoDB server)

### Setup
```bash
# 1. Install backend dependencies
cd server
npm install
cp .env.example .env

# 2. Install frontend dependencies
cd ../client
npm install
cp .env.example .env
```

Edit `server/.env`:
- `MONGODB_URI`: Your MongoDB Atlas connection string (or `USE_IN_MEMORY_DB=true` for ephemeral local dev).
- `JWT_SECRET`: Strong random secret (>= 32 chars in production).
- `CLIENT_URL`: Comma-separated allowed frontend origins (e.g. `http://localhost:5173` or your Vercel URL).
- `ADMIN_BOOTSTRAP_SECRET`: Optional one-time secret (>= 16 chars) to enable `POST /api/auth/bootstrap-admin`. Never expose this in frontend code.

### Administrator Setup
1. **Via API (one-time):** Set `ADMIN_BOOTSTRAP_SECRET` in `server/.env` and send a `POST /api/auth/bootstrap-admin` request with `{ name, email, password, confirmPassword, bootstrapSecret }` and header `X-Requested-With: XMLHttpRequest`. Subsequent calls return `409`.
2. **Via Offline Seed:** Run `cd server && npm run seed` on an empty database.

## 9. Local Development
```bash
# Terminal 1 (Backend on http://localhost:5000)
cd server
npm run dev

# Terminal 2 (Frontend on http://localhost:5173)
cd client
npm run dev
```

## 10. Testing Instructions
```bash
# Backend integration & security tests (Jest + Supertest)
cd server
npm test
npm run lint

# Frontend unit/component tests (Vitest + RTL)
cd client
npm test
npm run lint
npm run build
```
See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for observed test results.

## 11. Deployment
- **Backend (Render):** Use `render.yaml` (`rootDir: server`, `buildCommand: npm install`, `startCommand: npm start`, health check `/api/health`). Configure `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and optionally `ADMIN_BOOTSTRAP_SECRET`.
- **Frontend (Vercel):** Deploy `client/` with `client/vercel.json` for SPA rewrites and set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.

## 12. Screenshots
*Pending capture:* Run the application locally (`npm run dev` in `server/` and `client/`) or open the deployed Vercel URL and add genuine screenshots (Dashboard Light/Dark, Incidents, Incident Detail Timeline, Services, Team, Mobile view) under `docs/screenshots/` before final submission.

## 13. Code0 Development Experience
See [docs/CODE0_LOG.md](docs/CODE0_LOG.md) for the Code0 (`frigga.code0`) activity log and prompts. *(Code0 remains pending user execution in VS Code.)*

## 14. Known Limitations & Future Improvements
- **Shared Workspace:** Currently operates as a single shared workspace rather than multi-tenant isolated organizations.
- **Service Health:** Manually maintained operational status rather than automated external infrastructure probing.
- **Activity Log Lifecycle:** Activity entries cannot be edited via API, but deleting an incident (by reporter or admin) also deletes its associated activities.
- **Live Links:** Add live Render/Vercel deployment URLs once deployed.

## 15. Interview Preparation
See [docs/INTERVIEW_GUIDE.md](docs/INTERVIEW_GUIDE.md) for a complete walkthrough of CloudDesk's implementation and sample interview Q&A.
