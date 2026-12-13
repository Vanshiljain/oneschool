# SchoolOS - Current Architecture and Future Scope

## 1. Executive Summary

SchoolOS is a school-management platform composed of two independent applications in a single npm workspace:

1. **School dashboard frontend**: a React 19, React Router, Vite, and TypeScript application in `src/`.
2. **SchoolOS API**: a NestJS, Prisma 7, PostgreSQL, and TypeScript application in `apps/api/`.

The repository is in a transition state. The frontend implements a broad, interactive school-management demonstration with local browser storage. The API implements a secure foundation for multi-tenancy and authentication. They are not currently connected end-to-end:

- Frontend mutations use `schoolos:demo-state` in `localStorage`.
- Frontend module and plan switches use local demo state.
- API authentication creates real PostgreSQL users, memberships, sessions, roles, and audit records.
- No current frontend page calls `/api/v1` business or authentication endpoints.

This document describes the implemented architecture, code flow, data model, security boundaries, deployment model, gaps, and future roadmap.

---

## 2. System Context

### 2.1 High-Level Context

```mermaid
flowchart LR
    SchoolUser[School staff, principal, accountant, teacher]
    Parent[Parent or student]
    PlatformAdmin[SchoolOS platform administrator]
    Frontend[SchoolOS Vite frontend]
    API[SchoolOS NestJS API]
    PostgreSQL[(PostgreSQL 17)]
    Redis[(Redis 7)]

    SchoolUser --> Frontend
    SchoolUser --> API
    Parent --> Frontend
    PlatformAdmin --> Frontend
    Frontend -. current demo data only .-> BrowserStorage[(Browser localStorage)]
    API --> PostgreSQL
    API --> Redis

    classDef notYet fill:#fff2cc,stroke:#d6b656,color:#333
    class Redis notYet
```

Redis is provisioned locally but is not currently used by application code. It is reserved for future distributed rate limiting and background or cache workloads.

### 2.2 Intended Actor Types

| Actor | Intended capabilities |
|---|---|
| Platform super administrator | Manage SchoolOS tenants and platform-level operations |
| School owner | Full tenant, campus, role, billing, and business access |
| Principal | Broad school operations, excluding tenant-level ownership actions |
| Administrator | Student and school administration |
| Accountant | Fees, demands, and payment recording |
| HR manager | Users and audit access |
| Teacher | View students and mark attendance |
| Transport manager | Manage and operate transport |
| Driver | Submit trip and GPS data |
| Attendant | View transport |
| Parent | View relevant student and transport information |
| Student | View relevant personal information |

---

## 3. Repository and Runtime Architecture

### 3.1 Monorepo Layout

```text
oneschool/
├── src/                         # React/Vite school dashboard
│   ├── App.tsx                  # Navigation, routing, app shell
│   ├── main.tsx                 # React providers and router bootstrap
│   ├── components/              # Shared UI and command palette
│   ├── lib/
│   │   ├── data.ts              # Demo data types and seed data
│   │   ├── store.tsx            # In-memory/localStorage application store
│   │   └── modules.tsx          # Demo plans and module gating
│   └── pages/                   # Feature pages and demo workflows
├── apps/api/
│   ├── src/main.ts              # NestJS bootstrap and global HTTP settings
│   ├── src/app.module.ts        # Root module
│   ├── src/auth/                # Authentication controller and module
│   ├── src/health/              # Database health controller and module
│   ├── src/openapi/             # OpenAPI specification controller and module
│   ├── src/common/              # Error filter and Express request adapter
│   ├── src/lib/auth/            # Authentication, sessions, permissions, validation
│   ├── src/lib/tenant/          # Tenant transaction context and access helpers
│   ├── src/lib/http/            # Standard response and error handling
│   ├── prisma/schema.prisma     # Database entity model
│   ├── prisma/migrations/       # PostgreSQL migrations, RLS, and slug resolver
│   └── prisma/seed.ts           # Development tenant and account seed
├── docker-compose.yml           # PostgreSQL, Redis, and API containers
├── package.json                 # Frontend and workspace commands
└── README.md                    # Setup and Phase 1 operations
```

### 3.2 Technology Stack

| Area | Technology |
|---|---|
| Frontend framework | React 19 |
| Frontend routing | React Router DOM 7 |
| Frontend build | Vite 8 |
| Language | TypeScript |
| Styling | TailwindCSS integration plus project CSS |
| Charts | Recharts |
| Icons | Lucide React |
| API framework | NestJS 11 (code-first controllers and modules) |
| API language | Node.js 22+ and TypeScript |
| Database ORM | Prisma 7 |
| Database | PostgreSQL 17 |
| Password hashing | bcryptjs, cost 12 |
| Validation | Zod 4 |
| Logging | Pino |
| Testing | Vitest |
| Cache/rate-limit candidate | Redis 7 |
| Containers | Docker Compose |

---

## 4. High-Level Design

### 4.1 Runtime HLD

```mermaid
flowchart TB
    subgraph Browser["Browser"]
        UI[React/Vite Dashboard]
        Router[React Router]
        DemoStore[React Context Store]
        LocalStorage[(schoolos:demo-state)]
        Theme[Theme Context]
    end

    subgraph APIContainer["NestJS API Container"]
        Routes[NestJS Controllers]
        Errors[Global API Exception Filter]
        Auth[Authentication Service]
        Session[Opaque Session Service]
        RBAC[Permission Catalog]
        Tenant[Tenant Context]
        Prisma[Prisma Client + pg Adapter]
    end

    subgraph Data["Data Infrastructure"]
        PG[(PostgreSQL)]
        RLS[Transaction-local RLS Policies]
        Redis[(Redis 7 - provisioned)]
    end

    UI --> Router
    Router --> DemoStore
    DemoStore --> LocalStorage
    UI --> Theme

    UI -. planned API integration .-> Routes
    Routes --> Errors
    Routes --> Auth
    Routes --> Session
    Auth --> RBAC
    Auth --> Tenant
    Tenant --> Prisma
    Prisma --> PG
    RLS --- PG
    Redis -. planned distributed limiter/cache .-> Routes
```

### 4.2 HLD Request Flow

```mermaid
sequenceDiagram
    actor User
    participant Browser as Vite/React
    participant State as Demo Store
    participant API as NestJS API
    participant Auth as Auth/Tenant Service
    participant PG as PostgreSQL/RLS

    alt Current frontend flow
        User->>Browser: Open page or perform demo action
        Browser->>State: Dispatch React action
        State->>State: Update in-memory AppState
        State->>Browser: Persist debounced snapshot
        Browser->>State: Read localStorage on reload
        State-->>User: Render updated UI
    else Planned frontend/API flow
        User->>Browser: Login or perform authenticated action
        Browser->>API: Fetch with HttpOnly session cookie
        API->>Auth: Validate origin, input, session, tenant and permission
        Auth->>PG: Open tenant transaction and set app.tenant_id
        PG-->>Auth: RLS-filtered data
        Auth-->>API: Domain result
        API-->>Browser: Standard JSON response + request ID
        Browser-->>User: Render server result
    end
```

### 4.3 Frontend Module Architecture

```mermaid
flowchart LR
    App[App.tsx] --> Router[React Router]
    Router --> Core[Core routes]
    Router --> Gated[Module-gated routes]
    App --> Nav[Sidebar and command palette]
    App --> Store[StoreProvider]
    App --> Theme[ThemeProvider]
    App --> Toast[ToastProvider]
    Store --> LocalState[(LocalStorage)]
    Modules[useModules] --> Store
    Modules --> Plans[Plan module definitions]
    Modules --> Overrides[School-specific overrides]
```

Core routes are always visible: Home, Students, Teachers and staff, Classes and subjects, Academic sessions, Settings. Other routes are gated through `useModules()` and `ModuleId`.

---

## 5. Low-Level Design

### 5.1 Frontend Bootstrap and Routing

```mermaid
sequenceDiagram
    participant HTML as index.html
    participant Main as main.tsx
    participant Providers as Context Providers
    participant Router as BrowserRouter
    participant App as App.tsx

    HTML->>Main: Load src/main.tsx
    Main->>Providers: Wrap BrowserRouter, Theme, Store, Toast
    Providers->>Router: Initialize route location
    Router->>App: Render application
    App->>App: Resolve current route and module visibility
    App->>App: Build sidebar and command palette
    App->>Router: Render matching page component
```

The application shell has special handling for `/admin` (SchoolOS control console) and `/parent` (standalone parent view). All remaining routes use the school-dashboard layout.

### 5.2 Frontend State LLD

```mermaid
flowchart TD
    Load[load localStorage] --> Check{AppState version matches?}
    Check -->|Yes| State[Restore AppState]
    Check -->|No or parse failure| Seed[buildSeed]
    State --> Provider[StoreProvider]
    Seed --> Provider
    Provider --> UI[Pages and components]
    UI --> Action[Typed action]
    Action --> Ref[Update ref.current]
    Ref --> ReactState[setState]
    ReactState --> Debounce[250 ms persistence timer]
    Debounce --> LocalStorage[(localStorage)]
```

`StoreProvider` owns one broad `AppState` containing:

- Students and staff
- Attendance marks and submission state
- Fees, payments, and reminders
- Admissions leads
- Broadcasts and notices
- Timetables
- Library inventory and issues
- Homework and certificates
- Leave, visitors, gate passes, and expenses
- Notifications and activity
- Demo client schools and plans

This is a demo-state implementation, not a normalized frontend data store or server cache.

### 5.3 API Entry and Error LLD

```mermaid
flowchart TD
    Request[HTTP Request] --> Nest[NestJS routing]
    Nest --> ID[Request ID middleware]
    ID --> Controller[Controller]
    Controller --> Origin{Same-origin mutation?}
    Origin -->|No| Filter[Global API exception filter]
    Origin -->|Yes| JSON[Zod schema validation]
    JSON -->|Invalid| Filter
    JSON -->|Valid| Service[Domain auth or service function]
    Service -->|ApiError, ZodError, P2002, or unexpected error| Filter
    Filter --> ApiErr[Mapped error envelope]
    Service -->|Success| Success[Success envelope]
    Success --> Header[X-Request-Id]
    ApiErr --> Header
```

The standard success envelope is:

```json
{
  "success": true,
  "data": {}
}
```

The standard error envelope is:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

Every response includes `X-Request-Id`.

### 5.4 Route Inventory

| Method | Path | Purpose | Security |
|---|---|---|---|
| `GET` | `/api/v1/health` | Database-backed health check | Public |
| `GET` | `/api/v1/openapi.json` | OpenAPI 3.1 Phase 1 contract | Public |
| `POST` | `/api/v1/auth/register` | Register tenant, campus, owner, roles, and session | Origin + IP rate limit |
| `POST` | `/api/v1/auth/login` | Verify tenant/email/password and create session | Origin + IP rate limit |
| `POST` | `/api/v1/auth/logout` | Revoke session and clear cookie | Origin |
| `GET` | `/api/v1/auth/me` | Return user, roles, permissions, campuses | HttpOnly session cookie |

---

## 6. Authentication and Session Flows

### 6.1 Registration Flow

```mermaid
sequenceDiagram
    actor Owner
    participant Route as POST /auth/register
    participant Zod
    participant Service as registerSchool
    participant PG as PostgreSQL
    participant RLS as Tenant RLS Context

    Owner->>Route: School, campus, owner, email, password
    Route->>Route: Validate same origin
    Route->>Route: Check per-IP in-memory rate limit
    Route->>Zod: Validate and normalize input
    Zod-->>Service: RegisterSchoolInput
    Service->>Service: bcrypt hash password
    Service->>PG: BEGIN transaction
    PG->>RLS: set app.tenant_id tenant UUID
    Service->>PG: Create Tenant
    Service->>PG: Create Campus MAIN
    Service->>PG: Create global User
    Service->>PG: Create tenant UserMembership
    Service->>PG: Create MembershipCampus
    Service->>PG: Upsert all permission catalog rows
    Service->>PG: Create system roles and role permissions
    Service->>PG: Assign SCHOOL_OWNER to owner
    Service->>PG: Insert audit SCHOOL_REGISTERED
    Service->>PG: Insert hashed opaque session
    PG-->>Service: Commit
    Service-->>Route: Session token and profile
    Route-->>Owner: 201 + HttpOnly Set-Cookie
```

The registration operation is atomic: tenant, campus, user, membership, permissions, roles, audit, and session are created in one transaction.

### 6.2 Login Flow

```mermaid
sequenceDiagram
    actor User
    participant Route as POST /auth/login
    participant Service as login
    participant PG

    User->>Route: tenantSlug, email, password
    Route->>Route: Same origin + rate limit
    Route->>Route: Zod validation
    Route->>Service: LoginInput
    Service->>PG: Load user globally by normalized email
    PG-->>Service: User or no user
    Service->>Service: bcrypt.compare against dummy hash if absent
    Service->>PG: resolve_tenant_id_by_slug(tenantSlug)
    PG-->>Service: Tenant UUID or null
    Service->>PG: BEGIN tenant transaction
    Service->>PG: set app.tenant_id
    Service->>PG: Find active membership and tenant
    Service->>PG: Load roles, permissions, campuses
    Service->>PG: Insert HMAC-hashed session
    Service->>PG: Insert USER_LOGGED_IN audit log
    PG-->>Service: Commit
    Service-->>Route: Profile + opaque token
    Route-->>User: 200 + HttpOnly cookie
```

The user is intentionally resolved globally before tenant resolution, followed by an active membership check inside tenant context.

### 6.3 Current-User and Logout Flow

```mermaid
sequenceDiagram
    participant Browser
    participant API
    participant Session
    participant PG

    Browser->>API: GET /auth/me with schoolos_session cookie
    API->>Session: Read and HMAC-hash opaque token
    Session->>PG: Lookup unique token hash
    PG-->>Session: Session plus tenant/membership
    Session->>PG: Set tenant context
    Session->>PG: Verify active user, tenant, membership
    PG-->>API: Membership roles, permissions, campus scopes
    API-->>Browser: 200 current user data

    Browser->>API: POST /auth/logout
    API->>Session: Locate and revoke session
    Session->>PG: Set tenant context
    Session->>PG: UPDATE revokedAt
    Session->>PG: Insert USER_LOGGED_OUT audit
    API-->>Browser: Clear HttpOnly cookie
```

Session lifetime is seven days. Session tokens are 32 random bytes encoded as `base64url`; only HMAC-SHA-256 hashes are stored in PostgreSQL.

---

## 7. Authorization and Tenant Isolation

### 7.1 Three-Layer Isolation Model

```mermaid
flowchart TB
    Request[Request] --> SessionLayer[Opaque session lookup]
    SessionLayer --> TenantContext[Session tenant ID]
    TenantContext --> PGContext[Transaction set_config app.tenant_id]
    PGContext --> RLS[PostgreSQL RLS policies]
    RLS --> Permission[Permission-key checks]
    Permission --> Campus[Optional campus scope check]
    Campus --> Operation[Authorized domain operation]
```

The implemented layers are:

1. Session ownership: tenant and membership come from a valid session.
2. Tenant transaction: `withTenantContext()` sets `app.tenant_id` in a PostgreSQL transaction using `set_config(..., true)`.
3. PostgreSQL RLS: tenant-owned tables filter reads and reject cross-tenant writes.
4. Application RBAC: permission keys are deduplicated from assigned roles.
5. Campus helpers: `assertCampusAccess()` prevents access outside an authorized campus list.

Tenant isolation and authorization must be treated as defense in depth. RLS prevents cross-tenant database access, while permission checks prevent authorized users of the tenant from exceeding their role.

### 7.2 Data Model

```mermaid
erDiagram
    Tenant ||--o{ Campus : has
    Tenant ||--o{ UserMembership : has
    Tenant ||--o{ Role : has
    Tenant ||--o{ Subscription : has
    Tenant ||--o{ AuditLog : generates
    User ||--o{ UserMembership : belongs
    User ||--o{ Session : owns
    User ||--o{ PasswordResetToken : requests
    User ||--o{ UserPlatformRole : receives
    UserMembership ||--o{ MembershipCampus : scoped_to
    Campus ||--o{ MembershipCampus : contains
    UserMembership ||--o{ UserRole : receives
    Role ||--o{ UserRole : assigned_via
    Role ||--o{ RolePermission : grants
    Permission ||--o{ RolePermission : included_in
    PlatformRole ||--o{ UserPlatformRole : assigned_via
    PlatformRole ||--o{ PlatformRolePermission : grants
    Permission ||--o{ PlatformRolePermission : included_in
    SubscriptionPlan ||--o{ Subscription : selected_by
    User ||--o{ AuditLog : acts

    Tenant {
        uuid id PK
        string slug UK
        string name
        enum status
        json settings
    }
    Campus {
        uuid id PK
        uuid tenantId FK
        string code
        enum status
    }
    User {
        uuid id PK
        string email UK
        string passwordHash
        enum status
    }
    Session {
        uuid id PK
        char tokenHash UK
        uuid tenantId
        uuid membershipId
        timestamptz expiresAt
    }
```

The entity model also includes:

- `SubscriptionPlan` and `Subscription`
- `PasswordResetToken`
- `AuditLog`
- `Permission`, `RolePermission`, `PlatformRole`, and platform-role permission join tables

The Prisma `User.email` is unique globally. The school is selected through `tenantSlug` plus membership, rather than allowing the client to choose a tenant UUID.

### 7.3 RLS-Locked Tables

The migration enables and, for tenant-owned records, forces PostgreSQL RLS on:

- `Tenant`
- `Campus`
- `UserMembership`
- `MembershipCampus`
- `Role`
- `RolePermission`
- `UserRole`
- `Subscription`
- `AuditLog`

The `Tenant` policy also has RLS, while the `FORCE` setting is applied to the operational tenant-owned tables so table owners cannot accidentally bypass policies. The runtime application role must not own these tables or be a PostgreSQL superuser.

The migration creates a narrow security-definer function, `resolve_tenant_id_by_slug(text)`, usable only by `schoolos_app`. It returns only a tenant UUID for login resolution.

### 7.4 RBAC Catalog

The permission catalog covers tenancy, campuses, users, roles, audit, students, attendance, fees, payments, transport, and GPS. Platform permissions are separate from school permissions, so a tenant role does not imply platform access.

The current role defaults are:

- `SCHOOL_OWNER`
- `PRINCIPAL`
- `ADMIN`
- `ACCOUNTANT`
- `HR_MANAGER`
- `TEACHER`
- `TRANSPORT_MANAGER`
- `DRIVER`
- `ATTENDANT`
- `PARENT`
- `STUDENT`

The seed and registration flows create these system roles. Only the permission catalog and role definitions are implemented in Phase 1; no business route is currently enforcing or exposing all of these permissions.

---

## 8. Infrastructure and Deployment

### 8.1 Docker Compose

```mermaid
flowchart LR
    Host[Developer host]
    DB[(PostgreSQL 17)]
    Redis[(Redis 7)]
    API[NestJS API container]
    Frontend[Vite dev server]

    Host --> Frontend
    Frontend -. separate process .-> API
    API --> DB
    API -. future use .-> Redis
```

Docker Compose services:

| Service | Port | Purpose |
|---|---:|---|
| `db` | `5432` | PostgreSQL with persistent volume |
| `redis` | `6379` | Redis persistence and future cache/rate limiting |
| `api` | `4000` | Optional production NestJS API container |

The database initialization grants `schoolos_app` DML access and separates migration/administrative access (`DIRECT_URL`) from runtime access (`DATABASE_URL`).

The API container is built from a multi-stage Dockerfile and runs as the non-root `node` user. Security headers are configured in the NestJS bootstrap (`src/main.ts`):

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- restrictive `Permissions-Policy`
- no `X-Powered-By` header

### 8.2 Local Development Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite frontend |
| `npm run api:dev` | Start NestJS API on port 4000 |
| `npm run build` | Type-check and build frontend |
| `npm run api:typecheck` | Generate Prisma client and type-check API |
| `npm run api:test` | Generate Prisma client and run Vitest |
| `npm run api:build` | Build production API |
| `npm run api:db:migrate` | Create/apply development migrations |
| `npm run api:db:migrate:deploy` | Deploy migrations |
| `npm run api:db:seed` | Seed demo tenant |

---

## 9. Testing and Quality Architecture

The API test suites cover:

- Zod registration and login input
- Permission separation
- School and platform role permissions
- Standard API success/error envelopes
- Same-origin mutation checks
- Login and registration rate limiter behavior
- Optional PostgreSQL RLS integration

The RLS integration suite is skipped unless `RUN_DB_INTEGRATION_TESTS=1`. It uses `DIRECT_URL` to create temporary fixtures and `DATABASE_URL` to verify cross-tenant reads and writes.

Current gaps:

- Frontend unit/component tests are not defined.
- End-to-end browser tests are not defined.
- API route smoke tests are limited.
- PostgreSQL RLS integration tests require explicit opt-in.
- The frontend and API do not share a tested integration contract.
- No CI workflow is present in the repository snapshot.

---

## 10. Current Limitations and Technical Risks

| Area | Current risk or limitation |
|---|---|
| Data durability | Frontend demo data exists only in browser localStorage |
| Integration | Frontend does not call or authenticate against the API |
| Tenancy | All frontend demo records represent one hard-coded demo school |
| Modules | Module/plan state is a frontend demo concept, not API-backed subscriptions |
| Rate limiting | In-memory limiter resets across processes and is unsuitable for horizontal scaling |
| Trusted proxies | Forwarded IP headers require secure proxy configuration before production |
| Password reset | Token model exists, but reset delivery and consumption endpoints do not |
| Session lifecycle | No session cleanup or idle-timeout scheduling |
| Audit | Registration and auth flows log actions; business APIs do not yet exist |
| Redis | Provisioned but unused |
| External integrations | SMS, WhatsApp, email, payment, GPS, and storage providers are not implemented |
| Parent app | Demo route exists; no mobile application or server-backed parent identity exists |
| AI features | Roadmap only; no model, prompt, or inference architecture is implemented |
| Observability | Pino exists, but metrics, tracing, dashboards, and alerting are not configured |
| Secrets | Environment variables and local defaults exist; production secret management is not |

---

## 11. Future Scope

### 11.1 Phase 2 - Frontend/API Integration

1. Introduce a typed API client and shared base URL.
2. Add login, logout, current-user, and protected-route flows to React.
3. Replace browser demo store with server state or a cache library.
4. Introduce optimistic updates only after server mutation contracts exist.
5. Map API `error.code` values to UI forms and toasts.
6. Add loading, stale, retry, and offline/error states.
7. Integrate the Vite and NestJS origins in a production reverse proxy.
8. Move plans and subscriptions to the API and Prisma model.
9. Add API-backed school settings and campus management.

### 11.2 Phase 3 - Core School Domains

Create domain migrations, services, NestJS controllers, authorization, tests, and UI for:

- Students and guardians
- Admissions and enquiries
- Staff and HR
- Academic sessions and classes
- Subjects and timetables
- Attendance and approval corrections
- Exams and report cards
- Homework
- Certificates and ID cards
- Library
- Fees and payment receipts
- Expenses
- Front office and gate passes
- Notices and messages

Each domain should implement:

- Tenant and campus scoping
- Permission checks
- Audit before/after records
- API pagination and filtering
- Idempotency for money and sensitive mutations
- Unit, integration, RLS, and E2E tests

### 11.3 Phase 4 - Multi-Campus and Subscription Operations

- Campus-level role assignments and data restrictions
- Tenant switching for platform and group administrators
- School-chain administration
- Plan limits for students, staff, modules, and messaging credits
- Module enable/disable enforcement in frontend and API
- Billing lifecycle: trial, active, past due, cancelled, expired
- Usage metering and over-limit handling
- Tenant suspension and account closure workflows

### 11.4 Phase 5 - Communications and Integrations

- Redis-backed distributed rate limiter
- Password reset via verified email
- School invitations and account activation
- WhatsApp, SMS, and email providers
- Parent mobile applications
- UPI/card payment gateway
- Webhooks and payment reconciliation
- Object storage for documents and images
- Biometric/RFID attendance
- Calendar and notification providers

### 11.5 Phase 6 - Transport, GPS, and Real-Time

- Bus, route, stop, trip, and assignment models
- Authorized trip start/end operations
- GPS ingest endpoint with signature and freshness validation
- Real-time bus location through WebSockets or managed event streaming
- Geofencing and stop ETA calculation
- Delay notifications
- Route and driver access separation

### 11.6 Phase 7 - Analytics, Reports, and AI

- Data warehouse or reporting read model
- Attendance, fee, admission, transport, and student-risk reports
- CSV/XLSX exports
- Scheduled and downloadable reports
- AI-assisted report-card remarks
- AI-generated timetable suggestions
- Parent helpdesk
- Early-warning models for absence, fees, and academic support
- Strong human-review, privacy, and audit controls for AI outputs

### 11.7 Module Roadmap

| Roadmap module | Replaces in a school |
|---|---|
| Parent Play Store/App Store app | Opening the web parent app through a link |
| Online fee payment | Queuing at the fee counter |
| Online admissions | Paper admission forms |
| Hostel | Room and mess registers |
| Inventory and assets | Stock registers |
| Health room | Medical register |
| Online classes and study material | Photocopied notes |
| Events and activities | Consent slips and event lists |
| Biometric/RFID attendance | Calling names every morning |
| AI report-card remarks | Rewriting repetitive teacher remarks |
| Automatic timetable maker | Manual balancing of teachers and periods |
| WhatsApp parent helpdesk | Repeated calls about fees and dates |

---

## 12. Recommended Target Architecture

```mermaid
flowchart TB
    subgraph Edge["Edge and Delivery"]
        CDN[CDN]
        Gateway[Reverse Proxy/API Gateway]
    end

    subgraph Clients["Clients"]
        Web[Vite/React Web]
        ParentApp[Parent Mobile App]
        Partner[Webhooks and Integrations]
    end

    subgraph App["Application Layer"]
        API[NestJS API]
        Workers[Background Workers]
        Realtime[Realtime Gateway]
    end

    subgraph Data["Data Layer"]
        PG[(PostgreSQL - primary)]
        Read[(Reporting Replica)]
        Redis[(Redis)]
        Object[(Object Storage)]
    end

    subgraph External["External Providers"]
        Payments[Payment Gateway]
        EmailSMS[Email/SMS/WhatsApp]
        GPS[GPS Devices]
    end

    CDN --> Gateway
    Gateway --> Web
    Gateway --> API
    Web --> Gateway
    ParentApp --> Gateway
    Partner --> Gateway
    API --> PG
    API --> Redis
    API --> Object
    API --> Realtime
    API --> Workers
    Workers --> PG
    Workers --> EmailSMS
    Payments -->|Webhooks| Gateway
    GPS -->|Validated ingestion| Realtime
    Realtime --> Redis
    PG --> Read
```

The target architecture preserves tenant context and RLS but adds:

- A stable API gateway and reverse proxy
- First-class mobile and web clients
- Redis-backed distributed coordination
- Background jobs for messaging, reports, billing, and integrations
- Read replicas or purpose-built reporting storage
- Object storage for documents
- Provider adapters behind internal interfaces
- Explicit audit and observability services

---

## 13. Code-Flow Reference

### 13.1 Frontend Code Entry

1. `index.html` loads the initial theme and `/src/main.tsx`.
2. `main.tsx` creates the React root.
3. `BrowserRouter` provides route state.
4. `ThemeProvider` loads and persists theme choice.
5. `StoreProvider` loads versioned demo state from localStorage.
6. `ToastProvider` supplies UI notifications.
7. `App.tsx` builds navigation, route gates, module visibility, and the application shell.
8. Each route renders a page under `src/pages/`.

### 13.2 API Code Entry

1. A NestJS controller under `src/auth/`, `src/health/`, or `src/openapi/` receives the Express request.
2. The bootstrap creates or validates `X-Request-Id` and applies security headers.
3. The global exception filter serializes domain, validation, and infrastructure errors.
4. Mutation controllers validate `Origin`.
5. Schemas validate JSON input.
6. Auth services call Prisma.
7. Tenant operations use `withTenantContext()`.
8. PostgreSQL RLS applies the transaction tenant context.
9. Controllers return the standard JSON success envelope; the exception filter creates error envelopes.
10. Session routes attach or clear `schoolos_session`.

### 13.3 Key Implementation Files

| Responsibility | File |
|---|---|
| App routes and shell | `src/App.tsx` |
| React bootstrap | `src/main.tsx` |
| Demo store and mutations | `src/lib/store.tsx` |
| Demo data and state | `src/lib/data.ts` |
| Module and plan gating | `src/lib/modules.tsx` |
| NestJS bootstrap and HTTP middleware | `apps/api/src/main.ts` |
| Root NestJS module | `apps/api/src/app.module.ts` |
| Authentication controller/module | `apps/api/src/auth/auth.controller.ts`, `apps/api/src/auth/auth.module.ts` |
| Health controller/module | `apps/api/src/health/health.controller.ts`, `apps/api/src/health/health.module.ts` |
| OpenAPI controller/module | `apps/api/src/openapi/openapi.controller.ts`, `apps/api/src/openapi/openapi.module.ts` |
| Global API exception filter | `apps/api/src/common/api-exception.filter.ts` |
| Express-to-Web request adapter | `apps/api/src/common/express-request.adapter.ts` |
| API error and response helpers | `apps/api/src/lib/http/api-response.ts` |
| Authentication domain | `apps/api/src/lib/auth/service.ts` |
| Session and cookies | `apps/api/src/lib/auth/session.ts` |
| Validation schemas | `apps/api/src/lib/auth/schemas.ts` |
| Permission and role catalog | `apps/api/src/lib/auth/permissions.ts` |
| Tenant transaction context | `apps/api/src/lib/tenant/context.ts` |
| Prisma/pg connection | `apps/api/src/lib/prisma.ts` |
| Database schema | `apps/api/prisma/schema.prisma` |
| RLS migration | `apps/api/prisma/migrations/20261202000000_phase1_foundation/migration.sql` |
| Development seed | `apps/api/prisma/seed.ts` |
| Docker infrastructure | `docker-compose.yml` |

---

## 14. Production Readiness Checklist

Before production deployment:

- [ ] Deploy the Prisma migration before API rollout.
- [ ] Configure `DATABASE_URL` with the restricted `schoolos_app` role.
- [ ] Configure `DIRECT_URL` only for migration jobs.
- [ ] Generate and securely store a strong `AUTH_SECRET`.
- [ ] Configure `APP_ORIGIN` for the public API origin.
- [ ] Configure trusted reverse-proxy IP forwarding.
- [ ] Replace the in-memory limiter with Redis or a managed limiter.
- [ ] Integrate frontend authentication and replace demo state for persistent data.
- [ ] Add HTTPS and secure cookie requirements.
- [ ] Remove or change local seed credentials.
- [ ] Configure secrets and environment-specific settings.
- [ ] Configure backups and restore tests.
- [ ] Configure database migrations and rollback procedures.
- [ ] Configure structured log retention and request tracing.
- [ ] Configure health, readiness, metrics, and alerts.
- [ ] Add CI for frontend build, API test/build/typecheck, and RLS integration.
- [ ] Complete threat modeling and security testing.
- [ ] Define data retention and deletion policies.
- [ ] Implement password reset, invitations, and session revocation at scale.
- [ ] Complete business-domain authorization and integration tests.
