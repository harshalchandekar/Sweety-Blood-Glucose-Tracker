# Sweety – Technical Progress Tracker (Public)

> Public-facing technical progress log for the Sweety Blood Glucose Tracker project. Documents all development phases, architecture decisions, and implementation details.

## Project Facts

| Item | Value |
|---|---|
| Project name | Sweety – Blood Glucose Tracker |
| Company | Kenpath Technologies (Bangalore) |
| Stack | Node.js + Express + PostgreSQL + React (Vite) + Tailwind CSS + Recharts |
| Deadline | Monday, 30 November 2026 |
| Expected effort | 10–15 hours |
| Level | Fresher-friendly |

## Phase Status

| # | Phase | Status | Commit Message |
|---|---|---|---|
| 1 | Project skeleton + git init + .gitignore | ✅ Done | `chore: initial project skeleton and gitignore` |
| 2 | Database schema + migrate script + config | ✅ Done | `feat(db): schema, migrate script, db config` |
| 3 | Auth (register / login / me, bcrypt, JWT) | ✅ Done | `feat(auth): register, login, bcrypt, JWT middleware` |
| 4 | Readings CRUD + validation + pagination | ✅ Done | `feat(readings): CRUD, validation, pagination` |
| 5 | Reports (daily / month-to-date / monthly) | ✅ Done | `feat(reports): daily, MTD, monthly aggregates` |
| 6 | Seed script (demo user + readings) | ✅ Done | `feat(seed): demo user with sample readings` |
| 7 | Backend tests (Jest + supertest) | ✅ Done | `test(server): auth, validation, CRUD, reports` |
| 8 | React frontend (auth, dashboard, reports, chart) | ✅ Done | `feat(client): auth pages, dashboard, reports, chart` |
| 9 | Frontend tests (Vitest + RTL) | ✅ Done | `test(client): reading form validation` |
| 10 | Frontend polish (Redesign) | ✅ Done | `feat(client): responsive redesign, sidebar navigation, integrated reports` |
| 11 | Docker (compose + Dockerfiles) | ✅ Done | `chore(docker): compose for postgres + app` |
| 12 | README + .env.example + E2E verification | ✅ Done | `docs: README, env example, E2E verification` |

Status legend: ⬜ Not started · 🟨 In progress · ✅ Done · ⛔ Blocked

## Technical Architecture

### Backend (Node.js + Express)
- **Framework**: Express.js with CommonJS modules
- **Database**: PostgreSQL via `pg` driver (no ORM)
- **Authentication**: JWT (7-day expiry) with bcrypt (salt rounds=10)
- **Validation**: Centralized service (`server/src/services/validation.js`) returning exact error strings from spec
- **Database constraints**: UNIQUE (user_id, reading_date, time_slot), CHECK (value 40-600), FK with ON DELETE CASCADE
- **Tests**: 28 tests (Jest + Supertest) — self-contained suites, parallel-safe

### Frontend (React + Vite + Tailwind)
- **Framework**: React 18 with Vite, React Router v6
- **Styling**: Tailwind CSS (utility-first, responsive)
- **Charts**: Recharts (interactive line charts)
- **State**: AuthContext + localStorage for token persistence
- **API**: Axios with baseURL `/api` and token interceptor
- **Tests**: 6 tests (Vitest + React Testing Library) — ReadingForm validation

### Database (PostgreSQL)
- **Tables**: `users` (id, name, email, password_hash, created_at), `readings` (id, user_id, reading_date, time_slot, value, created_at)
- **Indexes**: `(user_id, reading_date)` for report query performance
- **Migrations**: Idempotent runner with version tracking in `schema_migrations`

### Docker
- **Multi-stage build**: `node:20-alpine` base, production deps only, bcryptjs (pure JS)
- **Services**: `db` (PostgreSQL 16-alpine with healthcheck), `server` (Node app + static React build)
- **Volumes**: Persistent `sweety-db-data` for PostgreSQL
- **Single container**: Serves both API and SPA (React built → `server/public`)

## Key Technical Challenges Solved

1. **DATE serialization bug** — PostgreSQL DATE parsed as JS Date at local midnight, serialized as previous day in UTC. Fixed with custom pg type parser (OID 1082) returning raw `YYYY-MM-DD` strings.

2. **Test isolation & EADDRINUSE** — `app.listen()` at module load prevented supertest from creating its own server. Fixed with `require.main === module` guard and `module.exports = app`.

3. **Numeric string returns** — PostgreSQL `numeric` type returned as strings (`"50.0"`). Fixed with explicit `parseFloat`/`parseInt`/`map(Number)` in report controller.

4. **Seed production guard** — Seed creates known demo credentials. Guard added: refuses to run in production unless `SEED_FORCE=1`.

5. **Validation sync** — Frontend validation mirrors backend exact error strings. Exported `validateReadingForm` for unit tests.

6. **Chart data polymorphism** — Dashboard passed `readings[]` objects, Reports passed `values[]` arrays. Made `GlucoseChart` accept both shapes.

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register (name, email, password) |
| POST | `/api/auth/login` | ❌ | Login, returns JWT |
| GET | `/api/auth/me` | ✅ | Current user profile |
| GET | `/api/readings` | ✅ | Paginated readings list |
| POST | `/api/readings` | ✅ | Add reading (date, slot, value) |
| PUT | `/api/readings/:id` | ✅ | Edit reading |
| DELETE | `/api/readings/:id` | ✅ | Delete reading |
| GET | `/api/reports/daily` | ✅ | Daily aggregates (highest, lowest, avg, count) |
| GET | `/api/reports/mtd` | ✅ | Month-to-date (1st → selected date) |
| GET | `/api/reports/monthly` | ✅ | Previous calendar month |

## Validation Rules (Exact Spec Messages)

- `"Please enter a glucose value."` — value required
- `"Value must be between 40 and 600 mg/dl."` — range check
- `"You already have an <slot> reading for this date."` — duplicate slot
- `"You can add only 4 readings per day."` — max 4/day
- `"Date cannot be in the future."` — future date blocked
- `"Please enter a name."` / `"Please enter an email."` / `"Please enter a password."` — register required fields
- `"Password must be at least 6 characters."` — register password length
- `"Email already in use."` — duplicate email
- `"Invalid email or password."` — login failure

## Testing

### Backend (28 tests)
- `auth.test.js` (10 tests): Register, login, `/me` with exact error strings
- `readings.test.js` (11 tests): Pagination, CRUD, validation, ownership
- `reports.test.js` (7 tests): Daily, MTD, Monthly aggregates + empty states

### Frontend (6 tests)
- ReadingForm validation: empty value, out of range, future date, valid submit, duplicate slot, max-4-per-day

## Production Deployment Checklist

1. Never commit real `.env` — only `.env.example` tracked
2. Fresh strong `JWT_SECRET` (32+ chars) in production
3. Production `DATABASE_URL` pointing to managed PostgreSQL
4. `NODE_ENV=production` (disables seed)
5. No seed in production (creates known credentials)
6. No tests against production
7. SSL/TLS for database connections
8. Reverse proxy (nginx/Traefik) with HTTPS
9. Health check endpoint for load balancer
10. Structured logging to aggregation service

## Commands Reference

```bash
# Docker
docker compose up --build        # Start everything
docker compose up --build -d     # Background
docker compose logs -f           # Follow logs
docker compose down              # Stop
docker compose down -v           # Stop + wipe DB

# Database
docker exec -it sweety-server node src/db/migrate.js
docker exec -e SEED_FORCE=1 -it sweety-server node src/db/seed.js

# Tests
cd server && npm test            # 28 backend tests
cd client && npm test            # 6 frontend tests

# Local dev
cd server && npm run dev         # API on :3000
cd client && npm run dev         # React on :5173 (proxies /api)
```

## Demo Credentials (After Seed)

| Email | Password |
|-------|----------|
| `demo@example.com` | `password123` |

---

*Last updated: 2026-11-30*  
*All 12 development phases complete. Project ready for demo/deployment.*