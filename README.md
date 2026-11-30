# <img src="client/public/favicon.svg" alt="Sweety Logo" width="32" height="32" style="vertical-align: middle; margin-right: 8px;"> Sweety Blood Glucose Tracker

A web app for diabetes patients to record up to 4 blood glucose readings per day and view daily, month-to-date, and monthly reports.

**Stack:** Node.js + Express + PostgreSQL + React (Vite) + Tailwind CSS + Recharts

**Company:** Kenpath Technologies (Bangalore)

---

## Quick Start (Docker Compose) — Recommended

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd Sweety-Blood-Glucose

# 2. Copy environment template and configure
cp .env.example .env
# Edit .env with your values (see Environment Variables below)
# Required: JWT_SECRET (32+ random chars), POSTGRES_PASSWORD

# 3. Build and start all services
docker compose up --build

# 4. Run database migration (in a separate terminal)
docker exec -it sweety-server node src/db/migrate.js

# 5. (Optional) Seed demo data
docker exec -it sweety-server node src/db/seed.js

# 6. Open the app
# http://localhost:3000
```

**What happens:**
- `db` container: PostgreSQL 16 with persistent volume
- `server` container: Node.js 20 API + serves React frontend
- React app built into `client/dist` → copied to `server/public` → served at `/`

---

## Local Development Setup (without Docker)

### Prerequisites

- Node.js 20+ and npm
- PostgreSQL 16+ (Windows: https://www.postgresql.org/download/windows/)

### Backend Setup

```bash
# 1. Create database
psql -U postgres -c "CREATE DATABASE sweety;"

# 2. Configure environment
cd server
cp ../.env.example .env
# Edit .env: set DATABASE_URL, JWT_SECRET

# 3. Install dependencies
npm install

# 4. Run migrations
npm run migrate

# 5. Seed demo data (optional)
npm run seed

# 6. Start server
npm run dev
# API at http://localhost:3000
```

### Frontend Setup (separate terminal)

```bash
cd client
npm install
npm run dev
# React app at http://localhost:5173 (proxies /api to server)
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode (`development` or `production`) | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/sweety` |
| `JWT_SECRET` | **Required.** Strong random string (32+ chars) | — |
| `BCRYPT_SALT_ROUNDS` | Password hash cost | `10` |
| `POSTGRES_PASSWORD` | Docker Compose DB password | `postgres` |

**Important:** Never commit the real `.env` file. Only `.env.example` is tracked in git.

### Docker Compose Specific

In `.env` for Docker:
- `DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db:5432/sweety` (use `db` as hostname)
- `POSTGRES_PASSWORD=YOUR_PASSWORD` (must match the password in DATABASE_URL)

---

## Project Structure

```
Sweety Blood Glucose/
├── .env.example          # Environment template
├── .gitignore
├── docker-compose.yml    # PostgreSQL + server services
├── Dockerfile            # Server image (Node 20 Alpine)
├── README.md             # This file
├── instructions.md       # Master build plan
├── tracker.md            # Phase tracker
├── progress.md           # Session diary
├── rule.md               # Working rules
├── explain.md            # File map
│
├── server/               # Backend (Node.js + Express)
│   ├── package.json
│   ├── src/
│   │   ├── config/       # env + pg pool
│   │   ├── controllers/  # auth, readings, reports
│   │   ├── db/           # schema, migrate, seed
│   │   ├── middleware/   # JWT auth guard
│   │   ├── routes/       # API routes
│   │   └── services/     # validation
│   └── tests/            # Jest + supertest (28 tests)
│
└── client/               # Frontend (React + Vite + Tailwind)
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    ├── public/
    │   └── favicon.svg   # App favicon (heart monitor + glucose line)
    └── src/
        ├── api/          # API client (axios)
        ├── components/   # Reusable UI (ReadingForm, GlucoseChart, InputField)
        ├── context/      # Auth context (token persistence)
        ├── pages/        # Login, Register, Dashboard, Reports
        └── __tests__/    # Vitest + RTL (6 tests)
```

---

## Features

### Core Features
- **User Authentication**: Register, login, JWT-based sessions (7-day expiry)
- **Glucose Readings**: CRUD with validation (40-600 mg/dl, 4 slots/day max)
- **Time Slots**: Morning (fasting), After breakfast, After lunch, After dinner
- **Reports**: Daily, Month-to-date, Monthly with aggregates (avg, min, max, count)
- **Charts**: Interactive glucose trend line chart (Recharts)
- **Responsive UI**: Mobile-first design with sidebar navigation

### Technical Highlights
- Centralized validation service returning exact error strings
- Database constraints: UNIQUE (user, date, slot), CHECK (value 40-600)
- Pagination for readings list
- Self-contained test suites (no shared state)
- Docker multi-stage build with bcryptjs (no native compilation)

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register (name, email, password) |
| `POST` | `/api/auth/login` | Public | Login, returns JWT |
| `GET` | `/api/auth/me` | ✅ Protected | Current user profile |
| `GET` | `/api/readings` | ✅ Protected | Paginated readings list |
| `POST` | `/api/readings` | ✅ Protected | Add reading (date, slot, value) |
| `PUT` | `/api/readings/:id` | ✅ Protected | Edit reading |
| `DELETE` | `/api/readings/:id` | ✅ Protected | Delete reading |
| `GET` | `/api/reports/daily` | ✅ Protected | Daily report (date query) |
| `GET` | `/api/reports/mtd` | ✅ Protected | Month-to-date report |
| `GET` | `/api/reports/monthly` | ✅ Protected | Previous month report |

---

## Validation Rules (Exact Error Messages)

- `"Please enter a glucose value."` — value required
- `"Value must be between 40 and 600 mg/dl."` — range check
- `"You already have an <slot> reading for this date."` — duplicate slot
- `"You can add only 4 readings per day."` — max 4/day
- `"Date cannot be in the future."` — future date blocked

All validation centralized in `server/src/services/validation.js`.

---

## Demo Account (After Seed)

| Email | Password |
|-------|----------|
| `demo@example.com` | `password123` |

Run seed: `docker exec -it sweety-server node src/db/seed.js` (Docker) or `npm run seed` (local)

---

## Running Tests

### Backend (Jest + Supertest)

```bash
# Local
cd server
npm test

# Docker
docker exec -it sweety-server npm test

# Expected: 28 tests passed (auth, readings, reports)
```

### Frontend (Vitest + React Testing Library)

```bash
# Local
cd client
npm test

# Expected: 6 tests passed (ReadingForm validation)
```

---

## Docker Commands Reference

```bash
# Build and start
docker compose up --build

# Run in background
docker compose up --build -d

# View logs
docker compose logs -f

# Run migration
docker exec -it sweety-server node src/db/migrate.js

# Seed demo data
docker exec -it sweety-server node src/db/seed.js

# Stop containers
docker compose down

# Stop + remove volumes (clean slate)
docker compose down -v

# Rebuild without cache
docker compose build --no-cache
```

---

## Production Deployment Checklist

Before deploying to production:

1. **Never commit the real `.env`.** Only `.env.example` is tracked.
2. **Set a fresh, strong `JWT_SECRET`** in the production `.env`. Do not reuse the development one.
3. **Set a real production `DATABASE_URL`** pointing to the production PostgreSQL instance.
4. **Set `NODE_ENV=production`** so `server/src/db/seed.js` refuses to run (guard is in place).
5. **Do NOT run `npm run seed` in production** — it creates the publicly-known demo account `demo@example.com` / `password123`.
6. **Do NOT run any test suite against production.** Tests use their own throwaway users.
7. **Do NOT commit `server/.env`, real credentials, or any secret.**
8. **Use a managed PostgreSQL service** (AWS RDS, Azure Database, Google Cloud SQL, etc.)
9. **Set up SSL/TLS** for database connections in production.
10. **Configure reverse proxy** (nginx, Traefik) with HTTPS termination.

---

## Docker Production Build

```bash
# Build and run in production mode
docker compose -f docker-compose.yml up --build -d

# View logs
docker compose logs -f

# Stop
docker compose down
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Cannot GET /" | Run `cd client && npm run build` then rebuild Docker |
| "password authentication failed" | Ensure `POSTGRES_PASSWORD` in `.env` matches `DATABASE_URL`; run `docker compose down -v` and rebuild |
| "relation users does not exist" | Run migration: `docker exec -it sweety-server node src/db/migrate.js` |
| Port 3000 in use | Stop other services using port 3000, or change `PORT` in `.env` |
| bcrypt build fails | Uses `bcryptjs` (pure JS) — no native compilation needed |

---

## Notes & Assumptions

### Assumptions Made
- **Date handling**: All dates are treated as calendar dates (DATE type in PostgreSQL) without timezone. The frontend sends the local date as YYYY-MM-DD, and the backend queries using UTC day boundaries.
- **Time slots**: Fixed to exactly 4 slots as specified: Morning (fasting), After breakfast, After lunch, After dinner. No user-defined slots.
- **Maximum readings**: Strictly 4 per day (one per slot). The UI prevents adding more, and the database enforces this via UNIQUE constraint.
- **Glucose range**: 40-600 mg/dl as per medical standards for blood glucose monitoring.
- **Authentication**: JWT with 7-day expiry, stateless, stored in localStorage on client.
- **Demo data**: Seed creates readings for current month and previous month (6 days × 4 slots = 12 readings) to demonstrate all report types.
- **Production**: Docker compose is configured for production with `NODE_ENV=production`. The seed script refuses to run in production unless `SEED_FORCE=1` is set.

### What I'd Improve With More Time
1. **Redis caching** for report results (invalidated on reading changes) as specified in bonus tasks
2. **BullMQ background jobs** for daily reminders to users with <4 readings
3. **Doctor role** with patient assignment and report viewing
4. **E2E tests** with Playwright/Cypress for critical user flows
5. **PDF/CSV export** for reports
6. **Rate limiting** on auth endpoints
7. **HTTPS/TLS termination** with reverse proxy (nginx/Traefik)
8. **Structured logging** (pino/winston) with log aggregation
9. **WebSocket support** for real-time chart updates
10. **Accessibility improvements** (ARIA labels, keyboard navigation, screen reader testing)

### Known Limitations
- No password reset / email verification flow
- No multi-factor authentication
- Single-page app served from same origin as API (no separate CDN for static assets)
- No audit logging for reading modifications

---

## License

MIT License