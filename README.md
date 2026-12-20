# CloudPulse — Incident & Runbook Tracker

CloudPulse is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application for cloud engineering and SRE teams to track production incidents, maintain auditable response timelines, measure Mean Time to Resolve (MTTR), and keep service-linked remediation runbooks immediately accessible during triage.

---

## Problem Statement

During cloud outages and degradations, responders often lose time switching between chat threads, ticket trackers, and scattered wiki runbooks. CloudPulse consolidates:

- **Incident Lifecycle Management** — Severity triage (`P1`–`P4`), status transitions (`open` → `investigating` → `mitigated` → `resolved`), root cause analysis, and resolution notes.
- **Automatic Audit Timeline** — Logs incident creation, every status change, and ad-hoc responder notes with timestamps and author attribution.
- **Reliability Dashboard** — Real-time MongoDB aggregation metrics for active incidents, resolved count, status/severity distributions, impacted services, and average MTTR.
- **Service-Linked Runbooks** — Reusable step-by-step operational checklists with copyable CLI commands, automatically linked on incident detail pages matching the affected service name.
- **Secure User-Scoped Workspaces** — JWT authentication with `bcryptjs` password hashing and per-user data isolation.

---

## Key Features

- **Authentication**: Register, sign in, persistent session hydration (`GET /api/auth/me`), and one-click seeded demo account fill.
- **Incidents CRUD**: Create, edit, delete, paginate, sort (`newest`, `oldest`, `updated`, `severity`), filter by status/severity/environment/service, and search safely across title, service, summary, and tags.
- **Incident Detail View**: Quick status transition buttons, impact summary / root cause / resolution sections, live response timeline with note posting, and auto-linked runbooks with copyable commands.
- **Runbooks CRUD**: Create/edit/delete runbooks with dynamic ordered steps, optional CLI commands, verification notes, and interactive client-side checklist progress during triage.
- **Validation & Error Handling**: Strict `zod` request validation (body & query), centralized Express error handler (mapping Mongoose `CastError`, duplicate key `11000`, `ValidationError`, malformed JSON, and JWT errors to consistent JSON responses), `helmet` security headers, and rate limiting.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Database | MongoDB (Mongoose 8 ODM) + `mongodb-memory-server` for automated tests |
| Backend | Node.js (>=18), Express.js 4, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`, `express-rate-limit` |
| Frontend | React 18, Vite 5, React Router 6, Lucide React, modular CSS design system |
| Testing | Jest 29, Supertest 7 |
| Local DB Option | Docker Compose (`mongo:7`) |

---

## Application Architecture

```mermaid
flowchart LR
    UI["React + Vite SPA\n(frontend/src)"] -->|"REST JSON + Bearer JWT"| API["Express.js API\n(backend/src/app.js)"]
    API --> MW["Middleware\n(helmet, cors, rateLimit, auth, zod validate)"]
    MW --> CTRL["Controllers\n(auth, incidents, runbooks, health)"]
    CTRL --> DB[("MongoDB\nUsers · Incidents · Runbooks")]
```

### Repository Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # auth, incident, runbook, health
│   │   ├── middleware/      # auth, validate, notFound, errorHandler
│   │   ├── models/          # User, Incident, Runbook
│   │   ├── routes/          # Express route modules
│   │   ├── utils/           # AppError, asyncHandler, seedData
│   │   ├── validators/      # Zod request/query schemas
│   │   ├── app.js           # Testable Express app factory
│   │   ├── seed.js          # Idempotent demo data seeder
│   │   └── server.js        # Entry point + graceful shutdown
│   ├── tests/               # Jest + Supertest integration tests
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Fetch API client with Bearer JWT handling
│   │   ├── components/      # AppShell, Modals, Badges, Toast, ProtectedRoute
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Auth, Dashboard, Incidents, IncidentDetail, Runbooks
│   │   ├── utils/           # Formatting & parsing helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── docker-compose.yml       # Optional local MongoDB 7 container
└── package.json             # Convenience root scripts
```

---

## Installation & Execution

### Prerequisites

- **Node.js** `>= 18.x` and **npm** `>= 9.x`
- **MongoDB**: either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, a local `mongod` installation, or Docker Desktop (for `docker-compose.yml`).

### 1. Clone & Install Dependencies

```bash
git clone <your-public-repo-url>
cd <repo-folder>
npm run install:all
```

### 2. Configure Environment Variables

```bash
# Backend
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/cloudpulse   # Or your MongoDB Atlas SRV URI
JWT_SECRET=<your-long-random-secret>
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
```

*(Optional)* Start MongoDB locally with Docker:

```bash
docker compose up -d
```

### 3. Seed Demo Data (Optional)

```bash
npm run seed
```

Creates an idempotent demo workspace with 5 realistic incidents and 3 linked runbooks:

- **Email**: `demo@cloudpulse.dev`
- **Password**: `Password123!`

### 4. Run the Application

Open two terminals from the project root:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend SPA (http://localhost:5173)
npm run dev:frontend
```

Vite proxies `/api` requests to `http://localhost:5000` automatically during development.

### 5. Production Build

```bash
npm run build:frontend
npm run start:backend
```

---

## REST API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | API & MongoDB connection health check |
| `POST` | `/api/auth/register` | No | Register a new user and issue JWT |
| `POST` | `/api/auth/login` | No | Authenticate user and issue JWT |
| `GET` | `/api/auth/me` | Yes | Return current authenticated user |
| `GET` | `/api/incidents/summary` | Yes | Aggregated KPIs, status/severity counts, MTTR, impacted services |
| `GET` | `/api/incidents` | Yes | List/search/filter/sort/paginate incidents |
| `POST` | `/api/incidents` | Yes | Create incident (auto-logs creation timeline entry) |
| `GET` | `/api/incidents/:id` | Yes | Get incident details and service-linked runbooks |
| `PATCH` | `/api/incidents/:id` | Yes | Update incident (tracks status transitions & `resolvedAt`) |
| `POST` | `/api/incidents/:id/notes` | Yes | Append note to incident timeline |
| `DELETE` | `/api/incidents/:id` | Yes | Delete incident |
| `GET` | `/api/runbooks` | Yes | List/search/filter runbooks |
| `POST` | `/api/runbooks` | Yes | Create runbook with normalized step order |
| `GET` | `/api/runbooks/:id` | Yes | Get single runbook |
| `PATCH` | `/api/runbooks/:id` | Yes | Update runbook |
| `DELETE` | `/api/runbooks/:id` | Yes | Delete runbook |

---

## Screenshots & Demonstration

> Add screenshots or a short demo GIF/video link here before submitting:
> - `docs/dashboard.png` — Reliability Overview dashboard
> - `docs/incidents.png` — Incident list with search & filters
> - `docs/incident-detail.png` — Timeline & linked runbook panel
> - `docs/runbooks.png` — Runbooks checklist view

---

## Testing & Known Limitations

### Automated Tests

Run the backend integration test suite (uses `mongodb-memory-server`, so no external MongoDB is required):

```bash
npm test
```

Test coverage includes:
- Health endpoint & MongoDB connection state
- Registration, duplicate email rejection (`409`), Zod validation errors (`400`), login success/failure, JWT `/me` hydration, and protected route enforcement (`401`)
- Incident CRUD lifecycle, deduplicated tag normalization, timeline entries on create/note/status change, `resolvedAt` & MTTR calculation, regex-safe search, severity sorting, invalid ObjectId handling (`400`), and cross-user isolation (`404`)
- Runbook CRUD, automatic step ordering normalization, and automatic linking to incidents matching the same service name

### Known Limitations

- **Client-side runbook checklist state**: Checking off runbook steps during triage is stored in React state and resets on page refresh (intentionally lightweight so runbooks stay reusable templates).
- **Single-user ownership**: Each user has an isolated workspace; multi-user team RBAC sharing and live Slack/PagerDuty webhooks are out of scope for this assessment.
- **No automated frontend E2E tests yet**: Backend API workflows are covered with Jest + Supertest; frontend build and manual UI smoke checks were used (Playwright/Vitest could be added next).
- **In-memory rate limiting**: `express-rate-limit` uses default memory store, which is suitable for single-instance deployment; production horizontal scaling would use a Redis store.

---

## Code0 Usage Experience (Complete After Using `frigga.code0`)

> **Important**: The assessment requires genuine usage of the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0). Before submitting your repository, open this project in VS Code with **Code0** installed, perform 3–5 real development activities below (or your own), independently verify every change, and replace the placeholders with your actual notes and outcomes.

### Suggested Activities to Run with Code0

1. **Incident CSV Export Endpoint & Button** — Use Code0 to add `GET /api/incidents/export` returning RFC-4180 CSV and wire a download button in `IncidentsPage.jsx`. Verify escaping of commas/quotes and auth headers.
2. **Error Handling & Security Audit** — Ask Code0 to review `backend/src/middleware/errorHandler.js`, `auth.js`, and `incidentController.js` for edge cases (e.g., invalid query params, regex injection, sensitive field leaks). Independently confirm with Jest tests.
3. **Runbook Step Reordering or Clone Feature** — Use Code0 to add a "Duplicate Runbook" action in `RunbooksPage.jsx` or reorder buttons in `RunbookFormModal.jsx`. Verify step `order` stays sequential after save.
4. **Add Extra Edge-Case Tests** — Use Code0 to write additional Jest + Supertest tests (e.g., reopening a resolved incident clears `resolvedAt`, empty PATCH body returns `400`, pagination boundaries). Run `npm test` to confirm all pass.
5. **UI Accessibility & Keyboard Navigation Review** — Use Code0 to inspect `Modal.jsx` and form modals for focus management, ARIA labels, and contrast. Test manually via keyboard navigation.

### Documented Code0 Activities

| # | Development Activity | How Code0 Helped | What I Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | *[Replace with activity #1]* | *[Describe prompt & Code0 suggestion]* | *[Tests/manual checks run]* | *[Accepted / modified / rejected & result]* |
| 2 | *[Replace with activity #2]* | *[Describe prompt & Code0 suggestion]* | *[Tests/manual checks run]* | *[Accepted / modified / rejected & result]* |
| 3 | *[Replace with activity #3]* | *[Describe prompt & Code0 suggestion]* | *[Tests/manual checks run]* | *[Accepted / modified / rejected & result]* |
| 4 | *[Optional activity #4]* | *[Describe prompt & Code0 suggestion]* | *[Tests/manual checks run]* | *[Accepted / modified / rejected & result]* |
| 5 | *[Optional activity #5]* | *[Describe prompt & Code0 suggestion]* | *[Tests/manual checks run]* | *[Accepted / modified / rejected & result]* |

---

## License

MIT — built for the Frigga Cloud Labs technical assessment.

