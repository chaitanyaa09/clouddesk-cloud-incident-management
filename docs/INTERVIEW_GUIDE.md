# CloudDesk — Interview Preparation Guide

This guide explains CloudDesk's actual implementation so you can clearly walk an interviewer through every layer of the codebase.

---

### 1. What problem CloudDesk solves
- **Simple:** Engineering teams need one place to log production incidents, assign owners, track service status, and see what changed and when.
- **Technical:** CloudDesk centralizes incident lifecycle management (`open` -> `investigating` -> `resolved`), service health tracking, team workload visibility, and chronological activity logging backed by MongoDB aggregations.

### 2. Why MERN was selected
- **Simple:** One language (JavaScript) across frontend and backend makes development fast and cohesive.
- **Technical:** React + Vite provides a responsive component-driven SPA; Express provides lightweight REST routing and middleware; MongoDB + Mongoose fits incident documents, nested references, and aggregation pipelines for dashboard analytics.

### 3. How React communicates with Express
- **Files:** `client/src/services/api.js`, `client/vite.config.js`
- **Technical:** Axios sends requests to `VITE_API_URL` (default `/api`, proxied to `http://localhost:5000` in dev) with `withCredentials: true` and `X-Requested-With: XMLHttpRequest`. No JWTs are stored in `localStorage`. A response interceptor normalizes API errors into `{ message, details, status }`.

### 4. How Node.js and Express process requests
- **Files:** `server/src/app.js`, `server/src/routes/`, `server/src/controllers/`
- **Technical:** Requests flow through `helmet`, `cors`, JSON body parsing, `cookieParser`, `csrfProtection`, `apiLimiter`, route-specific middleware (`protect`, `authorize`, `validate`), controller handlers wrapped in `asyncHandler`, and finally `notFoundHandler` / `errorHandler`.

### 5. How MongoDB stores application data & why Mongoose is used
- **Files:** `server/src/models/User.js`, `Incident.js`, `Service.js`, `Activity.js`, `Counter.js`
- **Technical:** Mongoose enforces schema validation, enum constraints, pre-save hooks (bcrypt hashing, atomic `INC-1001` key generation via `Counter.findByIdAndUpdate`), and indexes (`status`, `priority`, `createdAt: -1`, text indexes).

### 6. How authentication, HTTP-only cookies, and CSRF protection work
- **Files:** `server/src/services/authService.js`, `server/src/middleware/auth.js`, `server/src/middleware/csrf.js`
- **Technical:** Passwords are hashed in a Mongoose `pre('save')` hook using `bcryptjs` (`genSalt(12)`). On login/register, `jwt.sign` creates a 7-day token (`sub`, `role`) stored exclusively in an `httpOnly` cookie (`clouddesk_token`). `protect` reads the cookie only. State-changing requests pass `csrfProtection`, which validates `Origin` / `Referer` against `CLIENT_URL` and requires `X-Requested-With: XMLHttpRequest`.

### 7. How Admin Bootstrap and Role-Based Access Control (RBAC) work
- **Files:** `server/src/services/authService.js`, `server/src/routes/incidentRoutes.js`, `server/src/routes/serviceRoutes.js`
- **Technical:** Public registration always assigns `role: 'engineer'`. Initial admin creation is isolated to `POST /api/auth/bootstrap-admin` (protected by `ADMIN_BOOTSTRAP_SECRET` via `crypto.timingSafeEqual` and an atomic `Counter` lock) or the offline `npm run seed` script. `viewer` is restricted to read-only `GET` endpoints (`403` on writes); `engineer` can create/update incidents and services and delete only their own; `admin` can delete any incident or service.

### 8. How middleware and centralized error handling work
- **Files:** `server/src/middleware/validate.js`, `server/src/middleware/errorHandler.js`
- **Technical:** `validate(zodSchema)` parses and strips unknown fields before controllers run. `errorHandler` translates Mongoose `CastError` (400), `11000` duplicate key (409), `ValidationError` (400), and JWT errors (401) into consistent JSON responses without leaking stack traces in production.

### 9. How incident activities are recorded & workspace scope
- **Files:** `server/src/services/incidentService.js`, `server/src/services/activityService.js`
- **Technical:** On `createIncident` and `updateIncident`, the service compares previous and next values (`status`, `priority`, `assignee`, `category`, `service`, content) and writes structured `Activity` documents. Deleting an incident (reporter or admin) also deletes its associated activities. CloudDesk operates as a single shared-workspace team platform.

### 10. Sample Interview Questions & Answers
- **Q: Why did you remove `localStorage` JWT storage in favor of HTTP-only cookies + CSRF checks?**
  - **A:** `localStorage` is readable by any JavaScript running on the page (XSS risk). Moving the JWT exclusively into an `httpOnly` cookie prevents JS access, and pairing it with `Origin` validation and `X-Requested-With: XMLHttpRequest` prevents cross-site request forgery across Vercel and Render.
- **Q: Why shouldn't the first registered user automatically become `admin`?**
  - **A:** Public auto-promotion creates a race condition and privilege escalation risk if an attacker registers first on a fresh deployment. Using a one-time `ADMIN_BOOTSTRAP_SECRET` with `timingSafeEqual` and an atomic MongoDB lock ensures only an authorized operator can create the initial admin.
- **Q: How do you prevent duplicate `INC-1001` keys under concurrent requests?**
  - **A:** `Counter.js` uses MongoDB's atomic `findByIdAndUpdate` with `$inc: { seq: 1 }` and `upsert: true`, offsetting `1000 + seq`.
