# Sweety – Blood Glucose Tracker

A web app for diabetes patients to record up to 4 blood glucose readings per day and view daily, month-to-date, and monthly reports.

**Stack:** Node.js + Express + PostgreSQL + React (Vite) + Tailwind CSS

---

## Quick Start (Docker Compose)

```bash
# 1. Clone / copy the repo
cd C:\Users\harsh\OneDrive\Desktop\Sweety Blood Glucose

# 2. Copy environment template and fill in values
cp .env.example .env
# Edit .env: set a strong JWT_SECRET (32+ chars) and POSTGRES_PASSWORD

# 3. Start the stack
docker compose up --build

# 4. Open the app
# Server: http://localhost:3000
# Database: postgresql://postgres:password@localhost:5432/sweety
```

---

## Local PostgreSQL Setup (without Docker)

### Prerequisites

- Node.js 20+ and npm
- PostgreSQL 16+ (Windows installer: https://www.postgresql.org/download/windows/)

### Setup Steps

```bash
# 1. Create the database
psql -U postgres -c "CREATE DATABASE sweety;"

# 2. Copy environment template and configure
cp .env.example .env
# Edit .env: set DATABASE_URL, JWT_SECRET, POSTGRES_PASSWORD

# 3. Install server dependencies
cd server
npm install

# 4. Run migrations
npm run migrate

# 5. Seed demo data (optional)
npm run seed

# 6. Start the server
npm run dev
# Server runs at http://localhost:3000
```

### Client Setup (separate terminal)

```bash
cd client
npm install
npm run dev
# Client runs at http://localhost:5173 (proxies /api to server)
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/sweety` |
| `JWT_SECRET` | **Required.** Strong random string (32+ chars) | — |
| `BCRYPT_SALT_ROUNDS` | Password hash cost | `10` |
| `POSTGRES_PASSWORD` | Docker Compose DB password | `postgres` |

**Never commit the real `.env` file.** Only `.env.example` is tracked.

---

## Project Structure

```
Sweety Blood Glucose/
├── .env.example          # Environment template
├── .gitignore
├── docker-compose.yml    # PostgreSQL + server
├── Dockerfile            # Server image
├── README.md             # This file
├── instructions.md       # Master build plan
├── tracker.md            # Phase tracker
├── progress.md           # Session diary
├── rule.md               # Working rules
├── explain.md            # File map
│
├── server/               # Backend
│   ├── package.json
│   ├── src/
│   │   ├── config/       # env + pg pool
│   │   ├── controllers/  # auth, readings, reports
│   │   ├── db/           # schema, migrate, seed
│   │   ├── middleware/   # JWT auth guard
│   │   ├── routes/       # API routes
│   │   └── services/     # validation
│   └── tests/            # Jest + supertest
│
└── client/               # Frontend
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── api/          # API client
        ├── components/   # Reusable UI
        ├── context/      # Auth context
        ├── pages/        # Login, Register, Dashboard, Reports
        └── __tests__/    # Vitest + RTL
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | – | Register (name, email, password) |
| `POST` | `/api/auth/login` | – | Login, returns JWT |
| `GET` | `/api/auth/me` | ✅ | Current user profile |
| `GET` | `/api/readings` | ✅ | Paginated readings list |
| `POST` | `/api/readings` | ✅ | Add reading (date, slot, value) |
| `PUT` | `/api/readings/:id` | ✅ | Edit reading |
| `DELETE` | `/api/readings/:id` | ✅ | Delete reading |
| `GET` | `/api/reports/daily` | ✅ | Daily report (date query) |
| `GET` | `/api/reports/mtd` | ✅ | Month-to-date report |
| `GET` | `/api/reports/monthly` | ✅ | Previous month report |

---

## Validation Rules (exact error messages)

- `"Please enter a glucose value."` — value required
- `"Value must be between 40 and 600 mg/dl."` — range check
- `"You already have an <slot> reading for this date."` — duplicate slot
- `"You can add only 4 readings per day."` — max 4/day
- `"Date cannot be in the future."` — future date blocked

All validation is centralized in `server/src/services/validation.js`.

---

## Demo Account (after seed)

| Email | Password |
|-------|----------|
| `demo@example.com` | `password123` |

---

## Running Tests

### Backend (Jest + Supertest)

```bash
cd server
npm test
# 28 tests across auth, readings, reports
```

### Frontend (Vitest + RTL)

```bash
cd client
npm test
# ReadingForm validation tests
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

## License

MIT – Kenpath Technologies (Bangalore)