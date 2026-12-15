# SchoolOS

SchoolOS is a school-management product with an existing React + Vite dashboard and an independently runnable NestJS API.

## Repository layout

- `src/` — existing Vite frontend. Its current dashboards still display local demo data.
- `apps/api/` — NestJS REST API, Prisma schema, PostgreSQL migrations, and seed script.
- `docker-compose.yml` — local PostgreSQL and Redis services, with an optional API container.

The frontend has not been moved or restyled. API-backed student, finance, attendance, and transport screens are planned for later implementation phases.

## Requirements

- Node.js 22.12 or newer
- npm 11 or newer
- Docker Desktop for the local PostgreSQL/Redis services

## Local setup

1. Copy `.env.example` to `.env`. The included database credentials are for local development only.
2. Set `AUTH_SECRET` to a random value of at least 32 characters. For example:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

3. Install dependencies and start the database:

   ```powershell
   npm install
   docker compose up -d db redis
   ```

4. Generate the Prisma client, apply migrations, and seed fake development data:

   ```powershell
   npm run api:db:generate
   npm run api:db:migrate
   npm run api:db:seed
   ```

5. Start the NestJS API and existing frontend in separate terminals:

   ```powershell
   npm run api:dev
   npm run dev
   ```

The API listens on `http://localhost:4000`; Vite uses its normal development port.
The API is implemented with NestJS controllers and modules in `apps/api/src/`. PostgreSQL still runs in Docker Compose; it does not need to be installed separately on the host. Compose stores its data in the persistent `postgres_data` volume.

The current dashboard is still demo-only: changes are saved in that browser's `localStorage` under `schoolos:demo-state`, not in PostgreSQL. The API's registration, login sessions, tenant, roles, and audit records are saved by Prisma in PostgreSQL. If Docker (or another PostgreSQL server) is not running, those API writes cannot happen. This checkout currently has no `.env`; copy `.env.example` to `.env` before starting the API and database. Restarting the database container keeps its data in the named volume; `docker compose down -v` removes that volume and its data.

To run the optional API container, apply migrations and seed from the host first, then run `docker compose up -d api`. The production image runs as the non-root `node` user and omits development dependencies.

Development seed credentials:

- School slug: `schoolos-demo`
- Password (every account): `SchoolOS-Demo-2026!`

| Role | Email |
| --- | --- |
| School Owner | `owner@schoolos-demo.test` |
| Principal | `principal@schoolos-demo.test` |
| Administrator | `admin@schoolos-demo.test` |
| Accountant | `accountant@schoolos-demo.test` |
| HR Manager | `hr@schoolos-demo.test` |
| Teacher | `teacher@schoolos-demo.test` |
| Transport Manager | `transport@schoolos-demo.test` |
| Driver | `driver@schoolos-demo.test` |
| Attendant | `attendant@schoolos-demo.test` |
| Parent | `parent@schoolos-demo.test` |
| Student | `student@schoolos-demo.test` |

Login allows 10 attempts per IP every 15 minutes; restarting the API resets the counter.

These credentials and all seed records are fake and must never be used in a deployed environment.

## Implemented Phase 1 API

All endpoints use `/api/v1` and the response envelope `{ "success": true, "data": ... }` or `{ "success": false, "error": ... }`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Database-backed health check |
| `GET` | `/api/v1/openapi.json` | OpenAPI 3.1 specification |
| `POST` | `/api/v1/auth/register` | Atomically create a school, campus, owner, roles, and session |
| `POST` | `/api/v1/auth/login` | Verify credentials and create a school-scoped session |
| `POST` | `/api/v1/auth/logout` | Revoke the current session |
| `GET` | `/api/v1/auth/me` | Return the authenticated user's roles, permissions, and campus scopes |

Authentication uses opaque, random session tokens in HTTP-only, `SameSite=Lax` cookies. Only HMAC-SHA-256 hashes of session tokens are stored. Set `AUTH_SECRET` before using authentication. Browser mutation endpoints require a same-origin `Origin` header; set `APP_ORIGIN` to the API's public origin when deploying behind a reverse proxy.

School registration and login require lowercase school slugs. Login takes `tenantSlug`, `email`, and `password`; the server resolves the tenant and verifies an active membership before issuing a session. The client cannot choose a tenant ID.

## Tenant isolation and authorization

- Tenant-owned records carry `tenantId` and tenant-scoped unique constraints.
- Tenant-scoped work runs in a Prisma transaction that sets PostgreSQL's transaction-local `app.tenant_id`; it cannot leak across pooled connections.
- The initial migration enables row-level security on tenant-owned tables. Tenant, campus, membership, role, subscription, and audit queries run with the transaction-local tenant context; the runtime database role must not own these tables or be a PostgreSQL superuser.
- The API runtime database role must not own these tables or be a PostgreSQL superuser. The local Compose setup separates the migration role (`DIRECT_URL`) from the restricted application role (`DATABASE_URL`).
- Provision the runtime role as `schoolos_app` and grant it access to the tenant-slug resolver function when deploying; the local Compose initialization script does this automatically.
- School roles receive explicit permission grants. Authorization checks are permission-based; tenant roles do not imply platform-super-admin access.
- The slug resolver is a narrowly scoped security-definer database function used only to resolve a tenant ID for login. Membership access is checked inside the resolved tenant context.

The in-memory login and registration rate limiter is intended only for local/single-process development. Production deployments must configure trusted proxy IP forwarding and replace it with a distributed limiter before scaling horizontally.

## Checks

```powershell
npm run build
npm run api:typecheck
npm run api:test
npm run api:build
```

For the optional PostgreSQL row-level-security integration tests, apply migrations, then set `$env:RUN_DB_INTEGRATION_TESTS = '1'` in PowerShell before `npm run api:test`. These tests use `DIRECT_URL` only to create and remove isolated temporary fixtures; reads and writes under test use the restricted `DATABASE_URL` role.

## Phase 1 scope and remaining work

Phase 1 establishes the API workspace, tenant-aware database/authentication foundation, permission catalog, development seed, environment template, local infrastructure configuration, and API contract.

Not implemented yet: student/guardian or academic/attendance/finance/transport business APIs, password-reset delivery, invitations, distributed Redis rate limiting, external providers, production secrets management, and frontend API integration. The current dashboard still uses mock/demo data. These are not marked complete and should be delivered in subsequent phases with their own migrations, authorization, tests, and UI integration.

The database migration is generated and checked into `apps/api/prisma/migrations/`; apply it to a running PostgreSQL instance before starting database-backed endpoints.

| Module | Database | APIs | Frontend | Tests | Phase 1 status |
| --- | --- | --- | --- | --- | --- |
| Authentication | Users, memberships, sessions, reset-token storage | Register, login, logout, current user | Not connected | Input, authorization, origin, and HTTP smoke tests | Partial |
| Tenancy | Tenant, campus, membership, RLS policies | Tenant-scoped auth context | Not connected | Unit checks; PostgreSQL RLS integration tests are opt-in and were not run without a database | Partial |
| RBAC | School roles, platform role catalog, permissions, scopes | Permission primitives used by auth | Not connected | Permission separation and campus-scope tests | Partial |
| Students, academics, teachers, attendance, timetable, exams, fees, transport, GPS, notifications, reports | Not started | Not started | Existing demo UI only | Not started | Not started |
