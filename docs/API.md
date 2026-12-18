# CloudDesk REST API Documentation

Base URL: `/api`

All responses follow a consistent JSON envelope:

- **Success**: `{ "success": true, "message": "...", "data": ..., "meta"?: { ... } }`
- **Error**: `{ "success": false, "message": "...", "details"?: ... }`

> **Authentication & CSRF:** Auth endpoints set an `httpOnly` cookie (`clouddesk_token`) and do not return JWTs in JSON. State-changing requests (`POST`, `PATCH`, `DELETE`) require `X-Requested-With: XMLHttpRequest` and a valid `Origin` matching `CLIENT_URL`.

---

## Health Check
- `GET /api/health` — Public health check returning `{ status: "ok", timestamp }`.

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register user (`name`, `email`, `password`, `confirmPassword`, optional `title`, `department`). Always assigns `role: "engineer"`. Sets HTTP-only cookie and returns `201` with `{ user }`.
- `POST /api/auth/bootstrap-admin` — One-time administrator setup (`name`, `email`, `password`, `confirmPassword`, `bootstrapSecret`). Requires `ADMIN_BOOTSTRAP_SECRET` on server; rejects repeated or concurrent calls (`409`).
- `POST /api/auth/login` — Authenticate (`email`, `password`). Sets HTTP-only cookie and returns `200` with `{ user }`.
- `POST /api/auth/logout` — Clears auth cookie (`200`).
- `GET /api/auth/me` — Protected. Returns `{ user }`.

## Incidents (`/api/incidents`) — All Protected
- `GET /api/incidents` — (`admin`, `engineer`, `viewer`) Query params: `search`, `status`, `priority`, `category`, `assignee`, `service`, `sortBy` (`createdAt` | `updatedAt` | `priority`), `sortOrder` (`asc` | `desc`), `page`, `limit`.
- `POST /api/incidents` — (`admin`, `engineer`) Create incident. Auto-generates `INC-1001+` key and logs `created` activity.
- `GET /api/incidents/:id` — (`admin`, `engineer`, `viewer`) Retrieve single incident populated with `reporter`, `assignee`, and `service`.
- `PATCH /api/incidents/:id` — (`admin`, `engineer`) Update incident fields; records `status_changed`, `resolved`, `reopened`, `priority_changed`, `assigned`, `unassigned`, or `updated` activities.
- `DELETE /api/incidents/:id` — (`admin`, or `engineer` who is `reporter`) Deletes incident and its associated activity records.
- `GET /api/incidents/:id/activities` — (`admin`, `engineer`, `viewer`) Returns chronological activity timeline for the incident.

## Services (`/api/services`) — All Protected
- `GET /api/services` — (`admin`, `engineer`, `viewer`) List all services with computed `activeIncidentCount`.
- `POST /api/services` — (`admin`, `engineer`) Register a service (`name`, `description`, `status`, `tier`, optional `owner`).
- `GET /api/services/:id` — (`admin`, `engineer`, `viewer`) Get service details and up to 20 associated incidents.
- `PATCH /api/services/:id` — (`admin`, `engineer`) Update service details or operational status.
- `DELETE /api/services/:id` — (`admin`, or `engineer` who is `owner` or `createdBy`) Delete service and unlink associated incidents.

## Team (`/api/team`) — All Protected
- `GET /api/team` — (`admin`, `engineer`, `viewer`) List all team members with `activeAssigned`, `resolvedAssigned`, and `totalAssigned` counts.
- `GET /api/team/:id` — (`admin`, `engineer`, `viewer`) Get member details and their assigned incidents.

## Dashboard (`/api/dashboard`) — All Protected
- `GET /api/dashboard/overview` — (`admin`, `engineer`, `viewer`) Returns KPI counts, `serviceHealth` summary, `recentIncidents`, and `recentActivities`.
- `GET /api/dashboard/analytics` — (`admin`, `engineer`, `viewer`) Returns `priorityDistribution`, `statusDistribution`, `categoryDistribution`, and 7-day UTC `dailyTrend`.

## User Profile (`/api/users`) — All Protected
- `GET /api/users/profile` — Get current user's profile.
- `PATCH /api/users/profile` — Update `name`, `title`, `department`, `themePreference` (mass-assignment of `role` is blocked).
- `PATCH /api/users/change-password` — Update password (`currentPassword`, `newPassword`, `confirmNewPassword`).
