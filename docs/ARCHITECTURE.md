# CloudDesk Architecture

## 1. High-Level System Architecture

CloudDesk follows a decoupled three-tier MERN architecture:

1. **Client (`client/`)**: React 18 + Vite single-page application styled with Tailwind CSS. State is scoped to domain contexts (`AuthContext`, `ThemeContext`, `ToastContext`) and page-level hooks. HTTP communication is centralized in `client/src/services/api.js` using Axios with `withCredentials: true` and `X-Requested-With: XMLHttpRequest` (no JWTs are stored in `localStorage`).
2. **API Server (`server/`)**: Node.js + Express REST API organized into strict layers:
   - `routes/` — Endpoint definitions and middleware wiring (`protect`, `authorize`, `validate`, `authLimiter`).
   - `validators/` — Zod schemas for request body validation and mass-assignment prevention.
   - `controllers/` — Thin HTTP adapters extracting request parameters and formatting responses via `sendSuccess`.
   - `services/` — Core business logic, reference checks, MongoDB aggregations, and activity logging.
   - `models/` — Mongoose schemas, indexes, password hashing hooks, and sequence generation.
   - `middleware/` — Cookie-only JWT verification (`auth.js`), Origin/Referer + custom-header CSRF protection (`csrf.js`), centralized error translation (`errorHandler.js`), and rate limiting (`rateLimiter.js`).
3. **Database (MongoDB / MongoDB Atlas)**: Five collections (`users`, `services`, `incidents`, `activities`, `counters`).

## 2. Database Design & Relationships

- **Users (`User.js`)**: Stores credentials (`password` hashed with `bcryptjs` cost 12, `select: false`), `role` (`admin`, `engineer`, `viewer`), `title`, `department`, `themePreference`, and `avatarColor`. Unique index on `email`.
- **Services (`Service.js`)**: Represents tracked cloud services (`operational`, `degraded`, `partial_outage`, `major_outage`) with `tier` (`critical`, `standard`, `internal`), `owner` ref `User`, and `createdBy` ref `User`.
- **Incidents (`Incident.js`)**: Core operational records with atomic `incidentKey` (`INC-1001`, etc., generated via `Counter.js`), `priority`, `priorityWeight`, `status`, `category`, `service` ref `Service`, `assignee` ref `User`, `reporter` ref `User`, `resolutionNotes`, and `resolvedAt`. Indexed on `status`, `priority`, `category`, `assignee`, `reporter`, `service`, `createdAt: -1`, and a text index on `title`, `incidentKey`, and `description`.
- **Activities (`Activity.js`)**: Chronological audit trail linked to `incident` and `actor` (`User`), indexed on `{ incident: 1, createdAt: -1 }`. Activity records cannot be directly edited or deleted by users via API, though deleting an entire incident (allowed only for the `reporter` or an `admin`) also deletes its associated `Activity` records.

## 3. Workspace & Data Visibility Model

CloudDesk currently operates as a **single shared-workspace team platform** (not a multi-tenant organization-isolated SaaS). Authenticated team members share visibility of incidents, services, team workload, and dashboard metrics within the workspace, governed by role-based permissions (`admin`, `engineer`, `viewer`) and resource ownership rules.

## 4. Authentication, CSRF & Role-Based Authorization

- **Cookie-Only JWT**: `HS256` JWTs are issued exclusively inside `httpOnly` cookies (`clouddesk_token`) with `sameSite: 'none'; secure: true` in production (for Vercel-to-Render cross-origin requests) and `sameSite: 'lax'` in local development. JWTs are never returned in JSON bodies or stored in `localStorage`.
- **CSRF Protection (`csrf.js`)**: State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) validate `Origin` / `Referer` against `CLIENT_URL` and require `X-Requested-With: XMLHttpRequest` when an auth cookie is present.
- **Controlled Admin Bootstrap**: Public registration (`POST /api/auth/register`) always assigns `role: 'engineer'`. Initial administrator creation requires either `npm run seed` or a one-time `POST /api/auth/bootstrap-admin` call with `ADMIN_BOOTSTRAP_SECRET` (validated via `crypto.timingSafeEqual` and guarded by an atomic `Counter` lock).
- **Role Matrix**:
  - `admin`: Full incident & service CRUD (including deleting any incident or service), read dashboard/team/activities, manage own profile.
  - `engineer`: Create/read/update/assign/resolve incidents & services; delete **only** incidents they reported or services they own/created.
  - `viewer`: Read-only access to incidents, activities, services, team, and dashboard (`403 Forbidden` on incident/service mutations); can update own profile/password.
