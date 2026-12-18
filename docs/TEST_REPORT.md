# CloudDesk — Test Report

## 1. Automated Backend Tests (Jest + Supertest + MongoDB Memory Server)
- **Command:** `cd server && npm test`
- **Status:** **PASSED** (4 test suites, 23/23 tests passed)
- **Coverage:**
  - `tests/auth.test.js`: Public registration always assigns `engineer` (never `admin`), HTTP-only cookie issued without exposing JWT in JSON, controlled one-time `/api/auth/bootstrap-admin` (rejects invalid secret `403`, allows valid once `201`, rejects repeat `409`, prevents concurrent multi-admin creation), duplicate email `409`, mismatched `confirmPassword` `400`, cookie login/me/logout flow, invalid login `401`, unauthenticated `401`.
  - `tests/incidents.test.js`: Unauthenticated `401` guard, incident creation with atomic `INC-1001` key & `created` activity, search/status/priority filtering + pagination, status/priority/assignee updates & activity timeline logging, ownership `403` vs `200` on deletion, invalid ObjectId `400`.
  - `tests/servicesAndDashboard.test.js`: Service CRUD, dashboard overview & 7-day UTC analytics aggregation (`dailyTrend`), team member assigned incidents, profile update, and password change.
  - `tests/security.test.js`: Malformed/expired JWT cookie `401` rejection, CSRF rejection (missing `X-Requested-With` header `403`, disallowed `Origin` `403`, valid origin + header `201`), `viewer` role read-only enforcement (`200` on `GET`, `403` on all incident/service `POST`/`PATCH`/`DELETE`), mass-assignment prevention (`role: 'admin'` stripped), service deletion ownership `403` vs `200`, Helmet & CORS headers (`Access-Control-Allow-Credentials: true`), and category-only update activity logging.

## 2. Automated Frontend Tests (Vitest + React Testing Library)
- **Command:** `cd client && npm test`
- **Status:** **PASSED** (2 test files, 6/6 tests passed)
- **Coverage:**
  - `src/tests/auth.test.jsx`: Login empty-field validation, Register password-mismatch validation, `ProtectedRoute` redirect to `/login` when unauthenticated.
  - `src/tests/dashboardAndIncidents.test.jsx`: `DashboardPage` empty state & metrics rendering, `IncidentsPage` listing & backend filter query invocation, `ThemeContext` dark/light toggle and `localStorage` persistence.

## 3. Static Analysis & Production Build
- **Backend ESLint:** `cd server && npm run lint` — **PASSED** (0 errors, 0 warnings).
- **Frontend ESLint:** `cd client && npm run lint` — **PASSED** (0 errors, 0 warnings).
- **Production Bundle:** `cd client && npm run build` — **PASSED** (Vite production bundle built cleanly in 17.30s).

## 4. Local Browser Regression Verification
- **Environment:** Local Express API (`USE_IN_MEMORY_DB=true`, port 5000) + Vite dev server (port 5173).
- **Auth & Security Checks:**
  - Public registration assigned `role: "engineer"` (verified on `/settings`) with no token in the JSON response and no `Authorization` header on subsequent API calls.
  - Page reload persisted the session via the `httpOnly` cookie; logout cleared the session and redirected `/dashboard` to `/login`.
  - State-changing requests (`POST /api/services`, `POST /api/incidents`, `PATCH /api/incidents/:id`, `PATCH /api/users/profile`) succeeded (`200`/`201`) with `X-Requested-With: XMLHttpRequest`.
- **Multi-Viewport Responsive Checks (`1440x900`, `1280x800`, `1024x768`, `768x1024`, `375x812`):**
  - Zero horizontal overflow (`scrollWidth <= innerWidth`) across all pages.
  - Modal backdrop (`!m-0`) covered the full viewport with no top gap; mobile toast (`375x812`) rendered cleanly with 16px horizontal margins (`left-4 right-4`).
  - Zero console errors and zero unexpected API errors.

## 5. Production Deployment Verification
- **Status:** Pending user deployment to Render, Vercel, and MongoDB Atlas.
